'use client';

import React, { useEffect, useState } from 'react';
import { formatOdds } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface EventRow {
  id: string;
  status: string;
  homeScore: number;
  awayScore: number;
  startTime: string;
  homeTeam: { name: string };
  awayTeam: { name: string };
  competition: { name: string };
  markets: Array<{
    id: string;
    name: string;
    status: string;
    selections: Array<{ id: string; name: string; oddsScaled: number }>;
  }>;
}

interface MarketConfigRow {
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
}

interface MarketCompletenessReport {
  sportSlug: string;
  totalEvents: number;
  eventsWithMarkets: number;
  eventsWithoutMarkets: number;
  totalMarkets: number;
  availableMarketsCount?: number;
  importedMarketsCount?: number;
  availableOutcomesCount?: number;
  importedOutcomesCount?: number;
  marketsMissingOddsCount?: number;
  unsupportedMarketsCount?: number;
  averageMarketsPerEvent: number;
  availableMarketTypes: Array<{ marketType: string; category: string; count: number }>;
  missingExpectedMarketTypes: Array<{ marketType: string; label: string; category: string; reason: string }>;
  marketsWithMissingOutcomes: number;
  marketsWithInvalidOdds: number;
  suspendedMarketsCount: number;
  providerApiErrors?: Array<{ providerCode: string; error: string; consecutiveErrors: number; lastAttemptAt: string | null }>;
  eventMappingErrors?: Array<{ eventRef: string; providerCode: string; reason: string; timestamp: string }>;
  marketMappingErrors?: Array<{ eventRef: string; marketKey: string; providerCode: string; reason: string; timestamp: string }>;
  lastSuccessfulSyncAt: string | null;
  providers: Array<{ code: string; name: string; configured: boolean }>;
}

interface ProviderMappingRow {
  id: string;
  providerCode: string;
  providerMarketKey: string;
  providerMarketName: string;
  sportSlug: string;
  iczMarketType: string;
  category: string;
  isAutoDiscovered: boolean;
  isEnabled: boolean;
  lastSeenAt: string;
}

