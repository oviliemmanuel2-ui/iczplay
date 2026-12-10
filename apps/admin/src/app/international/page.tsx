'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Globe2, RefreshCw, Activity, Coins, Radio } from 'lucide-react';
import { formatMoney } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface CountryRow {
  id: string;
  isoCode: string;
  name: string;
  region: string;
  defaultCurrency: string;
  defaultTimezone: string;
  minAge: number;
  bettingStatus: string;
  realMoneyAllowed: boolean;
  isActive: boolean;
  regulatoryNote: string | null;
}

interface CurrencyRow {
  code: string;
  symbol: string;
  name: string;
  decimals: number;
  locale: string;
  rateToUsdScaled6: number;
  minStakeMinor: number;
  maxPayoutMinor: number;
  isActive: boolean;
}

interface ProviderSummaryResponse {
  configuredCount: number;
  availableAdapters: Array<{ code: string; name: string; configured: boolean }>;
  recentLogs: Array<{
    id: string;
    providerCode: string;
    operation: string;
    status: string;
    httpStatus: number | null;
    latencyMs: number | null;
    eventsSynced: number;
    oddsSynced: number;
    errorMessage: string | null;
    createdAt: string;
  }>;
}

interface HealthCheckRow {
  providerCode: string;
  name: string;
  configured: boolean;
  ok: boolean;
  httpStatus?: number;
  latencyMs?: number;
  message: string;
}

interface ProviderMatrixRow {
  code: string;
  name: string;
  priority: number;
  role: string;
  configured: boolean;
  capabilities: {
    supportsWebSocket: boolean;
    transport: string;
    supportsPreMatch: boolean;
    supportsLiveOdds: boolean;
    supportsPlayerProps: boolean;
    supportsAlternativeLines: boolean;
    supportsCornersCards: boolean;
    supportsHistoricalOdds: boolean;
    realMoneyAuthorized: boolean;
    requiredEnvVars: string[];
    commercialModel: string;
  };
  telemetry: {
    lastAttemptAt: string | null;
    lastSuccessAt: string | null;
    lastError: string | null;
    lastLatencyMs: number | null;
    consecutiveErrors: number;
    failoverActive: boolean;
    rateLimitRemaining: number | null;
    eventsLastFetched: number;
  };
}

