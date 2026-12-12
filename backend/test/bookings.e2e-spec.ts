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

describe('Bookings, Cancellation & Add Seats (M3)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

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
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    const user = await createTestUser(prisma, jwtService, {
      email: 'alice@example.com',
      role: Role.USER,
    });
    const other = await createTestUser(prisma, jwtService, {
      email: 'bob@example.com',
      role: Role.USER,
    });
    adminToken = admin.token;
    userToken = user.token;
    otherUserToken = other.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/events/:id/book', () => {
    it('requires authentication (401)', async () => {
      const ev = await createTestEvent(prisma);
      await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .send({ tickets: 1 })
        .expect(401);
    });

    it('books tickets, decrements seatsAvailable, and snapshots price immutably', async () => {
      const ev = await createTestEvent(prisma, {
        ticketPrice: 45.5,
        totalSeats: 10,
        seatsAvailable: 10,
      });

      const res = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 })
        .expect(201);

      const booking = res.body as {
        id: string;
        tickets: number;
        ticketPrice: number;
        totalPrice: number;
        status: string;
      };
      expect(booking.tickets).toBe(3);
      expect(booking.ticketPrice).toBe(45.5);
      expect(booking.totalPrice).toBe(136.5);
      expect(booking.status).toBe('CONFIRMED');

      const updatedEvent = await prisma.event.findUniqueOrThrow({
        where: { id: ev.id },
      });
      expect(updatedEvent.seatsAvailable).toBe(7);

      // Admin raises ticketPrice later — existing booking totalPrice must remain unchanged
      await request(app.getHttpServer())
        .put(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 100 })
        .expect(200);

      const meRes = await request(app.getHttpServer())
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const items = meRes.body as Array<{
        id: string;
        ticketPrice: number;
        totalPrice: number;
      }>;
      expect(items).toHaveLength(1);
      expect(items[0].ticketPrice).toBe(45.5);
      expect(items[0].totalPrice).toBe(136.5);
    });

    it('rejects invalid ticket quantities (0, negative, float) with 400 and leaves seats unchanged', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });

      for (const bad of [0, -2, 1.5, 'two']) {
        await request(app.getHttpServer())
          .post(`/api/events/${ev.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: bad })
          .expect(400);
      }

      const after = await prisma.event.findUniqueOrThrow({
        where: { id: ev.id },
      });
      expect(after.seatsAvailable).toBe(10);
    });

    it('rejects insufficient seats and sold-out events with 409 SEATS_UNAVAILABLE', async () => {
      const low = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 2,
      });
      const res = await request(app.getHttpServer())
        .post(`/api/events/${low.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 })
        .expect(409);

      expect(
        (res.body as { code: string; details?: { available?: number } }).code,
      ).toBe('SEATS_UNAVAILABLE');
      expect(
        (res.body as { details?: { available?: number } }).details?.available,
      ).toBe(2);

      const soldOut = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 0,
      });
      await request(app.getHttpServer())
        .post(`/api/events/${soldOut.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
        .expect(409);
    });

    it('rejects past events with 409 EVENT_ALREADY_STARTED and deleted/missing with 404', async () => {
      const past = await createTestEvent(prisma, {
        dateTime: new Date(Date.now() - 60 * 60 * 1000),
      });
      const pastRes = await request(app.getHttpServer())
        .post(`/api/events/${past.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
        .expect(409);
      expect((pastRes.body as { code: string }).code).toBe(
        'EVENT_ALREADY_STARTED',
      );

      const deleted = await createTestEvent(prisma, { deletedAt: new Date() });
      await request(app.getHttpServer())
        .post(`/api/events/${deleted.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
        .expect(404);
    });
  });

  describe('POST /api/bookings/:id/cancel & GET /api/bookings/me', () => {
    it('cancels a booking atomically, restores seats, and blocks duplicate cancel', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });

      const bookRes = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 })
        .expect(201);
      const bookingId = (bookRes.body as { id: string }).id;

      const cancelRes = await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      expect((cancelRes.body as { status: string }).status).toBe('CANCELLED');

      const afterCancel = await prisma.event.findUniqueOrThrow({
        where: { id: ev.id },
      });
      expect(afterCancel.seatsAvailable).toBe(10);

      const dupCancel = await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(409);
      expect((dupCancel.body as { code: string }).code).toBe(
        'BOOKING_ALREADY_CANCELLED',
      );

      const afterDup = await prisma.event.findUniqueOrThrow({
        where: { id: ev.id },
      });
      expect(afterDup.seatsAvailable).toBe(10);
    });

    it('returns 403 NOT_BOOKING_OWNER when another user tries to cancel', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });
      const bookRes = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);
      const bookingId = (bookRes.body as { id: string }).id;

      const res = await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(403);
      expect((res.body as { code: string }).code).toBe('NOT_BOOKING_OWNER');
    });

    it('rejects cancellation after event start with 409 EVENT_ALREADY_STARTED', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });
      const bookRes = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);
      const bookingId = (bookRes.body as { id: string }).id;

      // Move event into the past
      await prisma.event.update({
        where: { id: ev.id },
        data: { dateTime: new Date(Date.now() - 60 * 1000) },
      });

      const res = await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(409);
      expect((res.body as { code: string }).code).toBe('EVENT_ALREADY_STARTED');
    });

    it('still shows bookings in GET /api/bookings/me when a past event is soft-deleted', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });
      await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);

      // Move event to past, then admin soft-deletes it
      await prisma.event.update({
        where: { id: ev.id },
        data: { dateTime: new Date(Date.now() - 60 * 1000) },
      });

      await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const meRes = await request(app.getHttpServer())
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(meRes.body).toHaveLength(1);
    });
  });

  describe('POST /api/events/:id/add-seats & Delete Guard', () => {
    it('enforces ADMIN role on add-seats and increments totalSeats and seatsAvailable', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 50,
        seatsAvailable: 10,
      });

      await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 })
        .expect(403);

      const res = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 })
        .expect(200);

      const body = res.body as { totalSeats: number; seatsAvailable: number };
      expect(body.totalSeats).toBe(75);
      expect(body.seatsAvailable).toBe(35);

      // Add-seats is also allowed on a started/past event
      const past = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 0,
        dateTime: new Date(Date.now() - 60 * 60 * 1000),
      });
      const pastAdd = await request(app.getHttpServer())
        .post(`/api/events/${past.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 5 })
        .expect(200);
      expect((pastAdd.body as { seatsAvailable: number }).seatsAvailable).toBe(
        5,
      );
    });

    it('blocks DELETE /api/events/:id with 409 when future confirmed bookings exist, succeeds after cancel', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 10,
        seatsAvailable: 10,
      });
      const bookRes = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);
      const bookingId = (bookRes.body as { id: string }).id;

      const delBlocked = await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(409);
      expect((delBlocked.body as { code: string }).code).toBe(
        'EVENT_HAS_ACTIVE_BOOKINGS',
      );

      await request(app.getHttpServer())
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('Database CHECK constraints', () => {
    it('rejects raw SQL attempts that violate seats or booking invariants', async () => {
      const ev = await createTestEvent(prisma, {
        totalSeats: 5,
        seatsAvailable: 5,
      });

      await expect(
        prisma.$executeRaw`UPDATE events SET seats_available = -1 WHERE id = ${ev.id}::uuid`,
      ).rejects.toThrow();

      await expect(
        prisma.$executeRaw`UPDATE events SET seats_available = 6 WHERE id = ${ev.id}::uuid`,
      ).rejects.toThrow();
    });
  });
});
