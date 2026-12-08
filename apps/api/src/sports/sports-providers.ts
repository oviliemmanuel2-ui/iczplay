import { ISportsDataProvider, NormalizedOddsUpdate } from './sports-provider.interface';

export class DemoSportsFeedAdapter implements ISportsDataProvider {
  readonly code = 'ICZPLAY_DEMO_FEED';

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    // Proprietary simulated feed; live ticking handled by SportsService in Demo Mode.
    return [];
  }
}

export class TheOddsApiAdapter implements ISportsDataProvider {
  readonly code = 'THE_ODDS_API';

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    const apiKey = process.env.THE_ODDS_API_KEY;
    if (!apiKey) {
      return [];
    }
    const res = await fetch(
      `https://api.the-odds-api.com/v4/sports/soccer_epl/odds/?apiKey=${encodeURIComponent(apiKey)}&regions=eu&markets=h2h`,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      id: string;
      home_team: string;
      away_team: string;
      bookmakers?: Array<{
        markets?: Array<{ outcomes?: Array<{ name: string; price: number }> }>;
      }>;
    }>;

    const updates: NormalizedOddsUpdate[] = [];
    for (const item of data) {
      const outcomes = item.bookmakers?.[0]?.markets?.[0]?.outcomes || [];
      for (const o of outcomes) {
        const code =
          o.name === item.home_team ? 'HOME' : o.name === item.away_team ? 'AWAY' : 'DRAW';
        updates.push({
          eventExternalRef: item.id,
          marketType: '1X2',
          selectionCode: code,
          newOddsScaled: Math.max(101, Math.round(o.price * 100)),
          providerRef: 'THE_ODDS_API',
        });
      }
    }
    return updates;
  }
}