export default function AdminInternationalPage() {
  const [tab, setTab] = useState<'providers' | 'countries' | 'currencies'>('providers');
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyRow[]>([]);
  const [providers, setProviders] = useState<ProviderSummaryResponse | null>(null);
  const [providerMatrix, setProviderMatrix] = useState<ProviderMatrixRow[]>([]);
  const [healthResults, setHealthResults] = useState<HealthCheckRow[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [cList, curList, prov, matrix] = await Promise.all([
      adminFetch<CountryRow[]>('/admin/countries'),
      adminFetch<CurrencyRow[]>('/admin/currencies'),
      adminFetch<ProviderSummaryResponse>('/admin/providers'),
      adminFetch<ProviderMatrixRow[]>('/admin/providers/matrix').catch(() => []),
    ]);
    setCountries(cList);
    setCurrencies(curList);
    setProviders(prov);
    setProviderMatrix(matrix);
  }, []);

  useEffect(() => {
    void loadAll().catch((e) => setMsg(e instanceof Error ? e.message : 'Failed to load international settings'));
  }, [loadAll]);

  const handleHealthCheck = async () => {
    setCheckingHealth(true);
    setMsg(null);
    try {
      const res = await adminFetch<HealthCheckRow[]>('/admin/providers/health');
      setHealthResults(res);
      await loadAll();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Health check failed');
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setMsg(null);
    try {
      const res = await adminFetch<{
        syncedAt: string;
        results: Array<{ providerCode: string; configured: boolean; eventsSynced: number; oddsSynced: number; error?: string }>;
      }>('/admin/providers/sync', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const summary = res.results
        .map((r) => `${r.providerCode}: ${r.eventsSynced} events, ${r.oddsSynced} odds${r.error ? ` (${r.error})` : ''}`)
        .join(' | ');
      setMsg(`Sync completed: ${summary}`);
      await loadAll();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const updateCountryStatus = async (isoCode: string, bettingStatus: string) => {
    try {
      await adminFetch(`/admin/countries/${isoCode}`, {
        method: 'PATCH',
        body: JSON.stringify({ bettingStatus }),
      });
      setMsg(`Updated ${isoCode} jurisdiction status to ${bettingStatus}`);
      await loadAll();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Failed to update country');
    }
  };

  const toggleCurrency = async (code: string, isActive: boolean) => {
    try {
      await adminFetch(`/admin/currencies/${code}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !isActive }),
      });
      setMsg(`Currency ${code} ${!isActive ? 'enabled' : 'disabled'}`);
      await loadAll();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Failed to update currency');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">International Markets, Currencies &amp; Sports Feeds</h1>
          <p className="text-xs text-slate-300">
            Manage country licensing access, FX currencies, and real-time external sports provider health.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => void handleHealthCheck()}
            disabled={checkingHealth}
            className="icz-btn-secondary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
          >
            <Activity className="h-3.5 w-3.5 text-[#00E676]" />
            {checkingHealth ? 'Checking...' : 'Check Provider Health'}
          </button>
          <button
            onClick={() => void handleSync()}
            disabled={syncing}
            className="icz-btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Feeds...' : 'Sync Live Fixtures & Odds'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-4 py-2.5 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      <div className="flex gap-2 border-b border-[#2D3F61] pb-3">
        <button
          onClick={() => setTab('providers')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'providers' ? 'bg-[#00E676] text-[#101C35]' : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200'
          }`}
        >
          <Radio className="h-4 w-4" /> Sports Providers &amp; Health ({providers?.recentLogs.length ?? 0})
        </button>
        <button
          onClick={() => setTab('countries')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'countries' ? 'bg-[#00E676] text-[#101C35]' : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200'
          }`}
        >
          <Globe2 className="h-4 w-4" /> Countries &amp; Jurisdictions ({countries.length})
        </button>
        <button
          onClick={() => setTab('currencies')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'currencies' ? 'bg-[#00E676] text-[#101C35]' : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200'
          }`}
        >
          <Coins className="h-4 w-4" /> Currencies ({currencies.length})
        </button>
      </div>

      {tab === 'providers' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(providers?.availableAdapters || []).map((p) => {
              const hc = healthResults.find((h) => h.providerCode === p.code);
              return (
                <div key={p.code} className="icz-card p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-white">{p.code}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        p.configured ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-[#FFB020]/20 text-[#FFB020]'
                      }`}
                    >
                      {p.configured ? 'CONFIGURED' : 'KEY NOT SET'}
                    </span>
                  </div>
                  <div className="text-slate-200 font-semibold">{p.name}</div>
                  {hc && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-[11px] ${
                        hc.ok
                          ? 'border-[#00E676]/40 bg-[#00E676]/10 text-[#00E676]'
                          : 'border-red-400/40 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {hc.message} {hc.latencyMs ? `(${hc.latencyMs}ms)` : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {providerMatrix.length > 0 && (
            <div className="icz-card overflow-x-auto">
              <div className="border-b border-[#2D3F61] bg-[#101C35] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white">
                Enterprise Odds Provider Evaluation &amp; Failover Matrix
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#101C35] text-slate-400 border-b border-[#2D3F61]">
                  <tr>
                    <th className="px-4 py-2.5">Priority / Role</th>
                    <th className="px-4 py-2.5">Provider</th>
                    <th className="px-4 py-2.5">Transport</th>
                    <th className="px-4 py-2.5">Coverage &amp; Markets</th>
                    <th className="px-4 py-2.5">Failover / Quota</th>
                    <th className="px-4 py-2.5">Required Env Vars</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2D3F61]">
                  {providerMatrix.map((row) => (
                    <tr key={row.code} className="hover:bg-[#273856]/30">
                      <td className="px-4 py-3 font-mono">
                        <span className="font-bold text-[#00E676]">#{row.priority}</span>{' '}
                        <span className="rounded bg-[#101C35] px-1.5 py-0.5 text-[10px] text-[#FFB020]">
                          {row.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-white">{row.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {row.code} · {row.configured ? 'CONNECTED' : 'KEY MISSING'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-200">
                        {row.capabilities.transport}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          {row.capabilities.supportsLiveOdds && (
                            <span className="rounded bg-[#00E676]/15 px-1.5 py-0.5 text-[#00E676]">Live</span>
                          )}
                          {row.capabilities.supportsWebSocket && (
                            <span className="rounded bg-[#00E676]/15 px-1.5 py-0.5 text-[#00E676]">WS/Push</span>
                          )}
                          {row.capabilities.supportsPlayerProps && (
                            <span className="rounded bg-[#101C35] px-1.5 py-0.5 text-slate-200">Props</span>
                          )}
                          {row.capabilities.supportsAlternativeLines && (
                            <span className="rounded bg-[#101C35] px-1.5 py-0.5 text-slate-200">Alt Lines</span>
                          )}
                          {row.capabilities.supportsCornersCards && (
                            <span className="rounded bg-[#101C35] px-1.5 py-0.5 text-slate-200">Corners/Cards</span>
                          )}
                          {row.capabilities.realMoneyAuthorized && (
                            <span className="rounded bg-[#FFB020]/20 px-1.5 py-0.5 text-[#FFB020]">Real-Money</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px]">
                        <div className={row.telemetry.failoverActive ? 'text-[#FFB020] font-bold' : 'text-slate-300'}>
                          {row.telemetry.failoverActive ? 'FAILOVER ACTIVE' : 'NOMINAL'} · {row.telemetry.eventsLastFetched} evt
                        </div>
                        {row.telemetry.rateLimitRemaining !== null && (
                          <div className="text-slate-400">
                            Quota left: {row.telemetry.rateLimitRemaining}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-300">
                        {row.capabilities.requiredEnvVars.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="icz-card overflow-x-auto">
            <div className="border-b border-[#2D3F61] bg-[#101C35] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Recent Provider API Requests &amp; Failure Monitor
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#101C35] text-slate-400 border-b border-[#2D3F61]">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Provider</th>
                  <th className="px-4 py-2.5">Operation</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Synced</th>
                  <th className="px-4 py-2.5">Latency</th>
                  <th className="px-4 py-2.5">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2D3F61]">
                {(providers?.recentLogs || []).map((log) => (
                  <tr key={log.id} className="hover:bg-[#273856]/40">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-300">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-white">{log.providerCode}</td>
                    <td className="px-4 py-2.5 text-slate-200">{log.operation}</td>
                    <td
                      className={`px-4 py-2.5 font-extrabold ${
                        log.status === 'OK'
                          ? 'text-[#00E676]'
                          : log.status === 'UNCONFIGURED'
                            ? 'text-[#FFB020]'
                            : 'text-red-400'
                      }`}
                    >
                      {log.status} {log.httpStatus ? `(${log.httpStatus})` : ''}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-200">
                      {log.eventsSynced} ev / {log.oddsSynced} odds
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-300">
                      {log.latencyMs != null ? `${log.latencyMs}ms` : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300 max-w-xs truncate">
                      {log.errorMessage || 'OK'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'countries' && (
        <div className="icz-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#101C35] text-slate-300 border-b border-[#2D3F61]">
              <tr>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">Min Age</th>
                <th className="px-4 py-3">Jurisdiction Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2D3F61]">
              {countries.map((c) => (
                <tr key={c.isoCode} className="hover:bg-[#273856]/40">
                  <td className="px-4 py-3 font-bold text-white">
                    {c.name} <span className="font-mono text-slate-400">({c.isoCode})</span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{c.region}</td>
                  <td className="px-4 py-3 font-mono text-[#00E676]">{c.defaultCurrency}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-200">{c.minAge}+</td>
                  <td className="px-4 py-3">
                    <select
                      value={c.bettingStatus}
                      onChange={(e) => void updateCountryStatus(c.isoCode, e.target.value)}
                      className="rounded-lg border border-[#2D3F61] bg-[#101C35] px-2.5 py-1 text-xs font-bold text-white"
                    >
                      <option value="DEMO_ONLY">DEMO_ONLY</option>
                      <option value="PENDING_LICENSE">PENDING_LICENSE</option>
                      <option value="LICENSED">LICENSED</option>
                      <option value="RESTRICTED">RESTRICTED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'currencies' && (
        <div className="icz-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#101C35] text-slate-300 border-b border-[#2D3F61]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">USD Rate (per $1)</th>
                <th className="px-4 py-3">Min Stake</th>
                <th className="px-4 py-3">Max Payout</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2D3F61]">
              {currencies.map((cur) => (
                <tr key={cur.code} className="hover:bg-[#273856]/40">
                  <td className="px-4 py-3 font-mono font-bold text-[#00E676]">
                    {cur.code} ({cur.symbol})
                  </td>
                  <td className="px-4 py-3 text-white font-semibold">{cur.name}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-200">
                    {(cur.rateToUsdScaled6 / 1_000_000).toFixed(4)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-200">
                    {formatMoney(cur.minStakeMinor, cur.code)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-200">
                    {formatMoney(cur.maxPayoutMinor, cur.code)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => void toggleCurrency(cur.code, cur.isActive)}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        cur.isActive ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-[#101C35] text-slate-400'
                      }`}
                    >
                      {cur.isActive ? 'ACTIVE' : 'DISABLED'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
