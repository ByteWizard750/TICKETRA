import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { truncateAllTables } from './utils/db-test.helper';

function signHs256Jwt(
  payload: Record<string, unknown>,
  secret: string,
): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

describe('Authentication (M1)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER, hashes password, and returns accessToken without passwordHash', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'Alice@Example.com',
          password: 'StrongPassword123!',
          name: 'Alice',
        })
        .expect(201);

      const body = res.body as {
        accessToken: string;
        user: Record<string, unknown>;
      };

      expect(typeof body.accessToken).toBe('string');
      expect(body.accessToken.length).toBeGreaterThan(20);
      expect(typeof body.user.id).toBe('string');
      expect(body.user).toEqual(
        expect.objectContaining({
          email: 'alice@example.com',
          name: 'Alice',
          role: 'USER',
        }),
      );
      expect(body.user.password).toBeUndefined();
      expect(body.user.passwordHash).toBeUndefined();

      const stored = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe('StrongPassword123!');
      expect(stored?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('never grants ADMIN role from client-supplied role in registration body', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'escalate@example.com',
          password: 'StrongPassword123!',
          name: 'Mallory',
          role: 'ADMIN',
        });

      expect([201, 400]).toContain(res.status);
      if (res.status === 201) {
        const body = res.body as { user: { role: string } };
        expect(body.user.role).toBe('USER');
      }
      const stored = await prisma.user.findUnique({
        where: { email: 'escalate@example.com' },
      });
      if (stored) {
        expect(stored.role).toBe('USER');
      }
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'bob@example.com',
          password: 'StrongPassword123!',
          name: 'Bob',
        })
        .expect(201);

      const dup = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'BOB@example.com',
          password: 'StrongPassword123!',
          name: 'Bob Clone',
        })
        .expect(409);

      expect((dup.body as { code: string }).code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid email with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'not-an-email',
          password: 'StrongPassword123!',
          name: 'Bad Email',
        })
        .expect(400);
    });

    it('rejects weak or short password with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'weak@example.com',
          password: '123',
          name: 'Weak Pass',
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'carol@example.com',
          password: 'StrongPassword123!',
          name: 'Carol',
        })
        .expect(201);
    });

    it('logs in with valid credentials and returns accessToken and user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'CAROL@example.com',
          password: 'StrongPassword123!',
        })
        .expect(200);

      const body = res.body as {
        accessToken: string;
        user: Record<string, unknown>;
      };
      expect(typeof body.accessToken).toBe('string');
      expect(body.user.email).toBe('carol@example.com');
      expect(body.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'carol@example.com',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect((res.body as { code: string }).code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects unknown user with 401', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'StrongPassword123!',
        })
        .expect(401);

      expect((res.body as { code: string }).code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('Protected routes & JWT verification', () => {
    it('returns 401 when accessing GET /api/auth/me without token', async () => {
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });

    it('returns 401 with an invalid JWT', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);
    });

    it('returns 401 with an expired JWT', async () => {
      const secret =
        process.env.JWT_SECRET ??
        'dev-jwt-secret-change-in-production-min-32-chars';
      const nowSec = Math.floor(Date.now() / 1000);
      const expiredToken = signHs256Jwt(
        {
          sub: '00000000-0000-0000-0000-000000000001',
          email: 'carol@example.com',
          role: 'USER',
          iat: nowSec - 7200,
          exp: nowSec - 3600,
        },
        secret,
      );

      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });

    it('returns current user on GET /api/auth/me with valid JWT', async () => {
      const reg = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'dave@example.com',
          password: 'StrongPassword123!',
          name: 'Dave',
        })
        .expect(201);

      const { accessToken } = reg.body as { accessToken: string };
      const me = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(me.body).toEqual(
        expect.objectContaining({
          email: 'dave@example.com',
          name: 'Dave',
          role: 'USER',
        }),
      );
      expect((me.body as Record<string, unknown>).passwordHash).toBeUndefined();
    });

    it('keeps GET /api/health public without authentication', async () => {
      await request(app.getHttpServer()).get('/api/health').expect(200);
    });
  });
});
