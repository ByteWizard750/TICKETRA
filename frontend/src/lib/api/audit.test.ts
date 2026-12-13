import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAuditLogs } from './audit';
import type { AuditLogResponse, Paginated } from './types';

const auditPageFixture: Paginated<AuditLogResponse> = {
  items: [
    {
      id: 'aud-1',
      actorId: 'usr-admin-1',
      actorRole: 'ADMIN',
      action: 'EVENT_CREATED',
      entityType: 'EVENT',
      entityId: 'evt-1',
      beforeState: null,
      afterState: { code: 'PRG-RAGA-01' },
      metadata: { source: 'admin' },
      createdAt: '2026-12-12T10:00:00.000Z',
    },
  ],
  meta: { page: 2, limit: 25, total: 30, totalPages: 2 },
};

describe('getAuditLogs API', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('serializes all query parameters when provided', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(auditPageFixture), { status: 200 }),
    );
    const controller = new AbortController();

    const result = await getAuditLogs(
      {
        action: 'EVENT_CREATED',
        entityType: 'EVENT',
        entityId: 'evt-1',
        actorId: 'usr-admin-1',
        page: 2,
        limit: 25,
      },
      controller.signal,
    );

    expect(result.items).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0];
    const parsed = new URL(String(url), 'http://localhost');
    expect(parsed.pathname).toBe('/api/audit-logs');
    expect(parsed.searchParams.get('action')).toBe('EVENT_CREATED');
    expect(parsed.searchParams.get('entityType')).toBe('EVENT');
    expect(parsed.searchParams.get('entityId')).toBe('evt-1');
    expect(parsed.searchParams.get('actorId')).toBe('usr-admin-1');
    expect(parsed.searchParams.get('page')).toBe('2');
    expect(parsed.searchParams.get('limit')).toBe('25');
    expect(init?.signal).toBe(controller.signal);
  });

  it('omits undefined optional parameters and supports empty calls', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify(auditPageFixture), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(auditPageFixture), { status: 200 }));

    await getAuditLogs();
    const [emptyUrl] = fetchMock.mock.calls[0];
    expect(String(emptyUrl)).toBe('/api/audit-logs');

    await getAuditLogs({ action: 'BOOKING_CANCELLED', page: 1 });
    const [partialUrl] = fetchMock.mock.calls[1];
    const parsed = new URL(String(partialUrl), 'http://localhost');
    expect(parsed.searchParams.get('action')).toBe('BOOKING_CANCELLED');
    expect(parsed.searchParams.get('page')).toBe('1');
    expect(parsed.searchParams.has('entityType')).toBe(false);
    expect(parsed.searchParams.has('entityId')).toBe(false);
    expect(parsed.searchParams.has('actorId')).toBe(false);
    expect(parsed.searchParams.has('limit')).toBe(false);
  });
});
