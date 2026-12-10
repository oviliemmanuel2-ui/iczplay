'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Flame,
  Radio,
  Calendar,
  Trophy,
  Sparkles,
  Crown,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  Globe2,
} from 'lucide-react';
import {
  CompetitionCategory,
  fetchCompetitions,
  fetchEvents,
  fetchSports,
  fetchSportsbookStatus,
  SportCategory,
  SportsbookStatusResponse,
  SportEvent,
} from '@/services/sports';
import { useLocale } from '@/contexts/LocaleContext';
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
  { id: 'starting-soon', label: 'Starting Soon', icon: Flame },
  { id: 'today', label: 'Today', icon: Flame },
  { id: 'tomorrow', label: 'Tomorrow', icon: Calendar },
  { id: 'upcoming', label: 'Upcoming', icon: Sparkles },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
];

const REGION_OPTIONS = [
  { id: '', label: 'All Regions' },
  { id: 'EUROPE', label: 'Europe' },
  { id: 'AFRICA', label: 'Africa' },
  { id: 'NORTH_AMERICA', label: 'North America' },
  { id: 'SOUTH_AMERICA', label: 'South America' },
  { id: 'ASIA', label: 'Asia' },
  { id: 'MIDDLE_EAST', label: 'Middle East' },
  { id: 'OCEANIA', label: 'Oceania' },
];

