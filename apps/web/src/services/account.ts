import { apiFetch } from './api';

export async function fetchAccountDashboard() {
  return apiFetch<{
    wallet: unknown;
    bettingSummary: {
      totalBets: number;
      activeBets: number;
      settledBets: number;
      winningBets: number;
      losingBets: number;
      cancelledOrVoidBets: number;
      totalStakedKobo: number;
    };
  }>('/users/me/dashboard', { auth: true });
}

export async function updateProfile(payload: Record<string, unknown>) {
  return apiFetch('/users/me', {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return apiFetch('/users/me/change-password', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function verifyEmail(token?: string) {
  return apiFetch('/auth/verify-email', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ token }),
  });
}

export async function verifyPhone(code: string) {
  return apiFetch('/auth/verify-phone', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ code }),
  });
}

export async function setup2FA() {
  return apiFetch<{ secret: string; otpauthUri: string }>('/auth/2fa/setup', {
    method: 'POST',
    auth: true,
  });
}

export async function enable2FA(code: string) {
  return apiFetch('/auth/2fa/enable', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ code }),
  });
}

export async function disable2FA(code: string) {
  return apiFetch('/auth/2fa/disable', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ code }),
  });
}

export async function fetchSessions() {
  return apiFetch<Array<{ id: string; deviceInfo: string; ipAddress: string; createdAt: string }>>(
    '/auth/sessions',
    { auth: true },
  );
}

export async function revokeSession(id: string) {
  return apiFetch(`/auth/sessions/${id}`, { method: 'DELETE', auth: true });
}

export async function fetchKyc() {
  return apiFetch<
    Array<{
      id: string;
      documentType: string;
      documentNumber: string;
      fullNameOnDoc: string;
      status: string;
      rejectionReason?: string;
      createdAt: string;
    }>
  >('/kyc', { auth: true });
}

export async function submitKyc(payload: {
  documentType: string;
  documentNumber: string;
  fullNameOnDoc: string;
  dateOfBirth: string;
}) {
  return apiFetch('/kyc', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateRgLimits(payload: Record<string, number | null>) {
  return apiFetch('/responsible-gambling/limits', {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function setRgTimeout(hours: number) {
  return apiFetch('/responsible-gambling/timeout', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ hours }),
  });
}

export async function selfExclude(type: 'TEMPORARY' | 'PERMANENT', days?: number, reason?: string) {
  return apiFetch('/responsible-gambling/self-exclude', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ type, days, reason }),
  });
}

export async function fetchActivityStatement() {
  return apiFetch<{
    generatedAt: string;
    bets: unknown[];
    deposits: unknown[];
    withdrawals: unknown[];
  }>('/users/me/activity-statement', { auth: true });
}

export async function fetchNotifications() {
  return apiFetch<{
    items: Array<{
      id: string;
      category: string;
      title: string;
      message: string;
      isRead: boolean;
      createdAt: string;
    }>;
    unreadCount: number;
  }>('/notifications', { auth: true });
}

export async function markNotificationRead(id: string) {
  return apiFetch(`/notifications/${id}/read`, { method: 'PATCH', auth: true });
}

export async function markAllNotificationsRead() {
  return apiFetch('/notifications/read-all', { method: 'POST', auth: true });
}
