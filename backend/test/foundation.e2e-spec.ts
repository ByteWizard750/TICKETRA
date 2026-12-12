import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Foundation (M0)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns 200 with database status up', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        database: 'up',
        timestamp: expect.any(String),
      }),
    );
  });

  it('returns structured error body and x-request-id header for unknown routes', async () => {
    const customRequestId = 'req-test-12345';
    const res = await request(app.getHttpServer())
      .get('/api/nonexistent-route')
      .set('x-request-id', customRequestId)
      .expect(404);

    expect(res.headers['x-request-id']).toBe(customRequestId);
    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: expect.any(String),
        timestamp: expect.any(String),
        path: '/api/nonexistent-route',
        requestId: customRequestId,
      }),
    );
  });

  it('generates an x-request-id header when none is provided', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(res.headers['x-request-id']).toBeDefined();
    expect(typeof res.headers['x-request-id']).toBe('string');
    expect(res.headers['x-request-id'].length).toBeGreaterThan(0);
  });

  it('serves OpenAPI JSON specification at /api/docs-json', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs-json').expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        openapi: expect.any(String),
        info: expect.objectContaining({
          title: 'TICKETRA API',
        }),
      }),
    );
  });
});
