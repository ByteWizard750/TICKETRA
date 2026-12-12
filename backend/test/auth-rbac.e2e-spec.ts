import { Controller, Get, INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Roles } from '../src/common/decorators/roles.decorator';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { truncateAllTables } from './utils/db-test.helper';

@Controller('test-rbac')
class TestRbacController {
  @Get('admin-only')
  @Roles(Role.ADMIN)
  adminOnly(): { ok: boolean } {
    return { ok: true };
  }
}

describe('RBAC Guard Integration (M1)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestRbacController],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 when unauthenticated', async () => {
    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-only')
      .expect(401);
  });

  it('returns 403 when USER accesses ADMIN-only route', async () => {
    const userToken = await jwtService.signAsync({
      sub: '00000000-0000-0000-0000-000000000010',
      email: 'user@example.com',
      role: Role.USER,
    });

    const res = await request(app.getHttpServer())
      .get('/api/test-rbac/admin-only')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    expect((res.body as { code: string }).code).toBe('FORBIDDEN');
  });

  it('returns 200 when ADMIN accesses ADMIN-only route', async () => {
    const adminToken = await jwtService.signAsync({
      sub: '00000000-0000-0000-0000-000000000011',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    await request(app.getHttpServer())
      .get('/api/test-rbac/admin-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect({ ok: true });
  });
});
