'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  ShieldCheck,
  FileCheck2,
  HeartHandshake,
  FileSpreadsheet,
  KeyRound,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { majorToMinorUnits, minorToMajorUnits } from '@iczplay/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError, apiFetch } from '@/services/api';
import {
  changePassword,
  disable2FA,
  enable2FA,
  fetchAccountDashboard,
  fetchActivityStatement,
  fetchKyc,
  fetchSessions,
  selfExclude,
  setRgTimeout,
  setup2FA,
  submitKyc,
  updateProfile,
  updateRgLimits,
  verifyEmail,
  verifyPhone,
} from '@/services/account';

type AccountTab = 'overview' | 'kyc' | 'security' | 'rg' | 'statement';

export default function AccountPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { currency, currencyConfig, formatAmount, formatMatchTime } = useLocale();
  const activeCurrency = user?.wallet?.currency || currency;
  const { pushToast } = useToast();
  const [tab, setTab] = useState<AccountTab>('overview');

  const [dashboard, setDashboard] = useState<Awaited<ReturnType<typeof fetchAccountDashboard>> | null>(null);
  const [kycList, setKycList] = useState<Awaited<ReturnType<typeof fetchKyc>>>([]);
  const [sessions, setSessions] = useState<Awaited<ReturnType<typeof fetchSessions>>>([]);
  const [securityEvents, setSecurityEvents] = useState<
    Array<{ id: string; eventType: string; ipAddress?: string; createdAt: string }>
  >([]);
  const [statement, setStatement] = useState<Awaited<ReturnType<typeof fetchActivityStatement>> | null>(null);

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [stateNg, setStateNg] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyOddsChanges, setNotifyOddsChanges] = useState(true);
  const [phoneCode, setPhoneCode] = useState('');

  const [docType, setDocType] = useState('NIN');
  const [docNumber, setDocNumber] = useState('');
  const [docName, setDocName] = useState('');
  const [docDob, setDocDob] = useState('');

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [twoFaSecret, setTwoFaSecret] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');

  const [dailyDepNaira, setDailyDepNaira] = useState('');
  const [weeklyDepNaira, setWeeklyDepNaira] = useState('');
  const [dailyStakeNaira, setDailyStakeNaira] = useState('');
  const [dailyLossNaira, setDailyLossNaira] = useState('');
  const [timeoutHours, setTimeoutHours] = useState('24');

  const loadData = useCallback(async () => {
    if (!user) return;
    setFullName(user.fullName);
    setCity(user.profile?.city || '');
    setStateNg(user.profile?.state || '');
    setNotifyEmail(user.profile?.notifyEmail ?? true);
    setNotifyOddsChanges(user.profile?.notifyOddsChanges ?? true);
    setDocName(user.fullName);
    setDocDob(user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '');

    if (user.rgLimit) {
      setDailyDepNaira(
        user.rgLimit.dailyDepositLimitKobo
          ? String(minorToMajorUnits(user.rgLimit.dailyDepositLimitKobo, activeCurrency))
          : '',
      );
      setWeeklyDepNaira(
        user.rgLimit.weeklyDepositLimitKobo
          ? String(minorToMajorUnits(user.rgLimit.weeklyDepositLimitKobo, activeCurrency))
          : '',
      );
      setDailyStakeNaira(
        user.rgLimit.dailyStakeLimitKobo
          ? String(minorToMajorUnits(user.rgLimit.dailyStakeLimitKobo, activeCurrency))
          : '',
      );
      setDailyLossNaira(
        user.rgLimit.dailyLossLimitKobo
          ? String(minorToMajorUnits(user.rgLimit.dailyLossLimitKobo, activeCurrency))
          : '',
      );
    }

    const [dash, kyc, sess, secEvts, stmt] = await Promise.all([
      fetchAccountDashboard(),
      fetchKyc(),
      fetchSessions(),
      apiFetch<Array<{ id: string; eventType: string; ipAddress?: string; createdAt: string }>>(
        '/users/me/security-events',
        { auth: true },
      ),
      fetchActivityStatement(),
    ]);
    setDashboard(dash);
    setKycList(kyc);
    setSessions(sess);
    setSecurityEvents(secEvts);
    setStatement(stmt);
  }, [user]);

  useEffect(() => {
    void loadData().catch(() => {});
  }, [loadData]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg icz-card p-8 text-center space-y-4">
        <User className="h-10 w-10 text-[#00E676] mx-auto" />
        <h1 className="text-xl font-bold text-white">Sign in to manage ICZPLAY Account</h1>
        <Link href="/auth/login" className="icz-btn-primary px-6 py-2.5 text-sm">
          Log In
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({ fullName, city, state: stateNg, notifyEmail, notifyOddsChanges });
      await refreshUser();
      pushToast('Profile Saved', 'Your account preferences were updated.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  const handleVerifyEmail = async () => {
    await verifyEmail();
    await refreshUser();
    pushToast('Email Verified', 'Your email is now verified in Demo Mode.', 'success');
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await verifyPhone(phoneCode || '123456');
      await refreshUser();
      pushToast('Phone Verified', 'Phone verification complete.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Invalid code', 'error');
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitKyc({
        documentType: docType,
        documentNumber: docNumber,
        fullNameOnDoc: docName,
        dateOfBirth: docDob,
      });
      setDocNumber('');
      pushToast('KYC Submitted', 'Queued for compliance review in ICZPLAY Admin.', 'success');
      await loadData();
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'KYC submission failed', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      pushToast('Password Updated', 'Your password has been changed.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Could not change password', 'error');
    }
  };

  const handleSetup2fa = async () => {
    const res = await setup2FA();
    setTwoFaSecret(res.secret);
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await enable2FA(twoFaCode);
      setTwoFaSecret(null);
      setTwoFaCode('');
      await refreshUser();
      pushToast('2FA Enabled', 'Authenticator protection is now active.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Invalid 2FA code', 'error');
    }
  };

  const handleDisable2fa = async () => {
    if (!twoFaCode) return;
    try {
      await disable2FA(twoFaCode);
      setTwoFaCode('');
      await refreshUser();
      pushToast('2FA Disabled', 'Two-factor authentication turned off.', 'info');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Invalid code', 'error');
    }
  };

  const handleSaveRgLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateRgLimits({
        dailyDepositLimitKobo: dailyDepNaira ? majorToMinorUnits(dailyDepNaira, activeCurrency) : null,
        weeklyDepositLimitKobo: weeklyDepNaira ? majorToMinorUnits(weeklyDepNaira, activeCurrency) : null,
        dailyStakeLimitKobo: dailyStakeNaira ? majorToMinorUnits(dailyStakeNaira, activeCurrency) : null,
        dailyLossLimitKobo: dailyLossNaira ? majorToMinorUnits(dailyLossNaira, activeCurrency) : null,
      });
      await refreshUser();
      pushToast('Limits Updated', 'Responsible gambling limits enforced by backend.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  const handleCoolOff = async () => {
    await setRgTimeout(Number(timeoutHours));
    await refreshUser();
    pushToast('Cool-Off Activated', `Betting paused for ${timeoutHours} hours.`, 'info');
  };

  const handleSelfExclude = async (type: 'TEMPORARY' | 'PERMANENT') => {
    await selfExclude(type, type === 'TEMPORARY' ? 30 : undefined, 'Customer self-service exclusion');
    await refreshUser();
    pushToast('Self-Exclusion Active', `Account status set to SELF_EXCLUDED (${type}).`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="icz-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">ICZPLAY Account</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            {user?.fullName} · {user?.email} · Status:{' '}
            <span className="font-extrabold text-[#00E676]">{user?.status}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-lg bg-[#101C35] border border-[#2D3F61] px-3 py-1.5 font-semibold text-white">
            Referral: <span className="font-mono text-[#FFB020]">{user?.referralCode}</span>
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-[#2D3F61] pb-3">
        {[
          { id: 'overview', label: 'Overview & Profile', icon: User },
          { id: 'kyc', label: 'KYC Verification', icon: FileCheck2 },
          { id: 'security', label: 'Security & 2FA', icon: ShieldCheck },
          { id: 'rg', label: 'Responsible Gambling', icon: HeartHandshake },
          { id: 'statement', label: 'Activity Statement', icon: FileSpreadsheet },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as AccountTab)}
              className={`flex items-center gap-1.5 shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
                  : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:bg-[#273856]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {dashboard && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="icz-card p-4">
                <div className="text-xs font-semibold text-slate-300">Total Bets</div>
                <div className="text-2xl font-black text-white mt-1 tabular-nums">
                  {dashboard.bettingSummary.totalBets}
                </div>
              </div>
              <div className="icz-card p-4">
                <div className="text-xs font-semibold text-slate-300">Active / Pending</div>
                <div className="text-2xl font-black text-[#FFB020] mt-1 tabular-nums">
                  {dashboard.bettingSummary.activeBets}
                </div>
              </div>
              <div className="icz-card p-4">
                <div className="text-xs font-semibold text-slate-300">Winning Bets</div>
                <div className="text-2xl font-black text-[#00E676] mt-1 tabular-nums">
                  {dashboard.bettingSummary.winningBets}
                </div>
              </div>
              <div className="icz-card p-4">
                <div className="text-xs font-semibold text-slate-300">Total Staked</div>
                <div className="text-2xl font-black text-white mt-1 tabular-nums">
                  {formatAmount(dashboard.bettingSummary.totalStakedKobo, activeCurrency)}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveProfile} className="icz-card p-5 space-y-4">
              <h2 className="text-base font-extrabold text-white">Personal Information &amp; Alerts</h2>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="icz-input text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. London)"
                  className="icz-input text-xs"
                />
                <input
                  type="text"
                  value={stateNg}
                  onChange={(e) => setStateNg(e.target.value)}
                  placeholder="State / Province"
                  className="icz-input text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                  className="accent-[#00E676]"
                />
                Receive email account notifications
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyOddsChanges}
                  onChange={(e) => setNotifyOddsChanges(e.target.checked)}
                  className="accent-[#00E676]"
                />
                Notify on live odds changes
              </label>
              <button type="submit" className="icz-btn-primary text-xs px-5 py-2.5">
                Save Profile
              </button>
            </form>

            <div className="icz-card p-5 space-y-4">
              <h2 className="text-base font-extrabold text-white">Contact Verification Status</h2>
              <div className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 text-xs">
                <div>
                  <div className="text-slate-300">Email</div>
                  <div className="text-white font-bold">{user?.email}</div>
                </div>
                {user?.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[#00E676] font-extrabold">
                    <CheckCircle2 className="h-4 w-4" /> Verified
                  </span>
                ) : (
                  <button onClick={handleVerifyEmail} className="icz-btn-primary text-xs px-3.5 py-1.5">
                    Verify Demo Email
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-slate-300">Phone</div>
                    <div className="text-white font-bold">{user?.phone}</div>
                  </div>
                  {user?.phoneVerified && (
                    <span className="inline-flex items-center gap-1 text-[#00E676] font-extrabold">
                      <CheckCircle2 className="h-4 w-4" /> Verified
                    </span>
                  )}
                </div>
                {!user?.phoneVerified && (
                  <form onSubmit={handleVerifyPhone} className="flex gap-2">
                    <input
                      type="text"
                      value={phoneCode}
                      onChange={(e) => setPhoneCode(e.target.value)}
                      placeholder="OTP (or 123456 in demo)"
                      className="icz-input text-xs flex-1 py-1.5"
                    />
                    <button className="icz-btn-primary text-xs px-3.5 py-1.5">
                      Verify Phone
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'kyc' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSubmitKyc} className="icz-card p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-white">Submit Identity Verification (KYC)</h2>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="icz-input text-xs"
            >
              <option value="NIN">National Identification Number (NIN)</option>
              <option value="BVN">Bank Verification Number (BVN)</option>
              <option value="PASSPORT">International Passport</option>
              <option value="DRIVERS_LICENSE">Driver&apos;s License</option>
            </select>
            <input
              type="text"
              required
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="Document ID Number"
              className="icz-input text-xs"
            />
            <input
              type="text"
              required
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Full Name on Document"
              className="icz-input text-xs"
            />
            <input
              type="date"
              required
              value={docDob}
              onChange={(e) => setDocDob(e.target.value)}
              className="icz-input text-xs"
            />
            <button type="submit" className="icz-btn-primary text-xs px-5 py-2.5">
              Submit for Compliance Review
            </button>
          </form>

          <div className="icz-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-white">Verification History</h2>
            {kycList.length === 0 ? (
              <p className="text-xs text-slate-300">No KYC documents submitted yet.</p>
            ) : (
              kycList.map((k) => (
                <div
                  key={k.id}
                  className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 text-xs flex justify-between"
                >
                  <div>
                    <div className="font-bold text-white">
                      {k.documentType} · {k.documentNumber}
                    </div>
                    <div className="text-slate-300">{k.fullNameOnDoc}</div>
                    {k.rejectionReason && <div className="text-red-300">{k.rejectionReason}</div>}
                  </div>
                  <span
                    className={`font-extrabold ${
                      k.status === 'VERIFIED'
                        ? 'text-[#00E676]'
                        : k.status === 'REJECTED'
                          ? 'text-red-400'
                          : 'text-[#FFB020]'
                    }`}
                  >
                    {k.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleChangePassword} className="icz-card p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#00E676]" /> Change Password
            </h2>
            <input
              type="password"
              required
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              placeholder="Current Password"
              className="icz-input text-xs"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New Password (min 8 chars)"
              className="icz-input text-xs"
            />
            <button type="submit" className="icz-btn-primary text-xs px-5 py-2.5">
              Update Password
            </button>
          </form>

          <div className="icz-card p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-white">Two-Factor Authentication (TOTP)</h2>
            <p className="text-xs text-slate-300">
              Status:{' '}
              <span className={user?.twoFactorEnabled ? 'text-[#00E676] font-extrabold' : 'text-[#FFB020] font-bold'}>
                {user?.twoFactorEnabled ? 'ENABLED' : 'DISABLED'}
              </span>
            </p>
            {!user?.twoFactorEnabled ? (
              <>
                {!twoFaSecret ? (
                  <button onClick={handleSetup2fa} className="icz-btn-primary text-xs px-5 py-2.5">
                    Generate 2FA Secret
                  </button>
                ) : (
                  <form onSubmit={handleEnable2fa} className="space-y-2.5 text-xs">
                    <div className="rounded-xl border border-[#FFB020]/40 bg-[#0B1427] p-3 font-mono text-[#FFB020] break-all">
                      Secret: {twoFaSecret}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={twoFaCode}
                        onChange={(e) => setTwoFaCode(e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="icz-input text-xs flex-1"
                      />
                      <button className="icz-btn-primary text-xs px-4 py-2">Activate 2FA</button>
                    </div>
                  </form>
                )}
              </>
            ) : (
              <div className="flex gap-2 text-xs">
                <input
                  type="text"
                  maxLength={6}
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  placeholder="6-digit code to disable"
                  className="icz-input text-xs flex-1"
                />
                <button
                  onClick={handleDisable2fa}
                  className="rounded-xl bg-red-500 px-4 py-2 font-bold text-white"
                >
                  Disable 2FA
                </button>
              </div>
            )}
          </div>

          <div className="icz-card p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-white">Active Sessions</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 text-xs"
                >
                  <div>
                    <div className="text-white font-semibold">{s.deviceInfo}</div>
                    <div className="text-slate-400">IP: {s.ipAddress || 'local'}</div>
                  </div>
                  <button
                    onClick={async () => {
                      await apiFetch(`/auth/sessions/${s.id}`, { method: 'DELETE', auth: true });
                      await loadData();
                    }}
                    className="text-slate-400 hover:text-red-400 transition"
                    title="Revoke session"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="icz-card p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-white">Security Activity Log</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
              {securityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3"
                >
                  <span className="font-bold text-white">{ev.eventType}</span>
                  <span className="text-slate-400">{formatMatchTime(ev.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'rg' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveRgLimits} className="icz-card p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-white">
              Deposit, Stake &amp; Loss Limits ({activeCurrency} {currencyConfig.symbol})
            </h2>
            <p className="text-xs text-slate-300">
              Enforced across all betting and deposit operations on the backend. Leave blank for no limit.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-200 font-semibold">
                  Daily Deposit Limit ({currencyConfig.symbol})
                </label>
                <input
                  type="number"
                  value={dailyDepNaira}
                  onChange={(e) => setDailyDepNaira(e.target.value)}
                  className="icz-input mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-200 font-semibold">
                  Weekly Deposit Limit ({currencyConfig.symbol})
                </label>
                <input
                  type="number"
                  value={weeklyDepNaira}
                  onChange={(e) => setWeeklyDepNaira(e.target.value)}
                  className="icz-input mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-200 font-semibold">
                  Daily Stake Limit ({currencyConfig.symbol})
                </label>
                <input
                  type="number"
                  value={dailyStakeNaira}
                  onChange={(e) => setDailyStakeNaira(e.target.value)}
                  className="icz-input mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-200 font-semibold">
                  Daily Loss Limit ({currencyConfig.symbol})
                </label>
                <input
                  type="number"
                  value={dailyLossNaira}
                  onChange={(e) => setDailyLossNaira(e.target.value)}
                  className="icz-input mt-1 text-xs"
                />
              </div>
            </div>
            <button type="submit" className="icz-btn-primary text-xs px-5 py-2.5">
              Save Protection Limits
            </button>
          </form>

          <div className="icz-card p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white">Cool-Off &amp; Self-Exclusion</h2>
            <div className="flex items-center gap-2.5 text-xs">
              <select
                value={timeoutHours}
                onChange={(e) => setTimeoutHours(e.target.value)}
                className="icz-input text-xs w-auto"
              >
                <option value="24">24 Hours Cool-Off</option>
                <option value="72">72 Hours Cool-Off</option>
                <option value="168">7 Days Cool-Off</option>
              </select>
              <button type="button" onClick={handleCoolOff} className="icz-btn-gold text-xs px-4 py-2.5">
                Activate Time-Out
              </button>
            </div>

            <div className="border-t border-[#2D3F61] pt-4 space-y-2.5">
              <p className="text-xs text-slate-300">
                Self-exclusion immediately prevents bet placement on any device.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelfExclude('TEMPORARY')}
                  className="rounded-xl border border-red-400/50 bg-red-500/15 px-4 py-2 text-xs font-bold text-red-200 hover:bg-red-500/25 transition"
                >
                  30-Day Self-Exclusion
                </button>
                <button
                  type="button"
                  onClick={() => handleSelfExclude('PERMANENT')}
                  className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 transition"
                >
                  Permanent Exclusion
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'statement' && statement && (
        <div className="icz-light-card p-6 space-y-4 text-xs">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#D8E1EC] pb-3">
            <h2 className="text-base font-black text-[#101C35]">Account Activity Statement</h2>
            <span className="font-semibold text-[#1E2B43]">
              Generated: {formatMatchTime(statement.generatedAt)}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#D8E1EC] bg-white p-4">
              <div className="font-semibold text-[#1E2B43]">Bets Recorded</div>
              <div className="text-2xl font-black text-[#101C35] mt-1 tabular-nums">
                {statement.bets.length}
              </div>
            </div>
            <div className="rounded-xl border border-[#D8E1EC] bg-white p-4">
              <div className="font-semibold text-[#1E2B43]">Deposits Recorded</div>
              <div className="text-2xl font-black text-[#059669] mt-1 tabular-nums">
                {statement.deposits.length}
              </div>
            </div>
            <div className="rounded-xl border border-[#D8E1EC] bg-white p-4">
              <div className="font-semibold text-[#1E2B43]">Withdrawals Recorded</div>
              <div className="text-2xl font-black text-[#D97706] mt-1 tabular-nums">
                {statement.withdrawals.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
