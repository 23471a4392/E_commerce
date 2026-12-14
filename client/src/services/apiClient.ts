export const API_BASE_URL =
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ||
  '/api/v1';

export const TOKEN_STORAGE_KEY = 'oppenheimer_auth_token';

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue | QueryValue[]>;

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status = 500, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function clearStoredToken(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function buildQueryString(params?: QueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (raw === undefined || raw === null || raw === '') continue;
    if (Array.isArray(raw)) {
      const joined = raw.filter((v) => v !== undefined && v !== null && v !== '').map(String);
      if (joined.length > 0) {
        search.set(key, joined.join(','));
      }
    } else {
      search.set(key, String(raw));
    }
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

export interface RequestOptions {
  params?: QueryParams;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
  skipAuth?: boolean;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: { message?: string; code?: string; details?: unknown } | string;
  message?: string;
}

async function executeRequest(
  method: string,
  path: string,
  body: unknown,
  options: RequestOptions = {}
): Promise<Response> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(options.params)}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  if (!options.skipAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 15000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      let code = 'HTTP_ERROR';
      let details: unknown;

      try {
        const parsed = (await response.json()) as ApiEnvelope<unknown>;
        if (typeof parsed.error === 'string') {
          message = parsed.error;
        } else if (parsed.error && typeof parsed.error === 'object') {
          message = parsed.error.message || message;
          code = parsed.error.code || code;
          details = parsed.error.details;
        } else if (parsed.message) {
          message = parsed.message;
        }
      } catch {
        // Response body was not JSON
      }

      throw new ApiClientError(message, response.status, code, details);
    }

    return response;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError('Request timed out or was cancelled.', 408, 'REQUEST_TIMEOUT');
    }
    throw new ApiClientError(
      err instanceof Error ? err.message : 'Network error occurred.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function requestJson<T>(
  method: string,
  path: string,
  body?: unknown,
  options?: RequestOptions
): Promise<T> {
  const response = await executeRequest(method, path, body, options);
  if (response.status === 204) {
    return undefined as T;
  }
  const json = (await response.json()) as ApiEnvelope<T> | T;
  if (
    json &&
    typeof json === 'object' &&
    'success' in json &&
    'data' in json &&
    (json as ApiEnvelope<T>).data !== undefined
  ) {
    return (json as ApiEnvelope<T>).data as T;
  }
  return json as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions): Promise<T> =>
    requestJson<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> =>
    requestJson<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> =>
    requestJson<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> =>
    requestJson<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions): Promise<T> =>
    requestJson<T>('DELETE', path, undefined, options),
  getText: async (path: string, options?: RequestOptions): Promise<string> => {
    const response = await executeRequest('GET', path, undefined, {
      ...options,
      headers: { Accept: 'text/csv, text/plain, */*', ...options?.headers },
    });
    return response.text();
  },
};
