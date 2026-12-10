'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Sparkles, Search, Lock, CheckCircle2, AlertTriangle, Dices } from 'lucide-react';
import {
  CasinoCatalogResponse,
  fetchCasinoCatalog,
  ProvablyFairVerifyResponse,
  verifyProvablyFair,
} from '@/services/casino';

export default function CasinoPage() {
  const [catalog, setCatalog] = useState<CasinoCatalogResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [serverSeed, setServerSeed] = useState('iczplay-demo-server-seed-2026');
  const [clientSeed, setClientSeed] = useState('player-client-seed');
  const [nonce, setNonce] = useState('1');
  const [pfResult, setPfResult] = useState<ProvablyFairVerifyResponse | null>(null);
  const [pfError, setPfError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCasinoCatalog({
        category: selectedCategory === 'ALL' ? undefined : selectedCategory,
        search: search.trim() || undefined,
      });
      setCatalog(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load casino catalog');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCatalog();
    }, 150);
    return () => clearTimeout(t);
  }, [loadCatalog]);

  const handleVerifySeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setPfError(null);
    setVerifying(true);
    try {
      const res = await verifyProvablyFair({
        serverSeed,
        clientSeed,
        nonce: Math.max(0, Number.parseInt(nonce, 10) || 0),
      });
      setPfResult(res);
    } catch (err) {
      setPfError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#2D3F61] bg-gradient-to-br from-[#101C35] via-[#1E2B43] to-[#101C35] p-6 shadow-brand-card">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-3 py-1 text-[11px] font-bold text-[#FFB020] mb-3">
          <Sparkles className="h-3.5 w-3.5" /> ICZPLAY INTERNATIONAL CASINO &amp; PROVABLY FAIR ORIGINALS
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">
          Licensed Casino &amp; <span className="text-[#00E676]">Verifiable Originals</span>
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-200 max-w-3xl leading-relaxed">
          Seamless single-ledger wallet integration for licensed slots, live casino tables, crash games, game shows, and HMAC-SHA256 provably-fair originals.
        </p>
      </div>

      {catalog && !catalog.providersConfigured && (
        <div className="rounded-2xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-4 text-xs text-amber-100 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#FFB020] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#FFB020]">Licensed Casino Aggregator &amp; RNG Integration Status</div>
            <p className="mt-0.5 text-slate-200 leading-relaxed">{catalog.complianceNote}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              selectedCategory === 'ALL'
                ? 'bg-[#00E676] text-[#101C35]'
                : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:text-white'
            }`}
          >
            All Categories
          </button>
          {(catalog?.categories || []).map((cat) => (
            <button
              key={cat.code}
              type="button"
              onClick={() => setSelectedCategory(cat.code)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                selectedCategory === cat.code
                  ? 'bg-[#00E676] text-[#101C35]'
                  : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search casino games..."
            className="w-full sm:w-56 rounded-xl border border-[#2D3F61] bg-[#1E2B43] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:border-[#00E676] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl border border-[#2D3F61] bg-[#1E2B43] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-xs text-red-200">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(catalog?.games || []).map((game) => (
            <div key={game.id} className="icz-card p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#101C35] border border-[#2D3F61] px-2 py-0.5 text-[10px] font-bold text-[#00E676]">
                    {game.category}
                  </span>
                  {game.rtpBps && (
                    <span className="text-[11px] font-bold text-[#FFB020] tabular-nums">
                      {(game.rtpBps / 100).toFixed(2)}% RTP
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Dices className="h-5 w-5 text-[#00E676] shrink-0" />
                  <h2 className="text-base font-extrabold text-white">{game.name}</h2>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{game.description}</p>
              </div>

              <div className="pt-2 border-t border-[#2D3F61] flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 truncate">{game.providerName}</span>
                {game.launchable ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#00E676] px-3 py-1.5 text-[11px] font-extrabold text-[#101C35]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#FFB020]/40 bg-[#101C35] px-2.5 py-1 text-[10px] font-bold text-[#FFB020] shrink-0">
                    <Lock className="h-3 w-3" /> {game.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provably Fair Verifier */}
      <div className="icz-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#00E676]" />
          <div>
            <h2 className="text-base font-extrabold text-white">HMAC-SHA256 Provably Fair Seed Verifier</h2>
            <p className="text-xs text-slate-300">
              Independently verify any round seed hash and deterministic output computed via backend HMAC-SHA256.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerifySeed} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
          <div>
            <label className="block font-semibold text-slate-200 mb-1">Server Seed</label>
            <input
              required
              value={serverSeed}
              onChange={(e) => setServerSeed(e.target.value)}
              className="icz-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-200 mb-1">Client Seed</label>
            <input
              required
              value={clientSeed}
              onChange={(e) => setClientSeed(e.target.value)}
              className="icz-input"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-200 mb-1">Nonce</label>
            <input
              type="number"
              min={0}
              required
              value={nonce}
              onChange={(e) => setNonce(e.target.value)}
              className="icz-input"
            />
          </div>
          <button type="submit" disabled={verifying} className="icz-btn-primary py-2.5 text-xs">
            {verifying ? 'Verifying...' : 'Verify Seed Hash'}
          </button>
        </form>

        {pfError && (
          <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
            {pfError}
          </div>
        )}

        {pfResult && (
          <div className="rounded-xl border border-[#00E676]/40 bg-[#101C35] p-4 text-xs space-y-1.5 font-mono">
            <div>
              <span className="text-slate-400">Algorithm:</span>{' '}
              <span className="text-[#00E676] font-bold">{pfResult.algorithm}</span> · Roll:{' '}
              <span className="text-[#FFB020] font-black">{pfResult.rollOutOf100.toFixed(2)}</span>
            </div>
            <div className="truncate">
              <span className="text-slate-400">Server Seed SHA-256:</span> {pfResult.serverSeedHash}
            </div>
            <div className="truncate">
              <span className="text-slate-400">HMAC-SHA256 Digest:</span> {pfResult.hmacHex}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