export default function AdminSportsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [sports, setSports] = useState<Array<{ id: string; name: string }>>([]);
  const [comps, setComps] = useState<Array<{ id: string; name: string }>>([]);
  const [marketConfigs, setMarketConfigs] = useState<MarketConfigRow[]>([]);
  const [completeness, setCompleteness] = useState<MarketCompletenessReport | null>(null);
  const [mappings, setMappings] = useState<ProviderMappingRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [sportId, setSportId] = useState('');
  const [competitionId, setCompetitionId] = useState('');
  const [homeTeamName, setHomeTeamName] = useState('');
  const [awayTeamName, setAwayTeamName] = useState('');
  const [startTime, setStartTime] = useState(
    new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 16),
  );

  const [settleId, setSettleId] = useState<string | null>(null);
  const [homeScore, setHomeScore] = useState('2');
  const [awayScore, setAwayScore] = useState('1');
  const [settleStatus, setSettleStatus] = useState<'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED'>('FINISHED');
  const [rawInspectData, setRawInspectData] = useState<{
    eventId: string;
    rawResponse: unknown;
    diagnostics: unknown;
  } | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const load = async () => {
    const [evts, sps, cms, mCfgs, compReport, mapRows] = await Promise.all([
      adminFetch<EventRow[]>('/events'),
      adminFetch<Array<{ id: string; name: string }>>('/sports'),
      adminFetch<Array<{ id: string; name: string }>>('/competitions'),
      adminFetch<MarketConfigRow[]>('/admin/market-configs').catch(() => []),
      adminFetch<MarketCompletenessReport>('/admin/markets/completeness').catch(() => null),
      adminFetch<ProviderMappingRow[]>('/admin/market-mappings').catch(() => []),
    ]);
    setEvents(evts);
    setSports(sps);
    setComps(cms);
    setMarketConfigs(mCfgs);
    setCompleteness(compReport);
    setMappings(mapRows);
    if (sps.length && !sportId) setSportId(sps[0].id);
    if (cms.length && !competitionId) setCompetitionId(cms[0].id);
  };

  const toggleMappingEnabled = async (id: string, current: boolean) => {
    try {
      await adminFetch(`/admin/market-mappings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled: !current }),
      });
      setMsg(`Updated provider market mapping ${id}`);
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to update mapping');
    }
  };

  const toggleMarketConfigFlag = async (
    marketType: string,
    field: 'isEnabled' | 'allowPreMatch' | 'allowLive' | 'allowBetBuilder' | 'allowCashOut',
    currentValue: boolean,
  ) => {
    try {
      await adminFetch(`/admin/market-configs/${encodeURIComponent(marketType)}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !currentValue }),
      });
      setMsg(`Updated ${marketType}: ${field} = ${String(!currentValue)}`);
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to update market template');
    }
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/events', {
        method: 'POST',
        body: JSON.stringify({
          sportId,
          competitionId,
          homeTeamName,
          awayTeamName,
          startTime: new Date(startTime).toISOString(),
        }),
      });
      setHomeTeamName('');
      setAwayTeamName('');
      setMsg('Event created with 1X2 & Over/Under markets');
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to create event');
    }
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleId) return;
    try {
      const res = await adminFetch<{ settledBetsCount: number }>(`/admin/events/${settleId}/settle`, {
        method: 'POST',
        body: JSON.stringify({
          status: settleStatus,
          homeScore: Number(homeScore),
          awayScore: Number(awayScore),
        }),
      });
      setMsg(`Event settled (${settleStatus})! Automatically settled ${res.settledBetsCount} bet(s).`);
      setSettleId(null);
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Settlement failed');
    }
  };

  const toggleMarket = async (marketId: string, curStatus: string) => {
    const next = curStatus === 'OPEN' ? 'SUSPENDED' : 'OPEN';
    await adminFetch(`/admin/markets/${marketId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    setMsg(`Market ${next}`);
    await load();
  };

  const editOdds = async (selId: string, curOdds: number) => {
    const val = prompt('New decimal odds (e.g. 2.15):', formatOdds(curOdds));
    if (!val) return;
    const oddsScaled = Math.round(Number(val) * 100);
    await adminFetch(`/admin/selections/${selId}/odds`, {
      method: 'PATCH',
      body: JSON.stringify({ oddsScaled }),
    });
    setMsg(`Odds updated to ${formatOdds(oddsScaled)}`);
    await load();
  };

  const handleInspectRawProvider = async (eventId: string) => {
    setInspectLoading(true);
    setMsg(null);
    try {
      const [rawResponse, diagnostics] = await Promise.all([
        adminFetch(`/admin/events/${eventId}/raw-provider-response`),
        adminFetch(`/admin/events/${eventId}/market-diagnostics`),
      ]);
      setRawInspectData({ eventId, rawResponse, diagnostics });
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to inspect raw provider payload');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleBulkEventMarkets = async (eventId: string, action: 'suspend-markets' | 'reopen-markets') => {
    try {
      const res = await adminFetch<{ status: string; dbMarketsUpdated: number; snapshotMarketsUpdated: number }>(
        `/admin/events/${eventId}/${action}`,
        { method: 'POST', body: JSON.stringify({}) },
      );
      setMsg(
        `Event ${eventId} markets ${res.status} (DB: ${res.dbMarketsUpdated}, Live Snapshot: ${res.snapshotMarketsUpdated})`,
      );
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to update event markets');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-white">Sports, Odds &amp; Settlement Engine</h1>
      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="icz-card p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs items-end"
      >
        <div>
          <label className="text-slate-300 font-semibold">Sport</label>
          <select
            value={sportId}
            onChange={(e) => setSportId(e.target.value)}
            className="icz-input mt-1"
          >
            {sports.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-300 font-semibold">Competition</label>
          <select
            value={competitionId}
            onChange={(e) => setCompetitionId(e.target.value)}
            className="icz-input mt-1"
          >
            {comps.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-300 font-semibold">Home Team</label>
          <input
            required
            value={homeTeamName}
            onChange={(e) => setHomeTeamName(e.target.value)}
            className="icz-input mt-1"
          />
        </div>
        <div>
          <label className="text-slate-300 font-semibold">Away Team</label>
          <input
            required
            value={awayTeamName}
            onChange={(e) => setAwayTeamName(e.target.value)}
            className="icz-input mt-1"
          />
        </div>
        <div>
          <label className="text-slate-300 font-semibold">Kickoff</label>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="icz-input mt-1"
          />
        </div>
        <button className="icz-btn-primary text-xs py-2.5">+ Create Event</button>
      </form>

      {settleId && (
        <form
          onSubmit={handleSettle}
          className="rounded-2xl border border-[#FFB020]/50 bg-[#FFB020]/10 p-4 flex flex-wrap items-end gap-3 text-xs"
        >
          <div className="font-extrabold text-[#FFB020] w-full">
            Record Official Result &amp; Run Automatic Settlement
          </div>
          <div>
            <label className="text-slate-200 font-semibold">Final Status</label>
            <select
              value={settleStatus}
              onChange={(e) => setSettleStatus(e.target.value as typeof settleStatus)}
              className="icz-input mt-1 block w-auto"
            >
              <option value="FINISHED">FINISHED</option>
              <option value="CANCELLED">CANCELLED (Void)</option>
              <option value="POSTPONED">POSTPONED (Void)</option>
              <option value="ABANDONED">ABANDONED (Void)</option>
            </select>
          </div>
          <div>
            <label className="text-slate-200 font-semibold">Home Score</label>
            <input
              type="number"
              min={0}
              value={homeScore}
              onChange={(e) => setHomeScore(e.target.value)}
              className="icz-input mt-1 block w-20"
            />
          </div>
          <div>
            <label className="text-slate-200 font-semibold">Away Score</label>
            <input
              type="number"
              min={0}
              value={awayScore}
              onChange={(e) => setAwayScore(e.target.value)}
              className="icz-input mt-1 block w-20"
            />
          </div>
          <button className="icz-btn-primary text-xs px-4 py-2">Confirm &amp; Settle Bets</button>
          <button
            type="button"
            onClick={() => setSettleId(null)}
            className="rounded-xl border border-[#2D3F61] bg-[#101C35] px-3 py-2 text-slate-200"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="space-y-3">
        {events.map((evt) => (
          <div key={evt.id} className="icz-card p-4 text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-extrabold text-white text-sm">
                  {evt.homeTeam.name} vs {evt.awayTeam.name}
                </span>
                <span className="ml-2 text-slate-300">
                  ({evt.competition.name}) · {evt.status} · Score {evt.homeScore}:{evt.awayScore}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleInspectRawProvider(evt.id)}
                  className="rounded-xl border border-[#2D3F61] bg-[#101C35] px-3 py-1.5 font-bold text-slate-200 hover:border-[#00E676] hover:text-white"
                >
                  {inspectLoading ? 'Loading...' : 'Inspect Raw Provider'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkEventMarkets(evt.id, 'suspend-markets')}
                  className="rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-1.5 font-bold text-red-200 hover:bg-red-500/25"
                >
                  Suspend Markets
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkEventMarkets(evt.id, 'reopen-markets')}
                  className="rounded-xl border border-[#00E676]/40 bg-[#00E676]/15 px-3 py-1.5 font-bold text-[#00E676] hover:bg-[#00E676]/25"
                >
                  Reopen Markets
                </button>
                <button
                  onClick={() => setSettleId(evt.id)}
                  className="rounded-xl bg-[#FFB020] px-3.5 py-1.5 font-extrabold text-[#101C35] hover:brightness-105"
                >
                  Settle Event
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {evt.markets.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{m.name}</span>
                    <button
                      onClick={() => void toggleMarket(m.id, m.status)}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                        m.status === 'OPEN'
                          ? 'bg-[#00E676]/20 text-[#00E676]'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {m.status} (Toggle)
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {m.selections.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => void editOdds(s.id, s.oddsScaled)}
                        className="rounded-lg border border-[#2D3F61] bg-[#0B1427] px-2.5 py-1 text-[11px] hover:border-[#00E676] transition"
                      >
                        {s.name}: <span className="font-extrabold text-[#00E676]">{formatOdds(s.oddsScaled)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="icz-card p-5 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-white">Betting Markets &amp; Category Configuration</h2>
          <p className="text-xs text-slate-300">
            Enable, disable, and configure pre-match, in-play, Bet Builder, and cash-out availability across all sportsbook markets.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#2D3F61] text-slate-400">
                <th className="py-2 pr-3">Market</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Enabled</th>
                <th className="py-2 px-3">Pre-Match</th>
                <th className="py-2 px-3">Live</th>
                <th className="py-2 px-3">Bet Builder</th>
                <th className="py-2 px-3">Cash-Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2D3F61]/60">
              {marketConfigs.map((cfg) => (
                <tr key={cfg.marketType} className="hover:bg-[#101C35]/50">
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-white">{cfg.label}</div>
                    <div className="text-[10px] font-mono text-slate-400">{cfg.marketType}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="rounded bg-[#101C35] border border-[#2D3F61] px-2 py-0.5 text-[10px] font-bold text-[#00E676]">
                      {cfg.category}
                    </span>
                  </td>
                  {(
                    [
                      'isEnabled',
                      'allowPreMatch',
                      'allowLive',
                      'allowBetBuilder',
                      'allowCashOut',
                    ] as const
                  ).map((flag) => (
                    <td key={flag} className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => void toggleMarketConfigFlag(cfg.marketType, flag, cfg[flag])}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold transition ${
                          cfg[flag]
                            ? 'bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/40'
                            : 'bg-slate-800 text-slate-400 border border-[#2D3F61]'
                        }`}
                      >
                        {cfg[flag] ? 'ON' : 'OFF'}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rawInspectData && (
        <div className="icz-card p-5 space-y-3 border border-[#00E676]/40">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#00E676]">
                Raw Provider Payload &amp; Market Mapping Diagnostics ({rawInspectData.eventId})
              </h2>
              <p className="text-xs text-slate-300">
                Inspects raw JSON/XML summary from connected odds providers and explains any missing markets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRawInspectData(null)}
              className="rounded-lg border border-[#2D3F61] bg-[#101C35] px-3 py-1 text-xs font-bold text-slate-200 hover:text-white"
            >
              Close Inspector
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            <div>
              <div className="mb-1 font-bold text-slate-300">Market Diagnostics</div>
              <pre className="max-h-72 overflow-auto rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 font-mono text-slate-200">
                {JSON.stringify(rawInspectData.diagnostics, null, 2)}
              </pre>
            </div>
            <div>
              <div className="mb-1 font-bold text-slate-300">Raw Provider Response</div>
              <pre className="max-h-72 overflow-auto rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 font-mono text-[#00E676]">
                {JSON.stringify(rawInspectData.rawResponse, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {completeness && (
        <div className="icz-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white">Market Completeness &amp; Discovery Monitor</h2>
              <p className="text-xs text-slate-300">
                Real-time audit of imported provider markets, outcomes, missing odds, mapping errors, and provider failover status.
              </p>
            </div>
            <span className="text-[11px] text-slate-400">
              Last Sync: {completeness.lastSuccessfulSyncAt || 'On demand'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">Events With Markets</div>
              <div className="text-lg font-black text-[#00E676] mt-0.5">
                {completeness.eventsWithMarkets} / {completeness.totalEvents}
              </div>
            </div>
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">Imported / Available Mkts</div>
              <div className="text-lg font-black text-white mt-0.5">
                {completeness.importedMarketsCount ?? completeness.totalMarkets} /{' '}
                {completeness.availableMarketsCount ?? completeness.totalMarkets}
              </div>
            </div>
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">Imported / Total Outcomes</div>
              <div className="text-lg font-black text-[#00E676] mt-0.5">
                {completeness.importedOutcomesCount ?? 0} / {completeness.availableOutcomesCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">Missing Odds / Unsupported</div>
              <div className="text-lg font-black text-[#FFB020] mt-0.5">
                {completeness.marketsMissingOddsCount ?? completeness.marketsWithInvalidOdds} /{' '}
                {completeness.unsupportedMarketsCount ?? completeness.missingExpectedMarketTypes.length}
              </div>
            </div>
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">Suspended Markets</div>
              <div className="text-lg font-black text-white mt-0.5">
                {completeness.suspendedMarketsCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
              <div className="text-slate-400">API / Mapping Errors</div>
              <div className="text-lg font-black text-red-300 mt-0.5">
                {completeness.providerApiErrors?.length ?? 0} /{' '}
                {(completeness.eventMappingErrors?.length ?? 0) +
                  (completeness.marketMappingErrors?.length ?? 0)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3.5 space-y-2">
              <div className="font-bold text-[#00E676]">
                Active Imported Market Types ({completeness.availableMarketTypes.length})
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {completeness.availableMarketTypes.map((m) => (
                  <span
                    key={m.marketType}
                    className="rounded-lg border border-[#2D3F61] bg-[#1E2B43] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    {m.marketType} ({m.count})
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3.5 space-y-2">
              <div className="font-bold text-[#FFB020]">
                Missing Expected Markets ({completeness.missingExpectedMarketTypes.length})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {completeness.missingExpectedMarketTypes.slice(0, 12).map((m) => (
                  <div key={m.marketType} className="flex justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-white">{m.label}</span>
                    <span className="text-slate-400 truncate">{m.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {mappings.length > 0 && (
        <div className="icz-card p-5 space-y-3">
          <h2 className="text-lg font-extrabold text-white">Auto-Discovered Provider Market Mappings</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#2D3F61] text-slate-400">
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2 px-3">Provider Key</th>
                  <th className="py-2 px-3">Sport</th>
                  <th className="py-2 px-3">Mapped Type</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2D3F61]/60">
                {mappings.map((mp) => (
                  <tr key={mp.id}>
                    <td className="py-2 pr-3 font-mono text-slate-300">{mp.providerCode}</td>
                    <td className="py-2 px-3 font-bold text-white">{mp.providerMarketName}</td>
                    <td className="py-2 px-3 text-slate-300">{mp.sportSlug}</td>
                    <td className="py-2 px-3 font-mono text-[#00E676]">{mp.iczMarketType}</td>
                    <td className="py-2 px-3">{mp.category}</td>
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => void toggleMappingEnabled(mp.id, mp.isEnabled)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                          mp.isEnabled
                            ? 'bg-[#00E676]/20 text-[#00E676]'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {mp.isEnabled ? 'ENABLED' : 'DISABLED'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
