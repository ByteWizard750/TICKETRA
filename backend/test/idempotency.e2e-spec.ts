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

describe('Idempotency (M4)', () => {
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
      email: 'admin-idem@example.com',
      role: Role.ADMIN,
    });
    const user = await createTestUser(prisma, jwtService, {
      email: 'user-idem@example.com',
      role: Role.USER,
    });
    const other = await createTestUser(prisma, jwtService, {
      email: 'other-idem@example.com',
      role: Role.USER,
    });
    adminToken = admin.token;
    userToken = user.token;
    otherUserToken = other.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects invalid Idempotency-Key header format with 400', async () => {
    const ev = await createTestEvent(prisma);

    for (const badKey of [
      'short',
      'invalid key with spaces!',
      'x'.repeat(129),
    ]) {
      const res = await request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .set('Idempotency-Key', badKey)
        .send({ tickets: 1 })
        .expect(400);

      expect((res.body as { code: string }).code).toBe(
        'INVALID_IDEMPOTENCY_KEY',
      );
    }
  });

  it('replays identical booking with Idempotency-Replayed: true and reflects current status', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const key = 'booking-key-0001';

    const first = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 3 })
      .expect(201);

    expect(first.headers['idempotency-replayed']).toBeUndefined();
    const firstId = (first.body as { id: string }).id;

    const replay = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 3 })
      .expect(201);

    expect(replay.headers['idempotency-replayed']).toBe('true');
    expect((replay.body as { id: string }).id).toBe(firstId);

    const afterReplay = await prisma.event.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(afterReplay.seatsAvailable).toBe(7);

    // Cancel and replay again — must return CANCELLED current state
    await request(app.getHttpServer())
      .post(`/api/bookings/${firstId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    const replayCancelled = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 3 })
      .expect(201);

    expect(replayCancelled.headers['idempotency-replayed']).toBe('true');
    expect((replayCancelled.body as { status: string }).status).toBe(
      'CANCELLED',
    );
  });

  it('rejects same Idempotency-Key with different payload (tickets or eventId) with 422', async () => {
    const ev1 = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const ev2 = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const key = 'mismatch-key-0001';

    await request(app.getHttpServer())
      .post(`/api/events/${ev1.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(201);

    const diffTickets = await request(app.getHttpServer())
      .post(`/api/events/${ev1.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 4 })
      .expect(422);
    expect((diffTickets.body as { code: string }).code).toBe(
      'IDEMPOTENCY_KEY_REUSED',
    );

    const diffEvent = await request(app.getHttpServer())
      .post(`/api/events/${ev2.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(422);
    expect((diffEvent.body as { code: string }).code).toBe(
      'IDEMPOTENCY_KEY_REUSED',
    );
  });

  it('allows retrying with the same Idempotency-Key after a failed attempt', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 1,
      seatsAvailable: 1,
    });
    const key = 'retry-after-fail-1';

    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 3 })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 })
      .expect(200);

    const retry = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 3 })
      .expect(201);

    expect(retry.headers['idempotency-replayed']).toBeUndefined();
  });

  it('creates exactly one booking under 10 simultaneous identical requests (including winner-took-last-seat)', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 2,
      seatsAvailable: 2,
    });
    const key = 'race-last-seat-01';

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app.getHttpServer())
          .post(`/api/events/${ev.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .set('Idempotency-Key', key)
          .send({ tickets: 2 }),
      ),
    );

    expect(responses.every((r) => r.status === 201)).toBe(true);
    const ids = new Set(responses.map((r) => (r.body as { id: string }).id));
    expect(ids.size).toBe(1);
    const freshResponses = responses.filter(
      (r) => r.headers['idempotency-replayed'] === undefined,
    );
    const replayedResponses = responses.filter(
      (r) => r.headers['idempotency-replayed'] === 'true',
    );
    expect(freshResponses).toHaveLength(1);
    expect(replayedResponses).toHaveLength(9);

    const refreshed = await prisma.event.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(refreshed.seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: ev.id } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CREATED' } })).toBe(1);
  });

  it('handles simultaneous conflicting payloads with the same key safely', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const key = 'race-conflict-01';

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .set('Idempotency-Key', key)
        .send({ tickets: 2 }),
      request(app.getHttpServer())
        .post(`/api/events/${ev.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .set('Idempotency-Key', key)
        .send({ tickets: 5 }),
    ]);

    const sorted = [r1, r2].sort((a, b) => a.status - b.status);
    expect(sorted.map((r) => r.status)).toEqual([201, 422]);
    expect((sorted[1].body as { code: string }).code).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(await prisma.booking.count({ where: { eventId: ev.id } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'BOOKING_CREATED' } })).toBe(1);
  });

  it('scopes idempotency keys per user', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const sharedKey = 'shared-user-key-1';

    const r1 = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 2 })
      .expect(201);

    const r2 = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .set('Idempotency-Key', sharedKey)
      .send({ tickets: 2 })
      .expect(201);

    expect((r1.body as { id: string }).id).not.toBe(
      (r2.body as { id: string }).id,
    );
    expect(r2.headers['idempotency-replayed']).toBeUndefined();
  });

  it('persists idempotency across application restarts', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const key = 'restart-persist-01';

    const first = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(201);
    const firstId = (first.body as { id: string }).id;

    await app.close();

    const moduleRef2 = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef2.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);

    const replay = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(201);

    expect(replay.headers['idempotency-replayed']).toBe('true');
    expect((replay.body as { id: string }).id).toBe(firstId);
  });

  it('enforces idempotency CHECK constraints at database level', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const first = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })
      .expect(201);
    const bookingId = (first.body as { id: string }).id;

    // Pair invariant: idempotency_key without request_fingerprint must fail
    await expect(
      prisma.$executeRaw`UPDATE bookings SET idempotency_key = 'valid-key-123' WHERE id = ${bookingId}::uuid`,
    ).rejects.toThrow();

    // Length invariant: key < 8 chars even with fingerprint must fail
    await expect(
      prisma.$executeRaw`UPDATE bookings SET idempotency_key = 'short', request_fingerprint = repeat('a', 64) WHERE id = ${bookingId}::uuid`,
    ).rejects.toThrow();
  });
});
