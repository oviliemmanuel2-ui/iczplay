'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { forgotPassword, resetPassword } from '@/services/auth';
import { ApiError } from '@/services/api';
import { IczPlayLogo } from '@/components/IczPlayLogo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await forgotPassword(email);
      if (res.demoResetToken) {
        setDemoHint(res.demoResetToken);
        setToken(res.demoResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await resetPassword(token, newPassword);
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reset failed');
    }
  };

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="icz-card p-6 sm:p-8 space-y-5">
        <IczPlayLogo size="sm" />
        <h1 className="text-xl font-black text-white">Password Recovery</h1>

        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="icz-input"
              />
            </div>
            {error && <p className="text-xs text-red-300">{error}</p>}
            <button className="icz-btn-primary w-full py-2.5 text-sm">
              Generate Reset Token
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            {demoHint && (
              <div className="rounded-xl border border-[#FFB020]/40 bg-[#FFB020]/10 p-3 text-xs text-white">
                Demo Reset Token: <span className="font-mono font-bold text-[#FFB020]">{demoHint}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="icz-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="icz-input"
              />
            </div>
            {error && <p className="text-xs text-red-300">{error}</p>}
            <button className="icz-btn-primary w-full py-2.5 text-sm">
              Update Password
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-3 text-sm text-[#00E676]">
            <p>Your password has been updated successfully.</p>
            <Link href="/auth/login" className="inline-block font-bold text-[#00E676] underline">
              Return to Sign In →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
