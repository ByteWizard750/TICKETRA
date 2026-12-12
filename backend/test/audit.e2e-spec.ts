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

describe('Audit Logging (M5)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let adminId: string;
  let adminToken: string;
  let userId: string;
  let userToken: string;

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
      email: 'admin-audit@example.com',
      role: Role.ADMIN,
    });
    const user = await createTestUser(prisma, jwtService, {
      email: 'user-audit@example.com',
      role: Role.USER,
    });
    adminId = admin.user.id;
    adminToken = admin.token;
    userId = user.user.id;
    userToken = user.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces admin-only access on GET /api/audit-logs (401 / 403 / 200)', async () => {
    await request(app.getHttpServer()).get('/api/audit-logs').expect(401);

    await request(app.getHttpServer())
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    const res = await request(app.getHttpServer())
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect((res.body as { items: unknown[] }).items).toEqual([]);
  });

  it('records one audit row per event lifecycle mutation with before/after states and actor attribution', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'AUD-100',
        name: 'Audit Concert',
        venue: 'Hall A',
        category: 'CONCERT',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 40,
        seatsAvailable: 10,
      })
      .expect(201);
    const eventId = (createRes.body as { id: string }).id;

    await request(app.getHttpServer())
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Hall B' })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const logsRes = await request(app.getHttpServer())
      .get(`/api/audit-logs?entityType=EVENT&entityId=${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const items = (
      logsRes.body as {
        items: Array<{
          actorId: string;
          actorRole: string;
          action: string;
          beforeState: Record<string, unknown> | null;
          afterState: Record<string, unknown> | null;
          metadata: Record<string, unknown> | null;
        }>;
      }
    ).items;

    expect(items).toHaveLength(4);
    expect(
      items.every((i) => i.actorId === adminId && i.actorRole === 'ADMIN'),
    ).toBe(true);
    expect(items.map((i) => i.action)).toEqual([
      'EVENT_DELETED',
      'EVENT_SEATS_ADDED',
      'EVENT_UPDATED',
      'EVENT_CREATED',
    ]);

    const updatedLog = items.find((i) => i.action === 'EVENT_UPDATED')!;
    expect(updatedLog.beforeState?.venue).toBe('Hall A');
    expect(updatedLog.afterState?.venue).toBe('Hall B');

    const seatsLog = items.find((i) => i.action === 'EVENT_SEATS_ADDED')!;
    expect(seatsLog.beforeState?.seatsAvailable).toBe(10);
    expect(seatsLog.afterState?.seatsAvailable).toBe(15);
    expect(seatsLog.metadata?.seatsAdded).toBe(5);
  });

  it('records booking creation and cancellation audits, and does not duplicate on idempotent replay', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 10,
      seatsAvailable: 10,
    });
    const key = 'audit-idem-key-1';

    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(201);
    const bookingId = (bookRes.body as { id: string }).id;

    // Replay must not write a second audit row
    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', key)
      .send({ tickets: 2 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    const logsRes = await request(app.getHttpServer())
      .get(`/api/audit-logs?entityType=BOOKING&entityId=${bookingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const items = (
      logsRes.body as {
        items: Array<{
          actorId: string;
          actorRole: string;
          action: string;
          metadata: Record<string, unknown> | null;
        }>;
      }
    ).items;

    expect(items).toHaveLength(2);
    expect(
      items.every((i) => i.actorId === userId && i.actorRole === 'USER'),
    ).toBe(true);
    expect(items.map((i) => i.action)).toEqual([
      'BOOKING_CANCELLED',
      'BOOKING_CREATED',
    ]);
  });

  it('leaves no audit row when a mutation fails and rolls back', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 1,
      seatsAvailable: 1,
    });

    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 })
      .expect(409);

    expect(await prisma.auditLog.count()).toBe(0);
  });

  it('blocks UPDATE and DELETE on audit_logs via PostgreSQL trigger', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 5,
      seatsAvailable: 5,
    });
    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })
      .expect(201);

    const log = await prisma.auditLog.findFirstOrThrow();

    await expect(
      prisma.$executeRaw`UPDATE audit_logs SET action = 'TAMPERED' WHERE id = ${log.id}::uuid`,
    ).rejects.toThrow();

    await expect(
      prisma.$executeRaw`DELETE FROM audit_logs WHERE id = ${log.id}::uuid`,
    ).rejects.toThrow();
  });

  it('does not log EVENT_DELETED on failed delete and never leaks sensitive credentials', async () => {
    const ev = await createTestEvent(prisma, {
      totalSeats: 5,
      seatsAvailable: 5,
    });
    await request(app.getHttpServer())
      .post(`/api/events/${ev.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/events/${ev.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);

    const deletedCount = await prisma.auditLog.count({
      where: { action: 'EVENT_DELETED', entityId: ev.id },
    });
    expect(deletedCount).toBe(0);

    const allLogs = await prisma.auditLog.findMany();
    const serialized = JSON.stringify(allLogs);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('Bearer ');
  });
});
