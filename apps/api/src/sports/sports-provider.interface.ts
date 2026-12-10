export interface NormalizedOddsUpdate {
  eventExternalRef: string;
  marketType: string;
  selectionCode: string;
  newOddsScaled: number;
  providerRef: string;
}

export interface NormalizedSelection {
  code: string;
  name: string;
  oddsScaled: number;
  status?: 'ACTIVE' | 'SUSPENDED';
  providerSelectionId?: string;
}

export interface NormalizedMarket {
  type: string;
  category?: string;
  name: string;
  line?: string | null;
  isMain: boolean;
  status?: 'OPEN' | 'SUSPENDED';
  providerMarketId?: string;
  providerMarketKey?: string;
  selections: NormalizedSelection[];
}

export interface NormalizedCompetition {
  slug: string;
  name: string;
  sportSlug: string;
  country: string;
  region: string;
  externalKey: string;
  isFeatured?: boolean;
}

export interface NormalizedEvent {
  externalRef: string;
  providerCode: string;
  sportSlug: string;
  competition: NormalizedCompetition;
  homeTeamName: string;
  awayTeamName: string;
  homeLogoUrl?: string | null;
  awayLogoUrl?: string | null;
  startTime: Date;
  status: 'UPCOMING' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';
  homeScore: number;
  awayScore: number;
  matchMinute?: number | null;
  period?: string | null;
  isFeatured?: boolean;
  statsJson?: string | null;
  markets: NormalizedMarket[];
}

export interface NormalizedScoreUpdate {
  externalRef: string;
  providerCode: string;
  status: 'UPCOMING' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';
  homeScore: number;
  awayScore: number;
  matchMinute?: number | null;
  period?: string | null;
}

export interface ProviderHealthStatus {
  providerCode: string;
  name: string;
  configured: boolean;
  ok: boolean;
  httpStatus?: number;
  latencyMs?: number;
  message: string;
}

export interface ProviderSyncResult {
  providerCode: string;
  events: NormalizedEvent[];
  scores: NormalizedScoreUpdate[];
  error?: string;
  httpStatus?: number;
  latencyMs: number;
}

export interface ISportsDataProvider {
  readonly code: string;
  readonly name: string;
  isConfigured(): boolean;
  checkHealth(): Promise<ProviderHealthStatus>;
  fetchFixturesAndOdds(sportSlug?: string, dateIso?: string): Promise<ProviderSyncResult>;
  syncOdds(): Promise<NormalizedOddsUpdate[]>;
}
