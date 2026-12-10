import { apiFetch } from './api';

export interface BookmakerQuoteItem {
  providerCode: string;
  bookmaker?: string;
  oddsScaled: number;
  updatedAt: string;
}

export interface SelectionItem {
  id: string;
  marketId: string;
  code: string;
  name: string;
  oddsScaled: number;
  previousOddsScaled?: number | null;
  status: string;
  providerCode?: string | null;
  bookmakerQuotes?: BookmakerQuoteItem[];
}

export interface MarketItem {
  id: string;
  eventId: string;
  type: string;
  category?: string;
  name: string;
  line: string | null;
  status: string;
  isMain: boolean;
  providerMarketId?: string | null;
  providerCode?: string | null;
  lastOddsUpdatedAt?: string | null;
  selections: SelectionItem[];
}

export interface SportEvent {
  id: string;
  sportId: string;
  competitionId: string;
  startTime: string;
  status: string;
  homeScore: number;
  awayScore: number;
  matchMinute: number | null;
  period: string | null;
  isFeatured: boolean;
  providerCode?: string | null;
  providerRefs?: Record<string, string>;
  oddsComparisonCount?: number;
  lastSyncedAt?: string | null;
  isSimulated?: boolean;
  statsJson: string | null;
  sport: { id: string; slug: string; name: string; icon?: string };
  competition: { id: string; slug: string; name: string; country: string; region?: string };
  homeTeam: { id: string; name: string; shortName: string; logoUrl?: string | null };
  awayTeam: { id: string; name: string; shortName: string; logoUrl?: string | null };
  markets: MarketItem[];
  _count?: { markets: number };
}

export interface SportCategory {
  id: string;
  slug: string;
  name: string;
  icon: string;
  displayOrder: number;
  _count: { events: number };
}

export interface CompetitionCategory {
  id: string;
  slug: string;
  name: string;
  country: string;
  region?: string;
  isFeatured: boolean;
  sport: { slug: string; name: string };
  _count: { events: number };
}

export interface SportsbookStatusResponse {
  databaseConnected?: boolean;
  databaseMessage?: string | null;
  dataSourceMode?: string;
  sportsCount: number;
  liveCount: number;
  upcomingCount: number;
  completedCount?: number;
  providersConfigured: boolean;
  licensedOddsConfigured?: boolean;
  configuredProviders: Array<{ code: string; name: string }>;
  message: string;
}

export async function fetchSports() {
  return apiFetch<SportCategory[]>('/sports');
}

export async function fetchSportsbookStatus() {
  return apiFetch<SportsbookStatusResponse>('/sports/status');
}

export async function fetchCompetitions(sport?: string, region?: string, country?: string) {
  const sp = new URLSearchParams();
  if (sport) sp.set('sport', sport);
  if (region) sp.set('region', region);
  if (country) sp.set('country', country);
  const qs = sp.toString();
  return apiFetch<CompetitionCategory[]>(`/competitions${qs ? `?${qs}` : ''}`);
}

export async function fetchEvents(params: {
  sport?: string;
  competition?: string;
  country?: string;
  region?: string;
  status?: string;
  timeframe?: string;
  date?: string;
  tzOffset?: number;
  featured?: boolean;
  search?: string;
} = {}) {
  const sp = new URLSearchParams();
  if (params.sport) sp.set('sport', params.sport);
  if (params.competition) sp.set('competition', params.competition);
  if (params.country) sp.set('country', params.country);
  if (params.region) sp.set('region', params.region);
  if (params.status) sp.set('status', params.status);
  if (params.timeframe) sp.set('timeframe', params.timeframe);
  if (params.date) sp.set('date', params.date);
  if (params.tzOffset !== undefined) sp.set('tzOffset', String(params.tzOffset));
  if (params.featured) sp.set('featured', 'true');
  if (params.search) sp.set('search', params.search);
  const qs = sp.toString();
  return apiFetch<SportEvent[]>(`/events${qs ? `?${qs}` : ''}`);
}

export async function fetchEventDetail(id: string) {
  return apiFetch<SportEvent>(`/events/${encodeURIComponent(id)}`);
}

export async function fetchMarketCatalog() {
  return apiFetch<{
    categories: Array<{ code: string; label: string; displayOrder: number }>;
    templates: Array<{
      marketType: string;
      label: string;
      category: string;
      sportSlugs: string[];
      isEnabled: boolean;
      allowPreMatch: boolean;
      allowLive: boolean;
      allowBetBuilder: boolean;
      allowCashOut: boolean;
      displayOrder: number;
    }>;
  }>('/markets/catalog');
}
