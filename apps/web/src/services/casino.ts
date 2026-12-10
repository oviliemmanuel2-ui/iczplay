import { apiFetch } from './api';

export interface CasinoCategoryItem {
  code: string;
  label: string;
  displayOrder: number;
}

export interface CasinoProviderItem {
  id: string;
  code: string;
  name: string;
  adapterType: string;
  isLicensed: boolean;
  isActive: boolean;
  status: string;
}

export interface CasinoGameItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  providerCode: string;
  providerName: string;
  rtpBps: number | null;
  volatility: string | null;
  isOriginal: boolean;
  isFeatured: boolean;
  launchable: boolean;
  status: string;
  minBetMinor: number;
  maxBetMinor: number;
  description: string;
}

export interface CasinoCatalogResponse {
  categories: CasinoCategoryItem[];
  providersConfigured: boolean;
  providers: CasinoProviderItem[];
  games: CasinoGameItem[];
  complianceNote: string;
}

export interface ProvablyFairVerifyResponse {
  algorithm: string;
  serverSeedHash: string;
  message: string;
  hmacHex: string;
  normalizedFloat: number;
  rollOutOf100: number;
}

export async function fetchCasinoCatalog(params?: {
  category?: string;
  search?: string;
  provider?: string;
}) {
  const sp = new URLSearchParams();
  if (params?.category) sp.set('category', params.category);
  if (params?.search) sp.set('search', params.search);
  if (params?.provider) sp.set('provider', params.provider);
  const qs = sp.toString();
  return apiFetch<CasinoCatalogResponse>(`/casino/catalog${qs ? `?${qs}` : ''}`);
}

export async function verifyProvablyFair(payload: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
}) {
  return apiFetch<ProvablyFairVerifyResponse>('/casino/provably-fair/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function launchCasinoSession(payload: { gameSlug: string; mode?: 'DEMO' | 'REAL' }) {
  return apiFetch<{
    sessionId: string;
    sessionToken: string;
    launchUrl: string | null;
    gameSlug: string;
    providerCode: string;
    currency: string;
    mode: string;
  }>('/casino/sessions/launch', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchCasinoFavorites() {
  return apiFetch<Array<{ gameId: string; slug: string; name: string; category: string }>>(
    '/casino/favorites',
    { auth: true },
  );
}

export async function toggleCasinoFavorite(gameId: string, add: boolean) {
  return apiFetch(`/casino/favorites/${encodeURIComponent(gameId)}`, {
    method: add ? 'POST' : 'DELETE',
    auth: true,
  });
}

export async function fetchCasinoHistory() {
  return apiFetch<{ sessions: unknown[]; transactions: unknown[] }>('/casino/history', { auth: true });
}
