export interface NormalizedOddsUpdate {
  eventExternalRef: string;
  marketType: string;
  selectionCode: string;
  newOddsScaled: number;
  providerRef: string;
}

export interface ISportsDataProvider {
  readonly code: string;
  syncOdds(): Promise<NormalizedOddsUpdate[]>;
}
