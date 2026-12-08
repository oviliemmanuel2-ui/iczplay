'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getStoredTokens, WS_URL } from '@/services/api';
import { useAuth } from './AuthContext';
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
  const { pushToast } = useToast();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [latestOdds, setLatestOdds] = useState<Record<string, OddsUpdatePayload>>({});
  const [latestScores, setLatestScores] = useState<Record<string, ScoreUpdatePayload>>({});
  const [marketStatuses, setMarketStatuses] = useState<Record<string, string>>({});

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    const s = io(WS_URL, {
      auth: accessToken ? { token: accessToken } : undefined,
      reconnection: true,
      reconnectionDelay: 1500,
      reconnectionAttempts: Infinity,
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
        `${payload.reference} ${payload.outcome === 'WON' ? `won ₦${(payload.payoutKobo / 100).toLocaleString('en-NG')}` : ''}`,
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
  }, [user?.id, updateWallet, pushToast]);

  return (
    <SocketContext.Provider value={{ socket, connected, latestOdds, latestScores, marketStatuses }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