export function SportsbookView({
  title,
  subtitle,
  initialSport = '',
  initialTimeframe = 'all',
  showHeroBanner = false,
}: SportsbookViewProps) {
  const { timezone } = useLocale();
  const [sports, setSports] = useState<SportCategory[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionCategory[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [statusInfo, setStatusInfo] = useState<SportsbookStatusResponse | null>(null);
  const [selectedSport, setSelectedSport] = useState(initialSport);
  const [selectedComp, setSelectedComp] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [timeframe, setTimeframe] = useState(initialTimeframe);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const calendarDays = useMemo(() => {
    const days: Array<{ iso: string; label: string }> = [];
    const base = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(base.getTime() + i * 86400_000);
      const iso = d.toISOString().slice(0, 10);
      const label =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Tomorrow'
            : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      days.push({ iso, label });
    }
    return days;
  }, []);

  useEffect(() => {
    void fetchSports()
      .then((list) => {
        setSports(list);
        setMetadataError(null);
      })
      .catch((err) => {
        setMetadataError(err instanceof Error ? err.message : 'Failed to load sports categories.');
      });
    void fetchSportsbookStatus().then(setStatusInfo).catch(() => {});
  }, [refreshTick]);

  useEffect(() => {
    void fetchCompetitions(selectedSport || undefined, selectedRegion || undefined)
      .then(setCompetitions)
      .catch(() => setCompetitions([]));
  }, [selectedSport, selectedRegion, refreshTick]);

  const loadEvents = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const tzOffset = new Date().getTimezoneOffset();
        const data = await fetchEvents({
          sport: selectedSport || undefined,
          competition: selectedComp || undefined,
          region: selectedRegion || undefined,
          date: selectedDate || undefined,
          tzOffset,
          timeframe: selectedDate ? undefined : timeframe === 'all' ? undefined : timeframe,
          search: search.trim() || undefined,
        });
        setEvents(data);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load sportsbook events. Please check your connection and retry.',
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [selectedSport, selectedComp, selectedRegion, selectedDate, timeframe, search],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEvents(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [loadEvents, refreshTick]);

  // Auto-refresh live feed every 20s on Live Match Centre, every 45s on All/Today views
  useEffect(() => {
    if (timeframe !== 'live' && timeframe !== 'all' && timeframe !== 'today') return;
    const intervalMs = timeframe === 'live' ? 20000 : 45000;
    const poll = setInterval(() => {
      void loadEvents(true);
    }, intervalMs);
    return () => clearInterval(poll);
  }, [timeframe, loadEvents]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Regions, Sports & Featured Competitions */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
        <div className="icz-card p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-2.5 px-1">
            <Globe2 className="h-3.5 w-3.5 text-[#00E676]" /> Region / Market
          </h3>
          <select
            value={selectedRegion}
            onChange={(e) => {
              setSelectedRegion(e.target.value);
              setSelectedComp('');
            }}
            className="w-full rounded-xl border border-[#2D3F61] bg-[#101C35] px-3 py-2 text-xs font-semibold text-white focus:border-[#00E676] focus:outline-none"
          >
            {REGION_OPTIONS.map((r) => (
              <option key={r.id || 'all'} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="icz-card p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3 px-1">
            Sports Categories
          </h3>
          <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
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
            International Competitions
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

      {/* Center Column: Hero, Filters, Calendar & Fixtures */}
      <section className="lg:col-span-6 space-y-4">
        {showHeroBanner && (
          <div className="relative overflow-hidden rounded-2xl border border-[#2D3F61] bg-gradient-to-br from-[#101C35] via-[#1E2B43] to-[#101C35] p-6 sm:p-7 shadow-brand-card">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#00E676]/10 blur-2xl" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-3 py-1 text-[11px] font-bold text-[#FFB020] mb-3.5">
              <Crown className="h-3.5 w-3.5" />
              ICZPLAY INTERNATIONAL SPORTSBOOK · DEMO MODE
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Built for the Game.{' '}
              <span className="text-[#00E676]">Designed for the World.</span>
            </h1>
            <p className="mt-2.5 text-sm text-slate-200 max-w-2xl leading-relaxed">
              Explore global football, NBA, ATP/WTA tennis, cricket, rugby, UFC, and 16+ sports with live provider odds feeds, multi-currency wallets, and jurisdictional compliance powered by ICZPLAY&apos;s double-entry ledger.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/promotions" className="icz-btn-primary text-xs px-4 py-2.5">
                Explore Demo Bonuses
              </Link>
              <Link href="/live" className="icz-btn-secondary text-xs px-4 py-2.5">
                Open Live Match Centre →
              </Link>
            </div>
          </div>
        )}

        {metadataError && (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-3.5 text-xs text-red-200 flex items-center justify-between gap-3">
            <span>{metadataError}</span>
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="shrink-0 rounded-lg border border-red-400/40 px-2.5 py-1 font-semibold hover:bg-red-500/20 transition"
            >
              Retry
            </button>
          </div>
        )}

        {statusInfo && !statusInfo.providersConfigured ? (
          <div className="rounded-2xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-4 text-xs text-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FFB020] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#FFB020]">External Sports Feed Required</div>
              <p className="mt-0.5 text-slate-200 leading-relaxed">{statusInfo.message}</p>
            </div>
          </div>
        ) : statusInfo && statusInfo.databaseConnected === false ? (
          <div className="rounded-2xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-4 text-xs text-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FFB020] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#FFB020]">
                Live Sports Feed Active (MySQL Setup Pending)
              </div>
              <p className="mt-0.5 text-slate-200 leading-relaxed">
                Real fixtures &amp; scores are streaming live; connect MySQL DATABASE_URL on the
                backend to enable accounts, wallets, and bet placement.
              </p>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">{title}</h2>
            <p className="text-xs text-slate-300">
              {subtitle} · Times shown in <span className="text-[#00E676] font-semibold">{timezone}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team or league..."
                className="w-full sm:w-52 rounded-xl border border-[#2D3F61] bg-[#1E2B43] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:border-[#00E676] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="rounded-xl border border-[#2D3F61] bg-[#1E2B43] p-2 text-slate-200 hover:border-[#00E676]/60 hover:text-[#00E676] transition"
              title="Refresh fixtures"
              aria-label="Refresh fixtures"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Top Sports & Popular Leagues Quick Strip */}
        <div className="space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => {
                setSelectedSport('');
                setSelectedComp('');
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                selectedSport === ''
                  ? 'border-[#00E676] bg-[#00E676] text-[#101C35] font-bold'
                  : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:border-[#00E676]/50'
              }`}
            >
              All Sports
            </button>
            {sports.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedSport(s.slug);
                  setSelectedComp('');
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                  selectedSport === s.slug
                    ? 'border-[#00E676] bg-[#00E676] text-[#101C35] font-bold'
                    : 'border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:border-[#00E676]/50'
                }`}
              >
                {s.icon} {s.name}
                {s._count.events > 0 ? ` (${s._count.events})` : ''}
              </button>
            ))}
          </div>

          {competitions.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-[#FFB020] mr-1">
                Leagues:
              </span>
              {competitions.slice(0, 12).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedComp(selectedComp === c.slug ? '' : c.slug)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedComp === c.slug
                      ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                      : 'border-[#2D3F61] bg-[#101C35] text-slate-300 hover:text-white'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Timeframe Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-[#2D3F61] pb-2.5">
          {TIMEFRAME_TABS.map((t) => {
            const Icon = t.icon;
            const active = !selectedDate && timeframe === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedDate('');
                  setTimeframe(t.id);
                }}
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

        {/* Calendar Fixture Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {calendarDays.map((day) => (
            <button
              key={day.iso}
              type="button"
              onClick={() => setSelectedDate(selectedDate === day.iso ? '' : day.iso)}
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                selectedDate === day.iso
                  ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                  : 'border-[#2D3F61] bg-[#1E2B43] text-slate-300 hover:text-white'
              }`}
            >
              {day.label}
            </button>
          ))}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Filter fixtures by exact calendar date"
            className="shrink-0 rounded-lg border border-[#2D3F61] bg-[#1E2B43] px-2.5 py-1 text-[11px] text-white focus:border-[#00E676] focus:outline-none"
          />
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className="shrink-0 text-[11px] font-semibold text-[#00E676] hover:underline px-1"
            >
              Clear date
            </button>
          )}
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
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-center space-y-3">
            <div className="text-sm font-semibold text-red-200">{error}</div>
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="icz-btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="icz-card p-8 text-center text-sm text-slate-300 space-y-2">
            <p className="font-bold text-white">No external fixtures currently available for this filter</p>
            <p className="text-xs text-slate-400">
              {statusInfo && !statusInfo.providersConfigured
                ? 'Configure an authorized sports data provider key on the backend (THE_ODDS_API_KEY or API_SPORTS_KEY) and trigger a sync in Admin Console -> International & Feeds.'
                : 'Try clearing the search, region, or calendar date filter, or check back as new provider fixtures are published.'}
            </p>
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
