'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Flame, Radio, Calendar, Trophy, Sparkles, Crown } from 'lucide-react';
import {
  CompetitionCategory,
  fetchCompetitions,
  fetchEvents,
  fetchSports,
  SportCategory,
  SportEvent,
} from '@/services/sports';
import { MatchCard } from './MatchCard';
import { BetSlip } from './BetSlip';

interface SportsbookViewProps {
  title: string;
  subtitle: string;
  initialSport?: string;
  initialTimeframe?: string;
  showHeroBanner?: boolean;
}

const TIMEFRAME_TABS = [
  { id: 'all', label: 'All Fixtures', icon: Trophy },
  { id: 'live', label: 'Live Now', icon: Radio },
  { id: 'today', label: 'Today', icon: Flame },
  { id: 'tomorrow', label: 'Tomorrow', icon: Calendar },
  { id: 'upcoming', label: 'Upcoming', icon: Sparkles },
];

export function SportsbookView({
  title,
  subtitle,
  initialSport = '',
  initialTimeframe = 'all',
  showHeroBanner = false,
}: SportsbookViewProps) {
  const [sports, setSports] = useState<SportCategory[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionCategory[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [selectedSport, setSelectedSport] = useState(initialSport);
  const [selectedComp, setSelectedComp] = useState('');
  const [timeframe, setTimeframe] = useState(initialTimeframe);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchSports().then(setSports).catch(() => {});
  }, []);

  useEffect(() => {
    void fetchCompetitions(selectedSport || undefined)
      .then(setCompetitions)
      .catch(() => {});
  }, [selectedSport]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      void fetchEvents({
        sport: selectedSport || undefined,
        competition: selectedComp || undefined,
        timeframe: timeframe === 'all' ? undefined : timeframe,
        search: search.trim() || undefined,
      })
        .then(setEvents)
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load sportsbook events'))
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedSport, selectedComp, timeframe, search]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Sports & Featured Competitions */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
        <div className="icz-card p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3 px-1">
            Sports Categories
          </h3>
          <div className="space-y-1">
            <button
              onClick={() => {
                setSelectedSport('');
                setSelectedComp('');
              }}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                selectedSport === ''
                  ? 'bg-[#00E676]/15 text-[#00E676] border-l-2 border-[#00E676]'
                  : 'text-slate-200 hover:bg-[#273856] hover:text-white'
              }`}
            >
              <span>All Sports</span>
              <span className="rounded-md bg-[#101C35] px-2 py-0.5 text-[10px] font-bold text-slate-300">
                {sports.reduce((acc, s) => acc + s._count.events, 0)}
              </span>
            </button>
            {sports.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedSport(s.slug);
                  setSelectedComp('');
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  selectedSport === s.slug
                    ? 'bg-[#00E676]/15 text-[#00E676] border-l-2 border-[#00E676]'
                    : 'text-slate-200 hover:bg-[#273856] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{s.icon}</span>
                  <span>{s.name}</span>
                </span>
                <span className="rounded-md bg-[#101C35] px-2 py-0.5 text-[10px] font-bold text-slate-300">
                  {s._count.events}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="icz-card p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3 px-1">
            Competitions
          </h3>
          <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
            {competitions.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedComp(selectedComp === c.slug ? '' : c.slug)}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                  selectedComp === c.slug
                    ? 'bg-[#00E676]/15 text-[#00E676] font-bold'
                    : 'text-slate-200 hover:bg-[#273856] hover:text-white'
                }`}
              >
                <span className="truncate">{c.name}</span>
                <span className="text-[10px] font-bold text-slate-400 shrink-0 ml-2">
                  {c._count.events}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Center Column: Hero, Filters & Fixtures */}
      <section className="lg:col-span-6 space-y-4">
        {showHeroBanner && (
          <div className="relative overflow-hidden rounded-2xl border border-[#2D3F61] bg-gradient-to-br from-[#101C35] via-[#1E2B43] to-[#101C35] p-6 sm:p-7 shadow-brand-card">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#00E676]/10 blur-2xl" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-3 py-1 text-[11px] font-bold text-[#FFB020] mb-3.5">
              <Crown className="h-3.5 w-3.5" />
              ICZPLAY VIP SPORTSBOOK · DEMO MODE
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Built for the Game.{' '}
              <span className="text-[#00E676]">Designed for the Future.</span>
            </h1>
            <p className="mt-2.5 text-sm text-slate-200 max-w-2xl leading-relaxed">
              Experience live Nigerian &amp; international fixtures, real-time odds feeds, accumulator slips, and instant virtual demo settlement powered by ICZPLAY&apos;s proprietary double-entry ledger.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/promotions" className="icz-btn-primary text-xs px-4 py-2.5">
                Claim ₦5,000 Demo Bonus
              </Link>
              <Link href="/live" className="icz-btn-secondary text-xs px-4 py-2.5">
                Watch Live Betting →
              </Link>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">{title}</h2>
            <p className="text-xs text-slate-300">{subtitle}</p>
          </div>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team or league..."
              className="w-full sm:w-56 rounded-xl border border-[#2D3F61] bg-[#1E2B43] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:border-[#00E676] focus:outline-none"
            />
          </div>
        </div>

        {/* Mobile Sports Scroll */}
        <div className="flex lg:hidden gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedSport('')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
              selectedSport === ''
                ? 'border-[#00E676] bg-[#00E676] text-[#101C35] font-bold'
                : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200'
            }`}
          >
            All
          </button>
          {sports.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSport(s.slug)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                selectedSport === s.slug
                  ? 'border-[#00E676] bg-[#00E676] text-[#101C35] font-bold'
                  : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200'
              }`}
            >
              {s.icon} {s.name}
            </button>
          ))}
        </div>

        {/* Timeframe Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-[#2D3F61] pb-2.5">
          {TIMEFRAME_TABS.map((t) => {
            const Icon = t.icon;
            const active = timeframe === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTimeframe(t.id)}
                className={`flex items-center gap-1.5 shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
                    : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:bg-[#273856] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Event List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl border border-[#2D3F61] bg-[#1E2B43]/70 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-center text-sm text-red-200">
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className="icz-card p-8 text-center text-sm text-slate-300">
            No fixtures match your current filter. Try clearing search or selecting &ldquo;All Fixtures&rdquo;.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((evt) => (
              <MatchCard key={evt.id} event={evt} />
            ))}
          </div>
        )}
      </section>

      {/* Right Column: Sticky Bet Slip */}
      <div className="lg:col-span-3">
        <BetSlip />
      </div>
    </div>
  );
}
