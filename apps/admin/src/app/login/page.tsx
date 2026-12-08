'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminApiError } from '@/services/adminApi';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push('/');
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Admin sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-16 px-4">
      <div className="icz-card p-7 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00E676] text-[#101C35] shadow-brand-glow">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">ICZPLAY Admin Console</h1>
            <p className="text-xs text-slate-300">Authorized operations personnel only</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-3.5 text-xs text-white space-y-2.5">
          <div className="font-bold text-[#FFB020]">Demo Admin Accounts:</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@iczplay.com');
                setPassword('Admin@ICZ2026!');
              }}
              className="rounded-lg bg-[#FFB020] px-2.5 py-1 font-bold text-[#101C35] text-[11px]"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('ops@iczplay.com');
                setPassword('Ops@ICZ2026!');
              }}
              className="rounded-lg border border-[#2D3F61] bg-[#101C35] px-2.5 py-1 text-slate-200 text-[11px] hover:border-[#00E676]"
            >
              Ops Manager
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('finance@iczplay.com');
                setPassword('Finance@ICZ2026!');
              }}
              className="rounded-lg border border-[#2D3F61] bg-[#101C35] px-2.5 py-1 text-slate-200 text-[11px] hover:border-[#00E676]"
            >
              Finance Manager
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="icz-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="icz-input text-sm"
            />
          </div>
          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
              {error}
            </div>
          )}
          <button type="submit" disabled={loading} className="icz-btn-primary w-full py-2.5 text-sm">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In to ICZPLAY Admin
          </button>
        </form>
      </div>
    </div>
  );
}
