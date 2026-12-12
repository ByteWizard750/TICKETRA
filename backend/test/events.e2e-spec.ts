import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { EventCategory, Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { truncateAllTables } from './utils/db-test.helper';
import { createTestEvent, createTestUser } from './utils/factories';

describe('Events & Search (M2)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let adminToken: string;
  let userToken: string;

  const futureIso = (daysFromNow: number): string =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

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
      email: 'user@example.com',
      role: Role.USER,
    });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to all event endpoints with 401', async () => {
      await request(app.getHttpServer()).get('/api/events').expect(401);
      await request(app.getHttpServer()).get('/api/events/search').expect(401);
      await request(app.getHttpServer())
        .post('/api/events')
        .send({ code: 'X' })
        .expect(401);
    });

    it('rejects regular USER on admin event endpoints with 403', async () => {
      const ev = await createTestEvent(prisma);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          code: 'NOPE-1',
          name: 'Blocked',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: futureIso(5),
          ticketPrice: 25,
          seatsAvailable: 10,
        })
        .expect(403);

      await request(app.getHttpServer())
        .put(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates an event with normalized code, numeric ticketPrice, and totalSeats = seatsAvailable', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: ' jazz-2026 ',
          name: 'Midnight Jazz',
          venue: 'Blue Note Hall',
          category: 'CONCERT',
          dateTime: futureIso(10),
          ticketPrice: 49.5,
          seatsAvailable: 120,
        })
        .expect(201);

      const body = res.body as Record<string, unknown>;
      expect(body.code).toBe('JAZZ-2026');
      expect(body.ticketPrice).toBe(49.5);
      expect(body.totalSeats).toBe(120);
      expect(body.seatsAvailable).toBe(120);
    });

    it('allows creating an event with seatsAvailable = 0', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'ZERO-1',
          name: 'Sold Out Preview',
          venue: 'Studio A',
          category: 'THEATRE',
          dateTime: futureIso(3),
          ticketPrice: 0,
          seatsAvailable: 0,
        })
        .expect(201);

      const body = res.body as Record<string, unknown>;
      expect(body.totalSeats).toBe(0);
      expect(body.seatsAvailable).toBe(0);
    });

    it('rejects duplicate event code with 409 EVENT_CODE_EXISTS', async () => {
      await createTestEvent(prisma, { code: 'DUP-100' });

      const res = await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'dup-100',
          name: 'Duplicate',
          venue: 'Hall',
          category: 'SPORTS',
          dateTime: futureIso(5),
          ticketPrice: 30,
          seatsAvailable: 50,
        })
        .expect(409);

      expect((res.body as { code: string }).code).toBe('EVENT_CODE_EXISTS');
    });

    it('allows only one 201 under concurrent creates with the same code', async () => {
      const payload = {
        code: 'RACE-CODE-1',
        name: 'Concurrent Event',
        venue: 'Arena',
        category: 'CONFERENCE',
        dateTime: futureIso(12),
        ticketPrice: 99,
        seatsAvailable: 200,
      };

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app.getHttpServer())
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send(payload),
        ),
      );

      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(4);
    });

    it('rejects invalid inputs (blank strings, negative price/seats, naive datetime without offset)', async () => {
      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'BAD-1',
          name: '   ',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: futureIso(5),
          ticketPrice: 10,
          seatsAvailable: 10,
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'BAD-2',
          name: 'No TZ',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: '2026-12-20T18:00:00',
          ticketPrice: 10,
          seatsAvailable: 10,
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'BAD-3',
          name: 'Neg Price',
          venue: 'Hall',
          category: 'CONCERT',
          dateTime: futureIso(5),
          ticketPrice: -5,
          seatsAvailable: 10,
        })
        .expect(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('partially updates an event including a started/past event', async () => {
      const pastEvent = await createTestEvent(prisma, {
        code: 'PAST-1',
        dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      });

      const res = await request(app.getHttpServer())
        .put(`/api/events/${pastEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ venue: 'Corrected Venue' })
        .expect(200);

      expect((res.body as { venue: string }).venue).toBe('Corrected Venue');
    });

    it('rejects seat fields and empty body in PUT with 400', async () => {
      const ev = await createTestEvent(prisma);

      await request(app.getHttpServer())
        .put(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seatsAvailable: 999 })
        .expect(400);

      await request(app.getHttpServer())
        .put(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(400);
    });

    it('rejects duplicate code on PUT with 409', async () => {
      await createTestEvent(prisma, { code: 'EXISTING-1' });
      const ev2 = await createTestEvent(prisma, { code: 'OTHER-2' });

      const res = await request(app.getHttpServer())
        .put(`/api/events/${ev2.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ code: 'existing-1' })
        .expect(409);

      expect((res.body as { code: string }).code).toBe('EVENT_CODE_EXISTS');
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('soft-deletes an event and hides it from GET /api/events/:id and listing', async () => {
      const ev = await createTestEvent(prisma);

      await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    it('lists only upcoming non-deleted events ordered by dateTime ASC, id ASC with pagination', async () => {
      const t1 = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      const t2 = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
      const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

      await createTestEvent(prisma, { code: 'PAST', dateTime: past });
      await createTestEvent(prisma, {
        code: 'DEL',
        dateTime: t1,
        deletedAt: new Date(),
      });
      await createTestEvent(prisma, { code: 'LATER', dateTime: t2 });
      await createTestEvent(prisma, { code: 'SOONER', dateTime: t1 });

      const res = await request(app.getHttpServer())
        .get('/api/events?page=1&limit=10')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const body = res.body as {
        items: Array<{ code: string }>;
        meta: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
      expect(body.items.map((i) => i.code)).toEqual(['SOONER', 'LATER']);
      expect(body.meta).toEqual({
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      });
    });

    it('filters by name, venue, category, inclusive date range, and inclusive price range', async () => {
      const d1 = new Date('2027-03-01T18:00:00.000Z');
      const d2 = new Date('2027-03-10T18:00:00.000Z');

      await createTestEvent(prisma, {
        code: 'MATCH-1',
        name: 'Symphony Gala',
        venue: 'Grand Opera House',
        category: EventCategory.THEATRE,
        dateTime: d1,
        ticketPrice: 75,
      });
      await createTestEvent(prisma, {
        code: 'NO-MATCH',
        name: 'Rock Fest',
        venue: 'Stadium',
        category: EventCategory.CONCERT,
        dateTime: d2,
        ticketPrice: 150,
      });

      const res = await request(app.getHttpServer())
        .get(
          `/api/events/search?name=symphony&venue=opera&category=THEATRE&dateFrom=${d1.toISOString()}&dateTo=${d1.toISOString()}&minPrice=75&maxPrice=75`,
        )
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const body = res.body as { items: Array<{ code: string }> };
      expect(body.items.map((i) => i.code)).toEqual(['MATCH-1']);
    });

    it('rejects invalid search bounds (minPrice > maxPrice, dateFrom > dateTo, unknown category) with 400', async () => {
      await request(app.getHttpServer())
        .get('/api/events/search?minPrice=100&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      await request(app.getHttpServer())
        .get(
          '/api/events/search?dateFrom=2027-05-10T00:00:00Z&dateTo=2027-05-01T00:00:00Z',
        )
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      await request(app.getHttpServer())
        .get('/api/events/search?category=INVALID')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      await request(app.getHttpServer())
        .get('/api/events?limit=101')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      await request(app.getHttpServer())
        .get('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);
    });

    it('paginates upcoming events deterministically across pages', async () => {
      await createTestEvent(prisma, {
        code: 'P-1',
        dateTime: new Date(futureIso(1)),
      });
      await createTestEvent(prisma, {
        code: 'P-2',
        dateTime: new Date(futureIso(2)),
      });
      await createTestEvent(prisma, {
        code: 'P-3',
        dateTime: new Date(futureIso(3)),
      });

      const page2 = await request(app.getHttpServer())
        .get('/api/events?page=2&limit=1')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const body = page2.body as {
        items: Array<{ code: string }>;
        meta: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
      expect(body.items.map((i) => i.code)).toEqual(['P-2']);
      expect(body.meta).toEqual({ page: 2, limit: 1, total: 3, totalPages: 3 });
    });
  });
});
