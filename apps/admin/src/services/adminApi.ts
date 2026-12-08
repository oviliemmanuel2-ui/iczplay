export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
export const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost:3000';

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
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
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
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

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
