import { apiFetch } from './api';

export interface SelectionItem {
  id: string;
  marketId: string;
  code: string;
  name: string;
  oddsScaled: number;
  status: string;
}

export interface MarketItem {
  id: string;
  eventId: string;
  type: string;
  name: string;
  line: string | null;
  status: string;
  isMain: boolean;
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
  statsJson: string | null;
  sport: { id: string; slug: string; name: string; icon?: string };
  competition: { id: string; slug: string; name: string; country: string };
  homeTeam: { id: string; name: string; shortName: string };
  awayTeam: { id: string; name: string; shortName: string };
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
  isFeatured: boolean;
  sport: { slug: string; name: string };
  _count: { events: number };
}

export async function fetchSports() {
  return apiFetch<SportCategory[]>('/sports');
}

export async function fetchCompetitions(sport?: string) {
  const qs = sport ? `?sport=${encodeURIComponent(sport)}` : '';
  return apiFetch<CompetitionCategory[]>(`/competitions${qs}`);
}

export async function fetchEvents(params: {
  sport?: string;
  competition?: string;
  status?: string;
  timeframe?: string;
  featured?: boolean;
  search?: string;
} = {}) {
  const sp = new URLSearchParams();
  if (params.sport) sp.set('sport', params.sport);
  if (params.competition) sp.set('competition', params.competition);
  if (params.status) sp.set('status', params.status);
  if (params.timeframe) sp.set('timeframe', params.timeframe);
  if (params.featured) sp.set('featured', 'true');
  if (params.search) sp.set('search', params.search);
  const qs = sp.toString();
  return apiFetch<SportEvent[]>(`/events${qs ? `?${qs}` : ''}`);
}

export async function fetchEventDetail(id: string) {
  return apiFetch<SportEvent>(`/events/${id}`);
}
