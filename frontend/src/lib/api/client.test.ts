import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fixtureBadRequestError,
  fixturePaginatedEvents,
  fixtureSeatsUnavailableError,
} from '../../test/fixtures';
import { registerOnUnauthorized, request } from './client';
import { ApiError, NetworkError } from './errors';
import { clearToken, setToken } from './tokenStore';

describe('API client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearToken();
    registerOnUnauthorized(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('attaches Bearer token on authenticated calls and omits it when auth is false', async () => {
    setToken('secret-jwt');
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify(fixturePaginatedEvents), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: 't', user: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    await request('/events', { query: { name: 'jazz', venue: '', page: 1, minPrice: undefined } });
    const [url1, init1] = fetchMock.mock.calls[0];
    expect(String(url1)).toBe('/api/events?name=jazz&page=1');
    expect((init1?.headers as Record<string, string>).Authorization).toBe('Bearer secret-jwt');

    await request('/auth/login', { method: 'POST', body: { email: 'a@b.com', password: 'pw' }, auth: false });
    const [, init2] = fetchMock.mock.calls[1];
    expect((init2?.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('parses ApiError with string[], details, and requestId, and fires onUnauthorized only when auth !== false', async () => {
    const onUnauth = vi.fn();
    registerOnUnauthorized(onUnauth);

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(fixtureBadRequestError), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(request('/events/1/book', { method: 'POST', body: { tickets: 0 } })).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'BAD_REQUEST',
      apiMessage: ['tickets must not be less than 1'],
      requestId: 'req-001',
    });

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(fixtureSeatsUnavailableError), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(request('/events/1/book', { method: 'POST', body: { tickets: 5 } })).rejects.toMatchObject({
      status: 409,
      code: 'SEATS_UNAVAILABLE',
      details: { available: 2 },
    });

    // 401 on login (auth: false) must NOT trigger onUnauthorized
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ statusCode: 401, code: 'INVALID_CREDENTIALS', message: 'Invalid', requestId: 'r3' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(request('/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toBeInstanceOf(ApiError);
    expect(onUnauth).not.toHaveBeenCalled();

    // 401 on authenticated call MUST trigger onUnauthorized
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized', requestId: 'r4' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(request('/auth/me')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  it('throws NetworkError on non-JSON error body or failed fetch', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>502 Bad Gateway</html>', { status: 502 }));
    await expect(request('/events')).rejects.toBeInstanceOf(NetworkError);

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(request('/events')).rejects.toBeInstanceOf(NetworkError);

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(request('/events/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
