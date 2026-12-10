export type ProviderRole = 'PRIMARY' | 'SECONDARY' | 'AGGREGATOR' | 'SUPPLEMENTAL' | 'FALLBACK';

export interface ProviderCapabilities {
  priority: number;
  role: ProviderRole;
  supportsWebSocket: boolean;
  transport: 'AMQP_091_REST' | 'ABLY_PUSH_OAUTH_REST' | 'REST_POLLING';
  supportsPreMatch: boolean;
  supportsLiveOdds: boolean;
  supportsPlayerProps: boolean;
  supportsAlternativeLines: boolean;
  supportsCornersCards: boolean;
  supportsHistoricalOdds: boolean;
  realMoneyAuthorized: boolean;
  requiredEnvVars: string[];
  documentationUrl: string;
  commercialModel: string;
}

export interface BookmakerQuote {
  providerCode: string;
  bookmaker?: string;
  oddsScaled: number;
  updatedAt: string;
}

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
  bookmakerQuotes?: BookmakerQuote[];
}

export interface NormalizedMarket {
  type: string;
  category?: string;
  name: string;
  line?: string | null;
  isMain: boolean;
  status?: 'OPEN' | 'SUSPENDED';
  providerCode?: string;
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
  rawPayload?: unknown;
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
  rateLimitRemaining?: number;
  rateLimitUsed?: number;
  message: string;
}

export interface ProviderSyncResult {
  providerCode: string;
  events: NormalizedEvent[];
  scores: NormalizedScoreUpdate[];
  error?: string;
  httpStatus?: number;
  rateLimitRemaining?: number;
  rateLimitUsed?: number;
  latencyMs: number;
}

export interface ISportsDataProvider {
  readonly code: string;
  readonly name: string;
  readonly priority: number;
  readonly role: ProviderRole;
  getCapabilities(): ProviderCapabilities;
  isConfigured(): boolean;
  checkHealth(): Promise<ProviderHealthStatus>;
  fetchFixturesAndOdds(sportSlug?: string, dateIso?: string): Promise<ProviderSyncResult>;
  fetchEventExtendedMarkets?(externalRef: string, sportSlug: string): Promise<NormalizedMarket[]>;
  syncOdds(): Promise<NormalizedOddsUpdate[]>;
}
