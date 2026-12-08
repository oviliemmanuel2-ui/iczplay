'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { loginCustomer } from '@/services/auth';
import { ApiError } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { IczPlayLogo } from '@/components/IczPlayLogo';

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needs2fa, setNeeds2fa] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginCustomer({
        email,
        password,
        totpCode: needs2fa ? totpCode : undefined,
      });
      if (res.requiresTwoFactor) {
        setNeeds2fa(true);
        setLoading(false);
        return;
      }
      await refreshUser();
      pushToast('Welcome back!', 'Signed in to ICZPLAY Demo Sportsbook.', 'success');
      router.push('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('player@iczplay.com');
    setPassword('Player@ICZ2026!');
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="icz-card p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <IczPlayLogo size="md" />
          <div>
            <h1 className="text-2xl font-black text-white">Sign in to ICZPLAY</h1>
            <p className="mt-1 text-xs text-slate-300">
              Access your virtual demo wallet, live bets, and sportsbook account.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-3.5 text-xs text-white flex items-center justify-between gap-2">
          <div>
            <div className="font-bold text-[#FFB020]">Demo Customer Account</div>
            <div className="text-slate-200 font-mono text-[11px] mt-0.5">
              player@iczplay.com / Player@ICZ2026!
            </div>
          </div>
          <button
            type="button"
            onClick={fillDemo}
            className="icz-btn-gold text-xs px-3 py-1.5 shrink-0"
          >
            Fill Demo
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="icz-input pl-10"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-200">Password</label>
              <Link href="/auth/forgot-password" className="text-xs font-semibold text-[#00E676] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="icz-input pl-10"
              />
            </div>
          </div>

          {needs2fa && (
            <div>
              <label className="block text-xs font-bold text-[#FFB020] mb-1.5">
                2FA Authenticator Code
              </label>
              <div className="relative">
                <ShieldCheck className="h-4 w-4 text-[#FFB020] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit code"
                  className="icz-input pl-10 border-[#FFB020]/50 tracking-widest"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="icz-btn-primary w-full py-3 text-sm">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {needs2fa ? 'Verify 2FA & Sign In' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-300">
          Don&apos;t have an ICZPLAY account?{' '}
          <Link href="/auth/register" className="text-[#00E676] font-bold hover:underline">
            Register (18+)
          </Link>
        </p>
      </div>
    </div>
  );
}
