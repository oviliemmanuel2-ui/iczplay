'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Radio, Clock, Lock, Layers, Search } from 'lucide-react';
import { MARKET_CATEGORIES, getMarketCategory } from '@iczplay/shared';
import { fetchEventDetail, SportEvent } from '@/services/sports';
import { useSocket } from '@/contexts/SocketContext';
import { useLocale } from '@/contexts/LocaleContext';
import { OddsButton } from '@/components/OddsButton';
import { BetSlip } from '@/components/BetSlip';

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id;
  const { socket, latestScores, marketStatuses } = useSocket();
  const { formatMatchTime } = useLocale();
  const [event, setEvent] = useState<SportEvent | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [marketQuery, setMarketQuery] = useState<string>('');
  const [betBuilderActive, setBetBuilderActive] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    void fetchEventDetail(eventId)
      .then(setEvent)
      .catch((e) => setError(e instanceof Error ? e.message : 'Match not found'))
      .finally(() => setLoading(false));
  }, [eventId]);

  useEffect(() => {
    if (socket && eventId) {
      socket.emit('subscribe:event', eventId);
    }
  }, [socket, eventId]);

  const liveScore = event ? latestScores[event.id] : undefined;
  const status = liveScore?.status || event?.status;

  useEffect(() => {
    if (!eventId || status !== 'LIVE') return;
    const poll = setInterval(() => {
      void fetchEventDetail(eventId)
        .then(setEvent)
        .catch(() => {});
    }, 20000);
    return () => clearInterval(poll);
  }, [eventId, status]);

  const categorizedMarkets = useMemo(() => {
    if (!event) return [];
    return event.markets.map((m) => ({
      ...m,
      resolvedCategory: m.category || getMarketCategory(m.type),
    }));
  }, [event]);

  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of categorizedMarkets) {
      counts.set(m.resolvedCategory, (counts.get(m.resolvedCategory) || 0) + 1);
    }
    return MARKET_CATEGORIES.filter((cat) => (counts.get(cat.code) || 0) > 0).map((cat) => ({
      ...cat,
      count: counts.get(cat.code) || 0,
    }));
  }, [categorizedMarkets]);

  const visibleMarkets = useMemo(() => {
    const q = marketQuery.trim().toLowerCase();
    return categorizedMarkets.filter((m) => {
      if (selectedCategory !== 'ALL' && m.resolvedCategory !== selectedCategory) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.selections.some((s) => s.name.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [categorizedMarkets, selectedCategory, marketQuery]);

  const homeScore = liveScore ? liveScore.homeScore : event?.homeScore ?? 0;
  const awayScore = liveScore ? liveScore.awayScore : event?.awayScore ?? 0;
  const matchMinute = liveScore ? liveScore.matchMinute : event?.matchMinute;
  const period = liveScore ? liveScore.period : event?.period;

  let stats: Record<string, number> | null = null;
  if (event?.statsJson) {
    try {
      stats = JSON.parse(event.statsJson) as Record<string, number>;
    } catch {
      stats = null;
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-9 space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#00E676] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Sportsbook
        </Link>

        {loading ? (
          <div className="h-48 rounded-2xl bg-[#1E2B43] animate-pulse border border-[#2D3F61]" />
        ) : error || !event ? (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-sm text-red-200">
            {error || 'Event not found'}
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#2D3F61] bg-gradient-to-br from-[#101C35] via-[#1E2B43] to-[#101C35] p-6 shadow-brand-card">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-4">
                <span className="font-semibold text-white">
                  {event.sport.icon} {event.competition.name} · {event.competition.country}
                </span>
                {status === 'LIVE' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 px-3 py-1 font-bold text-[#FF6B86]">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    LIVE {matchMinute ? `${matchMinute}'` : ''} {period || ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101C35] border border-[#2D3F61] px-3 py-1 text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-[#00E676]" />
                    {formatMatchTime(event.startTime)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 items-center text-center gap-4 py-2">
                <div className="flex flex-col items-center">
                  {event.homeTeam.logoUrl ? (
                    <img
                      src={event.homeTeam.logoUrl}
                      alt={event.homeTeam.name}
                      className="h-10 w-10 object-contain rounded-lg bg-[#101C35]/70 p-1 border border-[#2D3F61]"
                    />
                  ) : (
                    <div className="inline-block rounded-md bg-[#101C35] border border-[#2D3F61] px-2.5 py-0.5 text-xs font-extrabold text-slate-300">
                      {event.homeTeam.shortName}
                    </div>
                  )}
                  <div className="text-lg sm:text-2xl font-black text-white mt-2">
                    {event.homeTeam.name}
                  </div>
                </div>
                <div className="text-3xl sm:text-4xl font-black tabular-nums text-[#00E676]">
                  {status === 'LIVE' || status === 'FINISHED' ? `${homeScore} : ${awayScore}` : 'VS'}
                </div>
                <div className="flex flex-col items-center">
                  {event.awayTeam.logoUrl ? (
                    <img
                      src={event.awayTeam.logoUrl}
                      alt={event.awayTeam.name}
                      className="h-10 w-10 object-contain rounded-lg bg-[#101C35]/70 p-1 border border-[#2D3F61]"
                    />
                  ) : (
                    <div className="inline-block rounded-md bg-[#101C35] border border-[#2D3F61] px-2.5 py-0.5 text-xs font-extrabold text-slate-300">
                      {event.awayTeam.shortName}
                    </div>
                  )}
                  <div className="text-lg sm:text-2xl font-black text-white mt-2">
                    {event.awayTeam.name}
                  </div>
                </div>
              </div>

              {stats &&
                (stats.possessionHome !== undefined ||
                  stats.shotsOnTargetHome !== undefined ||
                  stats.cornersHome !== undefined) && (
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#2D3F61] pt-4 text-center text-xs">
                    {stats.possessionHome !== undefined && (
                      <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
                        <div className="text-slate-300">Possession</div>
                        <div className="font-extrabold text-[#00E676] mt-1 tabular-nums">
                          {stats.possessionHome}% - {stats.possessionAway}%
                        </div>
                      </div>
                    )}
                    {stats.shotsOnTargetHome !== undefined && (
                      <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
                        <div className="text-slate-300">Shots on Target</div>
                        <div className="font-extrabold text-white mt-1 tabular-nums">
                          {stats.shotsOnTargetHome} - {stats.shotsOnTargetAway}
                        </div>
                      </div>
                    )}
                    {stats.cornersHome !== undefined && (
                      <div className="rounded-xl bg-[#101C35] border border-[#2D3F61] p-3">
                        <div className="text-slate-300">Corners</div>
                        <div className="font-extrabold text-[#FFB020] mt-1 tabular-nums">
                          {stats.cornersHome} - {stats.cornersAway}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>

            {event.markets.length > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                        selectedCategory === 'ALL'
                          ? 'border-[#00E676] bg-[#00E676] text-[#101C35]'
                          : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:text-white'
                      }`}
                    >
                      All Markets ({categorizedMarkets.length})
                    </button>
                    {availableCategories.map((cat) => (
                      <button
                        key={cat.code}
                        type="button"
                        onClick={() => setSelectedCategory(cat.code)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                          selectedCategory === cat.code
                            ? 'border-[#00E676] bg-[#00E676] text-[#101C35]'
                            : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:text-white'
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={marketQuery}
                        onChange={(e) => setMarketQuery(e.target.value)}
                        placeholder="Filter markets..."
                        className="w-36 sm:w-44 rounded-xl border border-[#2D3F61] bg-[#1E2B43] pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-400 focus:border-[#00E676] focus:outline-none"
                      />
                    </div>
                    {event.markets.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => setBetBuilderActive((v) => !v)}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          betBuilderActive
                            ? 'border-[#FFB020] bg-[#FFB020] text-[#101C35]'
                            : 'border-[#FFB020]/50 bg-[#1E2B43] text-[#FFB020] hover:bg-[#273856]'
                        }`}
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {betBuilderActive ? 'Same Game Multi: ON' : 'Same Game Multi'}
                      </button>
                    )}
                  </div>
                </div>

                {betBuilderActive && (
                  <div className="rounded-xl border border-[#FFB020]/40 bg-[#FFB020]/10 px-3.5 py-2 text-xs text-amber-100">
                    <strong className="text-[#FFB020]">Bet Builder Mode Active:</strong> Combine picks from
                    distinct markets on this match into one single-game ticket.
                  </div>
                )}

                {visibleMarkets.map((market) => {
                  const mStatus = marketStatuses[market.id] || market.status;
                  return (
                    <div key={market.id} className="icz-card p-4 sm:p-5">
                      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-[#2D3F61]/80">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-extrabold text-white">{market.name}</h3>
                          <span className="rounded-md bg-[#101C35] border border-[#2D3F61] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                            {market.resolvedCategory}
                          </span>
                        </div>
                        {mStatus !== 'OPEN' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#101C35] border border-[#FFB020]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#FFB020]">
                            <Lock className="h-3 w-3" /> {mStatus}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {market.selections.map((sel) => (
                          <OddsButton
                            key={sel.id}
                            eventId={event.id}
                            eventName={`${event.homeTeam.name} vs ${event.awayTeam.name}`}
                            marketId={market.id}
                            marketName={market.name}
                            marketStatus={mStatus}
                            selectionId={sel.id}
                            label={sel.name}
                            selectionName={sel.name}
                            oddsScaled={sel.oddsScaled}
                            previousOddsScaled={sel.previousOddsScaled}
                            selectionStatus={sel.status}
                            allowSameEvent={betBuilderActive}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="icz-card p-6 text-center text-xs text-slate-300">
                No betting markets are currently published by the odds provider for this event.
              </div>
            )}
          </>
        )}
      </div>

      <div className="lg:col-span-3">
        <BetSlip />
      </div>
    </div>
  );
}
