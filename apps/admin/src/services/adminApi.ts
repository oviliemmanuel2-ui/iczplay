const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DEFAULT_API_URL = IS_PRODUCTION
  ? 'https://iczplay-api.vercel.app/api/v1'
  : 'http://localhost:4000/api/v1';

const REQUEST_TIMEOUT_MS = 12000;

function normalizeApiUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || DEFAULT_API_URL).trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

export const API_URL = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL);
export const WEB_URL = (
  process.env.NEXT_PUBLIC_WEB_URL ||
  (IS_PRODUCTION ? 'https://iczplay.vercel.app' : 'http://localhost:3000')
)
  .trim()
  .replace(/\/+$/, '');

const ADMIN_TOKEN_KEY = 'iczplay_admin_token';
const ADMIN_INFO_KEY = 'iczplay_admin_info';

export interface AdminInfo {
  id: string;
  email: string;
  fullName: string;
  role: { code: string; name: string };
  permissions: string[];
}

export class AdminApiError extends Error {
  status: number;
  isNetworkError: boolean;
  constructor(message: string, status: number, isNetworkError = false) {
    super(message);
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function getAdminSession(): { token: string | null; admin: AdminInfo | null } {
  if (typeof window === 'undefined') return { token: null, admin: null };
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const rawAdmin = localStorage.getItem(ADMIN_INFO_KEY);
  let admin: AdminInfo | null = null;
  try {
    admin = rawAdmin ? (JSON.parse(rawAdmin) as AdminInfo) : null;
  } catch {
    admin = null;
  }
  return { token, admin };
}

export function setAdminSession(token: string, admin: AdminInfo) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(admin));
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_INFO_KEY);
}

export async function adminFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const { token } = getAdminSession();
  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 2 : 1;

  let res: Response | null = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      res = await fetch(`${API_URL}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers as Record<string, string>),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      clearTimeout(timer);
      if (method === 'GET' && res.status >= 502 && res.status <= 504 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      break;
    } catch (err) {
      clearTimeout(timer);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new AdminApiError('Request timed out waiting for ICZPLAY Admin API.', 504, true);
      }
      throw new AdminApiError(
        `Unable to reach ICZPLAY Admin API (${API_URL}). Please verify connectivity and retry.`,
        0,
        true,
      );
    }
  }

  if (!res) {
    throw new AdminApiError(`Unable to reach ICZPLAY Admin API (${API_URL}).`, 0, true);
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
      `Admin request failed (${res.status})`;
    throw new AdminApiError(msg, res.status);
  }
  return data as T;
}
