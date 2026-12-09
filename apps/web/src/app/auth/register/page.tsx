'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldAlert } from 'lucide-react';
import { registerCustomer } from '@/services/auth';
import { ApiError } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { IczPlayLogo } from '@/components/IczPlayLogo';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const {
    countries,
    currencies,
    selectedCountry,
    currency: localeCurrency,
    timezone,
    language,
    setCountry,
  } = useLocale();
  const { pushToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [country, setRegCountry] = useState(selectedCountry || 'GB');
  const [currency, setRegCurrency] = useState(localeCurrency || 'USD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCountry) setRegCountry(selectedCountry);
    if (localeCurrency) setRegCurrency(localeCurrency);
  }, [selectedCountry, localeCurrency]);

  const currentCountryObj = countries.find((c) => c.isoCode === country);
  const isRestricted = currentCountryObj ? !currentCountryObj.allowed : false;
  const minAge = currentCountryObj?.minAge ?? 18;

  const handleCountryChange = (iso: string) => {
    setRegCountry(iso);
    setCountry(iso);
    const found = countries.find((c) => c.isoCode === iso);
    if (found?.defaultCurrency) {
      setRegCurrency(found.defaultCurrency);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isRestricted) {
      setError(`Registration is restricted in ${currentCountryObj?.name || country}.`);
      return;
    }
    setLoading(true);
    try {
      const res = await registerCustomer({
        fullName,
        email,
        phone,
        dateOfBirth,
        password,
        referralCode: referralCode.trim() || undefined,
        country,
        currency,
        timezone,
        language,
      });
      await refreshUser();
      pushToast(
        'Account Created!',
        res.demoVerificationHints
          ? `Demo OTP code: ${res.demoVerificationHints.phoneVerifyCode}`
          : 'Welcome to ICZPLAY!',
        'success',
      );
      router.push('/wallet');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="icz-card p-6 sm:p-8 space-y-5">
        <div className="space-y-3">
          <IczPlayLogo size="md" />
          <div>
            <h1 className="text-2xl font-black text-white">Create ICZPLAY Account</h1>
            <p className="mt-1 text-xs text-slate-300">
              {minAge}+ legal age required. Register to access your multi-currency demo wallet.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Mercer"
              className="icz-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Country / Jurisdiction</label>
              <select
                value={country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="icz-input"
              >
                {countries.map((c) => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name} ({c.bettingStatus})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Wallet Currency</label>
              <select
                value={currency}
                onChange={(e) => setRegCurrency(e.target.value)}
                className="icz-input"
              >
                {currencies.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} ({cur.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isRestricted && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200 flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>
                Betting is currently restricted in {currentCountryObj?.name}.{' '}
                {currentCountryObj?.regulatoryNote}
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="icz-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+447700900123"
                className="icz-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">
                Date of Birth ({minAge}+)
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="icz-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">
              Password (min. 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="icz-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">
              Referral Code (Optional)
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              placeholder="ICZ-GLOBAL01"
              className="icz-input"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isRestricted}
            className="icz-btn-primary w-full py-3 text-sm"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Demo Account
          </button>
        </form>

        <p className="text-center text-xs text-slate-300">
          Already registered?{' '}
          <Link href="/auth/login" className="text-[#00E676] font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
