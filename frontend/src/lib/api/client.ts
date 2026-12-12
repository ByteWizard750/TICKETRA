import { ApiError, NetworkError } from './errors';
import { getToken } from './tokenStore';
import type { ApiErrorBody } from './types';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Record<string, string | number | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  auth?: boolean;
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

let onUnauthorizedCallback: (() => void) | null = null;

export function registerOnUnauthorized(cb: (() => void) | null): void {
  onUnauthorizedCallback = cb;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;
  if (!query) {
    return url;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    const str = String(value).trim();
    if (str === '') {
      continue;
    }
    params.set(key, str);
  }

  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, headers = {}, signal, auth = true } = options;
  const requestHeaders: Record<string, string> = { ...headers };

  if (auth) {
    const token = getToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    throw new NetworkError();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      if (!response.ok) {
        throw new NetworkError();
      }
      throw new NetworkError('Unexpected response format from server.');
    }
  }

  if (!response.ok) {
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as Partial<ApiErrorBody>).code === 'string' &&
      typeof (parsed as Partial<ApiErrorBody>).statusCode === 'number'
    ) {
      const errBody = parsed as ApiErrorBody;
      if (response.status === 401 && auth && onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
      throw new ApiError(
        errBody.statusCode,
        errBody.code,
        errBody.message ?? 'Request failed',
        errBody.requestId ?? null,
        errBody.details,
      );
    }

    throw new NetworkError();
  }

  return parsed as T;
}
