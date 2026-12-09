'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getStoredTokens, WS_URL } from '@/services/api';
import { useAuth } from './AuthContext';
import { useLocale } from './LocaleContext';
import { useToast } from './ToastContext';
import { WalletSummary } from '@/services/auth';

export interface OddsUpdatePayload {
  eventId: string;
  marketId: string;
  selectionId: string;
  previousOddsScaled: number;
  newOddsScaled: number;
  timestamp: string;
}

export interface ScoreUpdatePayload {
  eventId: string;
  homeScore: number;
  awayScore: number;
  matchMinute?: number | null;
  period?: string | null;
  status: string;
}

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  latestOdds: Record<string, OddsUpdatePayload>;
  latestScores: Record<string, ScoreUpdatePayload>;
  marketStatuses: Record<string, string>;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
  latestOdds: {},
  latestScores: {},
  marketStatuses: {},
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user, updateWallet } = useAuth();
  const { formatAmount } = useLocale();
  const { pushToast } = useToast();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [latestOdds, setLatestOdds] = useState<Record<string, OddsUpdatePayload>>({});
  const [latestScores, setLatestScores] = useState<Record<string, ScoreUpdatePayload>>({});
  const [marketStatuses, setMarketStatuses] = useState<Record<string, string>>({});

  useEffect(() => {
    const isServerlessVercel =
      process.env.NEXT_PUBLIC_WS_ENABLED !== 'true' && WS_URL.includes('.vercel.app');
    if (process.env.NEXT_PUBLIC_WS_ENABLED === 'false' || isServerlessVercel) {
      setSocket(null);
      setConnected(false);
      return;
    }

    const { accessToken } = getStoredTokens();
    const s = io(WS_URL, {
      auth: accessToken ? { token: accessToken } : undefined,
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('odds:updated', (payload: OddsUpdatePayload) => {
      setLatestOdds((prev) => ({ ...prev, [payload.selectionId]: payload }));
    });

    s.on('match:score', (payload: ScoreUpdatePayload) => {
      setLatestScores((prev) => ({ ...prev, [payload.eventId]: payload }));
    });

    s.on('market:status', (payload: { marketId: string; status: string }) => {
      setMarketStatuses((prev) => ({ ...prev, [payload.marketId]: payload.status }));
    });

    s.on('wallet:updated', (wallet: WalletSummary) => {
      updateWallet(wallet);
    });

    s.on('bet:settled', (payload: { reference: string; outcome: string; payoutKobo: number }) => {
      pushToast(
        `Bet Settled: ${payload.outcome}`,
        `${payload.reference} ${payload.outcome === 'WON' ? `won ${formatAmount(payload.payoutKobo, user?.wallet?.currency)}` : ''}`,
        payload.outcome === 'WON' ? 'success' : 'info',
      );
    });

    s.on('notification:new', (notif: { title: string; message: string }) => {
      pushToast(notif.title, notif.message, 'info');
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [user?.id, user?.wallet?.currency, updateWallet, formatAmount, pushToast]);

  return (
    <SocketContext.Provider value={{ socket, connected, latestOdds, latestScores, marketStatuses }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
