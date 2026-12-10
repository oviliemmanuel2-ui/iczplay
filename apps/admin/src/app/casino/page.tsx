'use client';

import React, { useEffect, useState } from 'react';
import { Gamepad2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface CasinoOverviewResponse {
  providers: Array<{
    id: string;
    code: string;
    name: string;
    adapterType: string;
    isLicensed: boolean;
    isActive: boolean;
    status: string;
    apiBaseUrl: string | null;
  }>;
  gamesCount: number;
  sessionsCount: number;
  transactionsCount: number;
}

export default function AdminCasinoPage() {
  const [data, setData] = useState<CasinoOverviewResponse | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminFetch<CasinoOverviewResponse>('/admin/casino/overview');
      setData(res);
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Unable to load casino overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleActive = async (id: string, currentActive: boolean) => {
    try {
      await adminFetch(`/admin/casino/providers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: !currentActive,
          status: !currentActive ? 'CONNECTED' : 'PROVIDER_PENDING',
        }),
      });
      setMsg(`Updated provider ${id}`);
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed to update provider');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Gamepad2 className="h-6 w-6 text-[#00E676]" />
        <div>
          <h1 className="text-2xl font-black text-white">Casino &amp; Licensed Providers</h1>
          <p className="text-xs text-slate-300">
            Manage third-party casino aggregators, provably-fair Originals status, sessions, and seamless callbacks.
          </p>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      <div className="rounded-2xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-4 text-xs text-amber-100 flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-[#FFB020] shrink-0 mt-0.5" />
        <div>
          Real-money and simulated casino spins remain disabled until a certified RNG audit and licensed aggregator credentials (`CASINO_AGGREGATOR_API_URL`, `CASINO_AGGREGATOR_API_KEY`) are activated.
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl bg-[#1E2B43] animate-pulse border border-[#2D3F61]" />
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="icz-card p-4">
              <div className="text-slate-400">Registered Titles</div>
              <div className="text-2xl font-black text-[#00E676] mt-1">{data.gamesCount}</div>
            </div>
            <div className="icz-card p-4">
              <div className="text-slate-400">Player Sessions</div>
              <div className="text-2xl font-black text-white mt-1">{data.sessionsCount}</div>
            </div>
            <div className="icz-card p-4">
              <div className="text-slate-400">Seamless Ledger Callbacks</div>
              <div className="text-2xl font-black text-[#FFB020] mt-1">{data.transactionsCount}</div>
            </div>
          </div>

          <div className="icz-card p-5 space-y-3">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#00E676]" /> Registered Casino Providers
            </h2>
            <div className="space-y-2.5">
              {data.providers.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{p.name}</div>
                    <div className="text-slate-400 font-mono mt-0.5">
                      {p.code} · {p.adapterType} · Licensed: {String(p.isLicensed)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-[#2D3F61] bg-[#1E2B43] px-2.5 py-1 text-[11px] font-bold text-[#FFB020]">
                      {p.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleActive(p.id, p.isActive)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition ${
                        p.isActive
                          ? 'bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/40'
                          : 'bg-slate-800 text-slate-300 border border-[#2D3F61]'
                      }`}
                    >
                      {p.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
