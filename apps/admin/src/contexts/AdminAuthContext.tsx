'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminInfo,
  adminFetch,
  clearAdminSession,
  getAdminSession,
  setAdminSession,
} from '@/services/adminApi';

interface AdminAuthContextValue {
  admin: AdminInfo | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  admin: null,
  loading: true,
  login: async () => {},
  logout: () => {},
  hasPermission: () => false,
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { token, admin: saved } = getAdminSession();
    if (token && saved) {
      setAdmin(saved);
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await adminFetch<{ accessToken: string; admin: AdminInfo }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAdminSession(res.accessToken, res.admin);
    setAdmin(res.admin);
  }, []);

  const logout = useCallback(() => {
    clearAdminSession();
    setAdmin(null);
  }, []);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!admin) return false;
      if (admin.role.code === 'SUPER_ADMIN') return true;
      return admin.permissions.includes(perm);
    },
    [admin],
  );

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout, hasPermission }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
