import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

describe('Foundation (M0)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns 200 with database status up', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    const body = res.body as Record<string, unknown>;

    expect(body.status).toBe('ok');
    expect(body.database).toBe('up');
    expect(typeof body.timestamp).toBe('string');
  });

  it('returns structured error body and x-request-id header for unknown routes', async () => {
    const customRequestId = 'req-test-12345';
    const res = await request(app.getHttpServer())
      .get('/api/nonexistent-route')
      .set('x-request-id', customRequestId)
      .expect(404);
    const body = res.body as Record<string, unknown>;

    expect(res.headers['x-request-id']).toBe(customRequestId);
    expect(body.statusCode).toBe(404);
    expect(body.code).toBe('NOT_FOUND');
    expect(typeof body.message).toBe('string');
    expect(typeof body.timestamp).toBe('string');
    expect(body.path).toBe('/api/nonexistent-route');
    expect(body.requestId).toBe(customRequestId);
  });

  it('generates an x-request-id header when none is provided', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(res.headers['x-request-id']).toBeDefined();
    expect(typeof res.headers['x-request-id']).toBe('string');
    expect(res.headers['x-request-id'].length).toBeGreaterThan(0);
  });

  it('serves OpenAPI JSON specification at /api/docs-json', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    const body = res.body as { openapi?: unknown; info?: { title?: unknown } };

    expect(typeof body.openapi).toBe('string');
    expect(body.info?.title).toBe('TICKETRA API');
  });
});
