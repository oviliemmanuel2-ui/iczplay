import { apiFetch, clearStoredTokens, getStoredTokens, setStoredTokens } from './api';

export interface WalletSummary {
  id: string;
  userId: string;
  currency: string;
  availableBalanceKobo: number;
  reservedBalanceKobo: number;
  pendingDepositKobo: number;
  totalDepositedKobo: number;
  totalWithdrawnKobo: number;
  totalWinningsKobo: number;
  updatedAt: string;
}

export interface UserMe {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  dateOfBirth: string;
  status: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  referralCode: string;
  createdAt: string;
  profile: {
    address?: string;
    city?: string;
    state?: string;
    country: string;
    currency: string;
    timezone?: string;
    language?: string;
    notifyEmail: boolean;
    notifySms: boolean;
    notifyPush: boolean;
    notifyOddsChanges: boolean;
    notifyPromotions: boolean;
  } | null;
  wallet: WalletSummary | null;
  latestKyc: {
    id: string;
    documentType: string;
    documentNumber: string;
    status: string;
    rejectionReason?: string;
    createdAt: string;
  } | null;
  rgLimit: {
    dailyDepositLimitKobo: number | null;
    weeklyDepositLimitKobo: number | null;
    monthlyDepositLimitKobo: number | null;
    dailyStakeLimitKobo: number | null;
    weeklyStakeLimitKobo: number | null;
    monthlyStakeLimitKobo: number | null;
    dailyLossLimitKobo: number | null;
    sessionLimitMinutes: number | null;
    coolOffUntil: string | null;
  } | null;
}

export async function registerCustomer(payload: {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  password: string;
  referralCode?: string;
  country?: string;
  currency?: string;
  timezone?: string;
  language?: string;
}) {
  const data = await apiFetch<{
    accessToken: string;
    refreshToken: string;
    user: UserMe;
    demoVerificationHints?: { emailVerifyToken: string; phoneVerifyCode: string };
  }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function loginCustomer(payload: {
  email: string;
  password: string;
  totpCode?: string;
}) {
  const data = await apiFetch<{
    requiresTwoFactor?: boolean;
    message?: string;
    accessToken?: string;
    refreshToken?: string;
    user?: UserMe;
  }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data.accessToken) {
    setStoredTokens(data.accessToken, data.refreshToken);
  }
  return data;
}

export async function logoutCustomer() {
  const { refreshToken } = getStoredTokens();
  try {
    await apiFetch('/auth/logout', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    // ignore
  }
  clearStoredTokens();
}

export async function fetchMe(): Promise<UserMe> {
  return apiFetch<UserMe>('/users/me', { auth: true });
}

export async function forgotPassword(email: string) {
  return apiFetch<{ success: boolean; message: string; demoResetToken?: string }>(
    '/auth/forgot-password',
    { method: 'POST', body: JSON.stringify({ email }) },
  );
}

export async function resetPassword(token: string, newPassword: string) {
  return apiFetch<{ success: boolean }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}
