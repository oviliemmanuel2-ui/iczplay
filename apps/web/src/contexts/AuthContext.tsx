'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredTokens, clearStoredTokens } from '@/services/api';
import { fetchMe, logoutCustomer, UserMe, WalletSummary } from '@/services/auth';

interface AuthContextValue {
  user: UserMe | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  updateWallet: (wallet: WalletSummary) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  updateWallet: () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const updateWallet = useCallback((wallet: WalletSummary) => {
    setUser((prev) => (prev ? { ...prev, wallet } : null));
  }, []);

  const logout = useCallback(async () => {
    await logoutCustomer();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, updateWallet, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
