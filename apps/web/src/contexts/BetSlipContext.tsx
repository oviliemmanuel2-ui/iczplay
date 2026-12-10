'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateCombinedOddsScaled,
  calculatePotentialPayoutKobo,
  majorToMinorUnits,
} from '@iczplay/shared';
import { useLocale } from './LocaleContext';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { syncBetSlipToServer } from '@/services/betting';

export interface SlipSelection {
  eventId: string;
  marketId: string;
  selectionId: string;
  eventName: string;
  marketName: string;
  selectionName: string;
  oddsScaled: number;
}

interface BetSlipContextValue {
  items: SlipSelection[];
  stakeNaira: number;
  stakeKobo: number;
  combinedOddsScaled: number;
  potentialPayoutKobo: number;
  isBetBuilder: boolean;
  isMobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  setStakeNaira: (amount: number) => void;
  toggleSelection: (sel: SlipSelection, opts?: { allowSameEvent?: boolean }) => void;
  removeSelection: (selectionId: string) => void;
  updateSelectionOdds: (updates: Record<string, number>) => void;
  clearSlip: () => void;
  hasSelection: (selectionId: string) => boolean;
}

const SLIP_STORAGE_KEY = 'iczplay_betslip_v1';

const BetSlipContext = createContext<BetSlipContextValue>({
  items: [],
  stakeNaira: 1000,
  stakeKobo: 100000,
  combinedOddsScaled: 100,
  potentialPayoutKobo: 0,
  isBetBuilder: false,
  isMobileOpen: false,
  setMobileOpen: () => {},
  setStakeNaira: () => {},
  toggleSelection: () => {},
  removeSelection: () => {},
  updateSelectionOdds: () => {},
  clearSlip: () => {},
  hasSelection: () => false,
});

export function BetSlipProvider({ children }: { children: React.ReactNode }) {
  const { latestOdds } = useSocket();
  const { user } = useAuth();
  const { currency } = useLocale();
  const [items, setItems] = useState<SlipSelection[]>([]);
  const [stakeNaira, setStakeNaira] = useState<number>(10);
  const [isMobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SLIP_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { items?: SlipSelection[]; stakeNaira?: number };
        if (Array.isArray(parsed.items)) setItems(parsed.items);
        if (typeof parsed.stakeNaira === 'number') setStakeNaira(parsed.stakeNaira);
      }
    } catch {
      // ignore
    }
  }, []);

  // Keep odds fresh from WebSocket updates
  const liveItems = useMemo(
    () =>
      items.map((item) => {
        const upd = latestOdds[item.selectionId];
        return upd ? { ...item, oddsScaled: upd.newOddsScaled } : item;
      }),
    [items, latestOdds],
  );

  const stakeKobo = useMemo(() => {
    try {
      return Math.max(0, majorToMinorUnits(stakeNaira, currency));
    } catch {
      return Math.max(0, Math.round(stakeNaira * 100));
    }
  }, [stakeNaira, currency]);

  useEffect(() => {
    try {
      localStorage.setItem(SLIP_STORAGE_KEY, JSON.stringify({ items: liveItems, stakeNaira }));
    } catch {
      // ignore
    }
  }, [liveItems, stakeNaira]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      void syncBetSlipToServer(
        stakeKobo,
        liveItems.map((i) => ({
          eventId: i.eventId,
          marketId: i.marketId,
          selectionId: i.selectionId,
        })),
      ).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [user, liveItems, stakeKobo]);

  const toggleSelection = useCallback(
    (sel: SlipSelection, opts?: { allowSameEvent?: boolean }) => {
      setItems((prev) => {
        const existsSame = prev.some((i) => i.selectionId === sel.selectionId);
        if (existsSame) {
          return prev.filter((i) => i.selectionId !== sel.selectionId);
        }
        if (opts?.allowSameEvent) {
          const withoutSameMarket = prev.filter((i) => i.marketId !== sel.marketId);
          return [...withoutSameMarket, sel];
        }
        // Standard sportsbook mode: one pick per match unless Bet Builder is active
        const withoutSameEvent = prev.filter((i) => i.eventId !== sel.eventId);
        return [...withoutSameEvent, sel];
      });
    },
    [],
  );

  const removeSelection = useCallback((selectionId: string) => {
    setItems((prev) => prev.filter((i) => i.selectionId !== selectionId));
  }, []);

  const updateSelectionOdds = useCallback((updates: Record<string, number>) => {
    setItems((prev) =>
      prev.map((item) =>
        updates[item.selectionId] !== undefined
          ? { ...item, oddsScaled: updates[item.selectionId] }
          : item,
      ),
    );
  }, []);

  const clearSlip = useCallback(() => {
    setItems([]);
  }, []);

  const hasSelection = useCallback(
    (selectionId: string) => liveItems.some((i) => i.selectionId === selectionId),
    [liveItems],
  );
  const combinedOddsScaled = useMemo(
    () =>
      liveItems.length > 0
        ? calculateCombinedOddsScaled(liveItems.map((i) => i.oddsScaled))
        : 100,
    [liveItems],
  );

  const potentialPayoutKobo = useMemo(
    () =>
      liveItems.length > 0 && stakeKobo > 0
        ? Number(
            calculatePotentialPayoutKobo(
              BigInt(stakeKobo),
              liveItems.map((i) => i.oddsScaled),
            ),
          )
        : 0,
    [liveItems, stakeKobo],
  );

  const isBetBuilder = useMemo(
    () => liveItems.length >= 2 && new Set(liveItems.map((i) => i.eventId)).size === 1,
    [liveItems],
  );

  return (
    <BetSlipContext.Provider
      value={{
        items: liveItems,
        stakeNaira,
        stakeKobo,
        combinedOddsScaled,
        potentialPayoutKobo,
        isBetBuilder,
        isMobileOpen,
        setMobileOpen,
        setStakeNaira,
        toggleSelection,
        removeSelection,
        updateSelectionOdds,
        clearSlip,
        hasSelection,
      }}
    >
      {children}
    </BetSlipContext.Provider>
  );
}

export function useBetSlip() {
  return useContext(BetSlipContext);
}
