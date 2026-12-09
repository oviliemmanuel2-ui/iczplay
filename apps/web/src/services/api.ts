const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DEFAULT_API_URL = IS_PRODUCTION
  ? 'https://iczplay-api.vercel.app/api/v1'
  : 'http://localhost:4000/api/v1';

const REQUEST_TIMEOUT_MS = 12000;

function normalizeApiUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || DEFAULT_API_URL).trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

function normalizeWsUrl(rawWsUrl: string | undefined, resolvedApiUrl: string): string {
  const trimmed = (rawWsUrl || '').trim().replace(/\/+$/, '');
  return trimmed.length > 0 ? trimmed : resolvedApiUrl.replace(/\/api\/v1$/, '');
}

export const API_URL = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL);
export const WS_URL = normalizeWsUrl(process.env.NEXT_PUBLIC_WS_URL, API_URL);
export const ADMIN_URL = (
  process.env.NEXT_PUBLIC_ADMIN_URL ||
  (IS_PRODUCTION ? 'https://iczplay-admin.vercel.app' : 'http://localhost:3002')
)
  .trim()
  .replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  isNetworkError: boolean;
  isTimeout: boolean;

  constructor(
    message: string,
    status: number,
    data: Record<string, unknown> = {},
    opts: { isNetworkError?: boolean; isTimeout?: boolean } = {},
  ) {
    super(message);
    this.status = status;
    this.data = data;
    this.isNetworkError = Boolean(opts.isNetworkError);
    this.isTimeout = Boolean(opts.isTimeout);
  }
}

const ACCESS_KEY = 'iczplay_access_token';
const REFRESH_KEY = 'iczplay_refresh_token';

export function getStoredTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken?: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'Request timed out waiting for the ICZPLAY API server. Please try again.',
        504,
        {},
        { isNetworkError: true, isTimeout: true },
      );
    }
    throw new ApiError(
      `Unable to reach ICZPLAY backend (${API_URL}). Please check your connection or retry.`,
      0,
      {},
      { isNetworkError: true, isTimeout: false },
    );
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetchWithTimeout(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearStoredTokens();
          return null;
        }
        const data = await res.json();
        setStoredTokens(data.accessToken, data.refreshToken);
        return data.accessToken as string;
      } catch {
        clearStoredTokens();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, headers = {}, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const isIdempotentRead = method === 'GET' || method === 'HEAD';
  const maxAttempts = isIdempotentRead ? 3 : 1;

  const buildHeaders = (token: string | null): Record<string, string> => ({
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const executeAttempt = async (): Promise<Response> => {
    const { accessToken } = getStoredTokens();
    let res = await fetchWithTimeout(`${API_URL}${path}`, {
      ...rest,
      headers: buildHeaders(accessToken),
    });

    if (res.status === 401 && auth) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        res = await fetchWithTimeout(`${API_URL}${path}`, {
          ...rest,
          headers: buildHeaders(newToken),
        });
      }
    }
    return res;
  };

  let res: Response | null = null;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await executeAttempt();
      if (isIdempotentRead && (res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
        await sleep(attempt * 400);
        continue;
      }
      break;
    } catch (err) {
      lastError = err;
      if (isIdempotentRead && attempt < maxAttempts) {
        await sleep(attempt * 400);
        continue;
      }
      throw err;
    }
  }

  if (!res) {
    throw lastError instanceof Error
      ? lastError
      : new ApiError(`Unable to connect to ICZPLAY API (${API_URL}).`, 0, {}, { isNetworkError: true });
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const msg =
      (Array.isArray(data.message) ? data.message.join(', ') : (data.message as string)) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }

  return data as T;
}
