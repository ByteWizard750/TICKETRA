import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { truncateAllTables } from './utils/db-test.helper';
import { createTestEvent, createTestUser } from './utils/factories';

describe('Bookings Concurrency (M3)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
    const admin = await createTestUser(prisma, jwtService, {
      email: 'admin-conc@example.com',
      role: Role.ADMIN,
    });
    adminToken = admin.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('prevents overselling under 20 simultaneous booking requests for 5 seats', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 5,
      seatsAvailable: 5,
    });

    const users = await Promise.all(
      Array.from({ length: 20 }, (_, idx) =>
        createTestUser(prisma, jwtService, {
          email: `buyer-${idx}@example.com`,
        }),
      ),
    );

    const responses = await Promise.all(
      users.map(({ token }) =>
        request(app.getHttpServer())
          .post(`/api/events/${ev.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 }),
      ),
    );

    const created = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(created).toHaveLength(5);
    expect(conflicts).toHaveLength(15);

    const refreshed = await prisma.event.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(refreshed.seatsAvailable).toBe(0);

    const confirmedCount = await prisma.booking.count({
      where: { eventId: ev.id, status: 'CONFIRMED' },
    });
    expect(confirmedCount).toBe(5);
  });

  it('restores seats exactly once under 10 concurrent cancel requests for the same booking', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const { token } = await createTestUser(prisma, jwtService, {
      email: 'canceller@example.com',
    });

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 })
      .expect(201);
    const bookingId = (bookRes.body as { id: string }).id;

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app.getHttpServer())
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
      ),
    );

    const succeeded = responses.filter((r) => r.status === 200);
    const rejected = responses.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(9);

    const refreshed = await prisma.event.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(refreshed.seatsAvailable).toBe(10);
  });

  it('yields one consistent outcome when booking and soft-delete race', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const { token } = await createTestUser(prisma, jwtService, {
      email: 'racer@example.com',
    });

    const [bookRes, delRes] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 }),
      request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`),
    ]);

    const refreshed = await prisma.event.findUniqueOrThrow({
      where: { id: ev.id },
    });
    const bookingsCount = await prisma.booking.count({
      where: { eventId: ev.id },
    });

    if (bookRes.status === 201) {
      expect(delRes.status).toBe(409);
      expect(refreshed.deletedAt).toBeNull();
      expect(refreshed.seatsAvailable).toBe(8);
      expect(bookingsCount).toBe(1);
    } else {
      expect(bookRes.status).toBe(404);
      expect(delRes.status).toBe(200);
      expect(refreshed.deletedAt).not.toBeNull();
      expect(refreshed.seatsAvailable).toBe(10);
      expect(bookingsCount).toBe(0);
    }
  });

  it('snapshots exact locked price when booking races with admin price update', async () => {
    const ev = await createTestEvent(prisma, {
      ticketPrice: 50,
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const { token } = await createTestUser(prisma, jwtService, {
      email: 'price-racer@example.com',
    });

    const [bookRes] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 }),
      request(app.getHttpServer())
        .put(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 80 }),
    ]);

    expect(bookRes.status).toBe(201);
    const body = bookRes.body as { ticketPrice: number; totalPrice: number };
    expect([50, 80]).toContain(body.ticketPrice);
    expect(body.totalPrice).toBe(body.ticketPrice * 3);
  });

  it('allows exactly one winner when two simultaneous requests compete for the last seat and records one audit log', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 1,
      seatsAvailable: 1,
    });
    const [u1, u2] = await Promise.all([
      createTestUser(prisma, jwtService, { email: 'last-1@example.com' }),
      createTestUser(prisma, jwtService, { email: 'last-2@example.com' }),
    ]);

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${u1.token}`)
        .send({ tickets: 1 }),
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${u2.token}`)
        .send({ tickets: 1 }),
    ]);

    const sorted = [r1, r2].sort((a, b) => a.status - b.status);
    expect(sorted[0].status).toBe(201);
    expect(sorted[1].status).toBe(409);
    expect((sorted[1].body as { code: string; details?: { available: number } }).code).toBe(
      'SEATS_UNAVAILABLE',
    );
    expect((sorted[1].body as { details?: { available: number } }).details?.available).toBe(0);

    const refreshed = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(refreshed.seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: ev.id, status: 'CONFIRMED' } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CREATED' } })).toBe(1);
  });

  it('keeps seat inventory and audit logs consistent when booking and cancellation run concurrently', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 5,
      seatsAvailable: 5,
    });
    const [u1, u2] = await Promise.all([
      createTestUser(prisma, jwtService, { email: 'conc-cancel-1@example.com' }),
      createTestUser(prisma, jwtService, { email: 'conc-book-2@example.com' }),
    ]);

    const initial = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${u1.token}`)
      .send({ tickets: 3 })
      .expect(201);
    const initialBookingId = (initial.body as { id: string }).id;

    const [cancelRes, bookRes] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/bookings/${initialBookingId}/cancel`)
        .set('Authorization', `Bearer ${u1.token}`),
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${u2.token}`)
        .send({ tickets: 2 }),
    ]);

    expect(cancelRes.status).toBe(200);
    expect(bookRes.status).toBe(201);

    const refreshed = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(refreshed.seatsAvailable).toBe(3);
    expect(refreshed.seatsAvailable).toBeGreaterThanOrEqual(0);
    expect(refreshed.seatsAvailable).toBeLessThanOrEqual(refreshed.totalSeats);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CANCELLED' } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CREATED' } })).toBe(2);
  });

  it('preserves both increments and decrements when booking races with admin add-seats', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 5,
      seatsAvailable: 5,
    });
    const { token } = await createTestUser(prisma, jwtService, {
      email: 'add-seats-racer@example.com',
    });

    const [bookRes, addRes] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 }),
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 }),
    ]);

    expect(bookRes.status).toBe(201);
    expect(addRes.status).toBe(200);

    const refreshed = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(refreshed.totalSeats).toBe(15);
    expect(refreshed.seatsAvailable).toBe(12);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CREATED' } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'EVENT_SEATS_ADDED' } })).toBe(1);
  });
});
