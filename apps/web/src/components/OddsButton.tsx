'use client';

import React, { useEffect, useState } from 'react';
import { Lock, TrendingDown, TrendingUp } from 'lucide-react';
import { useBetSlip } from '@/contexts/BetSlipContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useSocket } from '@/contexts/SocketContext';

interface OddsButtonProps {
  eventId: string;
  eventName: string;
  marketId: string;
  marketName: string;
  marketStatus: string;
  selectionId: string;
  label: string;
  selectionName: string;
  oddsScaled: number;
  previousOddsScaled?: number | null;
  selectionStatus: string;
  allowSameEvent?: boolean;
}

export function OddsButton(props: OddsButtonProps) {
  const { toggleSelection, hasSelection } = useBetSlip();
  const { formatOddsDisplay } = useLocale();
  const { latestOdds, marketStatuses } = useSocket();
  const [pulse, setPulse] = useState<'up' | 'down' | null>(null);

  const liveOdd = latestOdds[props.selectionId];
  const currentOdds = liveOdd ? liveOdd.newOddsScaled : props.oddsScaled;
  const movement: 'up' | 'down' | null =
    pulse ||
    (props.previousOddsScaled && props.previousOddsScaled !== currentOdds
      ? currentOdds > props.previousOddsScaled
        ? 'up'
        : 'down'
      : null);
  const currentMarketStatus = marketStatuses[props.marketId] || props.marketStatus;
  const suspended = currentMarketStatus !== 'OPEN' || props.selectionStatus !== 'ACTIVE';
  const selected = hasSelection(props.selectionId);

  useEffect(() => {
    if (!liveOdd) return;
    setPulse(liveOdd.newOddsScaled > liveOdd.previousOddsScaled ? 'up' : 'down');
    const t = setTimeout(() => setPulse(null), 1500);
    return () => clearTimeout(t);
  }, [liveOdd]);

  const handleClick = () => {
    if (suspended) return;
    toggleSelection(
      {
        eventId: props.eventId,
        marketId: props.marketId,
        selectionId: props.selectionId,
        eventName: props.eventName,
        marketName: props.marketName,
        selectionName: props.selectionName,
        oddsScaled: currentOdds,
      },
      { allowSameEvent: props.allowSameEvent },
    );
  };

  return (
    <button
      type="button"
      disabled={suspended}
      onClick={handleClick}
      className={`group relative flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-xs transition-all duration-150 min-w-[68px] ${
        suspended
          ? 'cursor-not-allowed border-[#2D3F61]/50 bg-[#0B1427]/60 text-slate-500'
          : selected
            ? 'border-[#00E676] bg-[#00E676] text-[#101C35] font-extrabold shadow-brand-glow'
            : 'border-[#2D3F61] bg-[#101C35] text-white hover:border-[#00E676]/70 hover:bg-[#273856]'
      } ${pulse === 'up' && !selected ? 'animate-odds-up border-[#00E676]' : ''} ${
        pulse === 'down' && !selected ? 'animate-odds-down border-[#FF4D6D]' : ''
      }`}
    >
      <span
        className={`text-[10px] font-semibold truncate max-w-full ${
          selected ? 'text-[#101C35]/80' : 'text-slate-300'
        }`}
      >
        {props.label}
      </span>
      {suspended ? (
        <Lock className="h-3.5 w-3.5 mt-1 text-slate-500" />
      ) : (
        <span className="mt-0.5 flex items-center gap-0.5 text-sm font-extrabold tabular-nums">
          {formatOddsDisplay(currentOdds)}
          {movement === 'up' && (
            <TrendingUp className={`h-3 w-3 ${selected ? 'text-[#101C35]' : 'text-[#00E676]'}`} />
          )}
          {movement === 'down' && (
            <TrendingDown className={`h-3 w-3 ${selected ? 'text-[#101C35]' : 'text-[#FF4D6D]'}`} />
          )}
        </span>
      )}
    </button>
  );
}
