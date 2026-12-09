'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Clock, Radio } from 'lucide-react';
import { SportEvent } from '@/services/sports';
import { useLocale } from '@/contexts/LocaleContext';
import { useSocket } from '@/contexts/SocketContext';
import { OddsButton } from './OddsButton';

export function MatchCard({ event }: { event: SportEvent }) {
  const { latestScores } = useSocket();
  const { formatMatchTime } = useLocale();
  const liveScore = latestScores[event.id];

  const status = liveScore?.status || event.status;
  const homeScore = liveScore ? liveScore.homeScore : event.homeScore;
  const awayScore = liveScore ? liveScore.awayScore : event.awayScore;
  const matchMinute = liveScore ? liveScore.matchMinute : event.matchMinute;
  const period = liveScore ? liveScore.period : event.period;

  const isLive = status === 'LIVE';
  const isFinished = status === 'FINISHED';
  const isDisrupted = status === 'POSTPONED' || status === 'CANCELLED' || status === 'ABANDONED';
  const mainMarket =
    event.markets.find((m) => m.type === '1X2' || m.type === 'MONEYLINE') || event.markets[0];
  const eventName = `${event.homeTeam.name} vs ${event.awayTeam.name}`;
  const kickoff = formatMatchTime(event.startTime);

  return (
    <div className="rounded-2xl border border-[#2D3F61] bg-[#1E2B43] p-4 sm:p-5 shadow-brand-card hover:border-[#00E676]/45 hover:-translate-y-0.5 transition-all duration-150">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-[#2D3F61]/80">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-white">
            {event.sport.icon} {event.competition.name}
          </span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300">{event.competition.country}</span>
          {event.providerCode && (
            <span className="rounded bg-[#101C35] border border-[#2D3F61] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
              {event.providerCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B86]">
              <Radio className="h-3 w-3 animate-pulse" />
              LIVE {matchMinute ? `${matchMinute}'` : ''} {period ? `(${period})` : ''}
            </span>
          ) : isFinished ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#00E676]/15 border border-[#00E676]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#00E676]">
              FT · {kickoff}
            </span>
          ) : isDisrupted ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#FFB020]">
              {status}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#101C35] border border-[#2D3F61] px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              <Clock className="h-3 w-3 text-[#00E676]" />
              {kickoff}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Link href={`/matches/${event.id}`} className="flex-1 group min-w-0">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center rounded-md bg-[#101C35] border border-[#2D3F61] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-300 w-10 shrink-0">
                  {event.homeTeam.shortName}
                </span>
                <span className="text-sm sm:text-base font-bold text-white group-hover:text-[#00E676] transition truncate">
                  {event.homeTeam.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center rounded-md bg-[#101C35] border border-[#2D3F61] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-300 w-10 shrink-0">
                  {event.awayTeam.shortName}
                </span>
                <span className="text-sm sm:text-base font-bold text-white group-hover:text-[#00E676] transition truncate">
                  {event.awayTeam.name}
                </span>
              </div>
            </div>

            {isLive || isFinished ? (
              <div className="flex flex-col items-center justify-center rounded-xl bg-[#101C35] border border-[#2D3F61] px-3 py-1.5 space-y-1 font-black text-base tabular-nums text-[#00E676]">
                <span>{homeScore}</span>
                <span>{awayScore}</span>
              </div>
            ) : null}
          </div>
          <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#00E676] group-hover:underline">
            <span>
              {(event._count?.markets ?? event.markets.length) > 0
                ? `+${event._count?.markets ?? event.markets.length} betting markets`
                : 'View match details'}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </Link>

        {mainMarket ? (
          <div
            className={`grid ${
              mainMarket.selections.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
            } gap-2 shrink-0 min-w-[220px]`}
          >
            {mainMarket.selections.map((sel) => (
              <OddsButton
                key={sel.id}
                eventId={event.id}
                eventName={eventName}
                marketId={mainMarket.id}
                marketName={mainMarket.name}
                marketStatus={mainMarket.status}
                selectionId={sel.id}
                label={sel.code === 'HOME' ? '1' : sel.code === 'DRAW' ? 'X' : sel.code === 'AWAY' ? '2' : sel.name}
                selectionName={sel.name}
                oddsScaled={sel.oddsScaled}
                selectionStatus={sel.status}
              />
            ))}
          </div>
        ) : (
          <div className="shrink-0 flex items-center justify-end md:min-w-[160px]">
            <span
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                isFinished
                  ? 'border-[#00E676]/40 bg-[#00E676]/10 text-[#00E676]'
                  : 'border-[#FFB020]/35 bg-[#101C35] text-[#FFB020]'
              }`}
            >
              {isFinished ? 'Final Result' : 'Odds Pending'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
