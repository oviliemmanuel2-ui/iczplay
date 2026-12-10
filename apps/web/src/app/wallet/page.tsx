'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Wallet, ArrowDownLeft, ArrowUpRight, Building2, Trash2, Loader2 } from 'lucide-react';
import { getCurrencyConfig, majorToMinorUnits } from '@iczplay/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError } from '@/services/api';
import {
  addBankAccount,
  BankAccountItem,
  confirmDemoDeposit,
  deleteBankAccount,
  DepositItem,
  EligiblePaymentMethodsResponse,
  fetchBankAccounts,
  fetchDeposits,
  fetchEligiblePaymentMethods,
  fetchWallet,
  fetchWalletTransactions,
  fetchWithdrawals,
  initiateDeposit,
  LedgerEntryItem,
  requestWithdrawal,
  WithdrawalItem,
} from '@/services/wallet';
import { WalletSummary } from '@/services/auth';

export default function WalletPage() {
  const { user, loading: authLoading, updateWallet } = useAuth();
  const { currency, selectedCountry, formatAmount, formatMatchTime } = useLocale();
  const { pushToast } = useToast();

  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [transactions, setTransactions] = useState<LedgerEntryItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>([]);
  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [eligiblePayments, setEligiblePayments] = useState<EligiblePaymentMethodsResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'ledger'>('deposit');
  const [loading, setLoading] = useState(true);

  const activeCurrency = wallet?.currency || user?.wallet?.currency || currency;
  const activeCurrencyCfg = getCurrencyConfig(activeCurrency);
  const quickDepositAmounts = activeCurrencyCfg.quickStakesMajor;

  const [depositNaira, setDepositNaira] = useState('100');
  const [depositProvider, setDepositProvider] = useState('DEMO_GATEWAY');
  const [depositMethod, setDepositMethod] = useState('DEMO_INSTANT');
  const [depositing, setDepositing] = useState(false);

  const [withdrawNaira, setWithdrawNaira] = useState('50');
  const [selectedBankId, setSelectedBankId] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const [bankName, setBankName] = useState('International Clearing Bank (Demo)');
  const [bankCode, setBankCode] = useState('INTL01');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [addingBank, setAddingBank] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [w, txs, banks, deps, wdrs] = await Promise.all([
        fetchWallet(),
        fetchWalletTransactions(),
        fetchBankAccounts(),
        fetchDeposits(),
        fetchWithdrawals(),
      ]);
      setWallet(w);
      updateWallet(w);
      setTransactions(txs);
      setBankAccounts(banks);
      if (banks.length > 0 && !selectedBankId) setSelectedBankId(banks[0].id);
      setDeposits(deps);
      setWithdrawals(wdrs);
    } finally {
      setLoading(false);
    }
  }, [user, updateWallet, selectedBankId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    void fetchEligiblePaymentMethods(selectedCountry, activeCurrency)
      .then(setEligiblePayments)
      .catch(() => setEligiblePayments(null));
  }, [selectedCountry, activeCurrency]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg icz-card p-8 text-center space-y-4">
        <Wallet className="h-10 w-10 text-[#00E676] mx-auto" />
        <h1 className="text-xl font-bold text-white">Sign in to access ICZPLAY Wallet</h1>
        <Link href="/auth/login" className="icz-btn-primary px-6 py-2.5 text-sm">
          Log In
        </Link>
      </div>
    );
  }

  const handleDemoDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositing(true);
    try {
      const amountKobo = majorToMinorUnits(depositNaira, activeCurrency);
      const init = await initiateDeposit({
        amountKobo,
        providerCode: depositProvider,
        method: depositMethod,
      });
      const confirmed = await confirmDemoDeposit(init.deposit.reference);
      setWallet(confirmed.wallet);
      updateWallet(confirmed.wallet);
      pushToast(
        'Demo Deposit Credited',
        `${formatAmount(amountKobo, activeCurrency)} credited via HMAC-verified demo webhook.`,
        'success',
      );
      await loadAll();
    } catch (err) {
      pushToast('Deposit Failed', err instanceof ApiError ? err.message : 'Error', 'error');
    } finally {
      setDepositing(false);
    }
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankId) {
      pushToast('Bank Required', 'Please add and select a bank account first.', 'error');
      return;
    }
    setWithdrawing(true);
    try {
      const amountKobo = majorToMinorUnits(withdrawNaira, activeCurrency);
      const res = await requestWithdrawal({ amountKobo, bankAccountId: selectedBankId });
      setWallet(res.wallet);
      updateWallet(res.wallet);
      pushToast(
        'Withdrawal Requested',
        `${formatAmount(amountKobo, activeCurrency)} reserved pending finance approval.`,
        'success',
      );
      await loadAll();
    } catch (err) {
      pushToast('Withdrawal Failed', err instanceof ApiError ? err.message : 'Error', 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingBank(true);
    try {
      const created = await addBankAccount({ bankName, bankCode, accountNumber, accountName });
      setAccountNumber('');
      setAccountName('');
      setSelectedBankId(created.id);
      pushToast('Bank Account Added', 'Verified in demo sandbox.', 'success');
      await loadAll();
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Could not add bank account', 'error');
    } finally {
      setAddingBank(false);
    }
  };

  const handleDeleteBank = async (id: string) => {
    await deleteBankAccount(id);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">ICZPLAY Wallet &amp; Ledger</h1>
        <p className="text-xs text-slate-300">
          Double-entry virtual wallet accounting · Demo sandbox deposits &amp; withdrawals
        </p>
      </div>

      {/* Wallet KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="icz-card border-[#00E676]/45 p-5">
          <div className="text-xs font-semibold text-slate-300">Available Demo Balance</div>
          <div className="mt-1.5 text-2xl font-black text-[#00E676] tabular-nums">
            {formatAmount(wallet?.availableBalanceKobo ?? 0, activeCurrency)}
          </div>
        </div>
        <div className="icz-card p-5">
          <div className="text-xs font-semibold text-slate-300">Reserved (Open Bets &amp; Withdrawals)</div>
          <div className="mt-1.5 text-2xl font-black text-[#FFB020] tabular-nums">
            {formatAmount(wallet?.reservedBalanceKobo ?? 0, activeCurrency)}
          </div>
        </div>
        <div className="icz-card p-5">
          <div className="text-xs font-semibold text-slate-300">Total Demo Deposited</div>
          <div className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {formatAmount(wallet?.totalDepositedKobo ?? 0, activeCurrency)}
          </div>
        </div>
        <div className="icz-card p-5">
          <div className="text-xs font-semibold text-slate-300">Total Winnings Credited</div>
          <div className="mt-1.5 text-2xl font-black text-[#00E676] tabular-nums">
            {formatAmount(wallet?.totalWinningsKobo ?? 0, activeCurrency)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#2D3F61] pb-3">
        <button
          onClick={() => setActiveTab('deposit')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'deposit'
              ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
              : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:bg-[#273856]'
          }`}
        >
          <ArrowDownLeft className="h-4 w-4" /> Demo Deposit
        </button>
        <button
          onClick={() => setActiveTab('withdraw')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'withdraw'
              ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
              : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:bg-[#273856]'
          }`}
        >
          <ArrowUpRight className="h-4 w-4" /> Demo Withdrawal &amp; Banks
        </button>
        <button
          onClick={() => setActiveTab('ledger')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'ledger'
              ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
              : 'border border-[#2D3F61] bg-[#1E2B43] text-slate-200 hover:bg-[#273856]'
          }`}
        >
          <Wallet className="h-4 w-4" /> Financial Ledger ({transactions.length})
        </button>
      </div>

      {activeTab === 'deposit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleDemoDeposit} className="lg:col-span-5 icz-card p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white">Simulate Demo Deposit</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Initiates a deposit request, generates an HMAC-SHA256 webhook signature, verifies it on the backend, and posts a double-entry ledger credit.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Amount ({activeCurrency} {activeCurrencyCfg.symbol})
              </label>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={depositNaira}
                onChange={(e) => setDepositNaira(e.target.value)}
                className="icz-input font-extrabold tabular-nums"
              />
              <div className="grid grid-cols-5 gap-1.5 mt-2.5">
                {quickDepositAmounts.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDepositNaira(String(v))}
                    className="rounded-lg border border-[#2D3F61] bg-[#101C35] py-1.5 text-xs font-bold text-slate-200 hover:border-[#00E676] hover:text-[#00E676] transition"
                  >
                    +{activeCurrencyCfg.symbol}{v.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">Sandbox Gateway</label>
                <select
                  value={depositProvider}
                  onChange={(e) => setDepositProvider(e.target.value)}
                  className="icz-input text-xs"
                >
                  <option value="DEMO_GATEWAY">ICZPLAY Demo Gateway</option>
                  <option value="PAYSTACK_SANDBOX">Paystack (Sandbox)</option>
                  <option value="FLUTTERWAVE_SANDBOX">Flutterwave (Sandbox)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">Payment Method</label>
                <select
                  value={depositMethod}
                  onChange={(e) => setDepositMethod(e.target.value)}
                  className="icz-input text-xs"
                >
                  <option value="DEMO_INSTANT">Instant Virtual Top-Up</option>
                  <option value="BANK_TRANSFER">Bank Transfer (Demo)</option>
                  <option value="CARD">Debit Card (Sandbox)</option>
                  <option value="VIRTUAL_ACCOUNT">Virtual Account (Demo)</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={depositing} className="icz-btn-primary w-full py-3 text-sm">
              {depositing && <Loader2 className="h-4 w-4 animate-spin" />}
              Deposit Virtual Funds
            </button>

            {eligiblePayments && (
              <div className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    Authorized Methods ({eligiblePayments.country})
                  </span>
                  <span className="text-[10px] font-semibold text-[#FFB020]">
                    {eligiblePayments.jurisdictionStatus}
                  </span>
                </div>
                {eligiblePayments.methods.length === 0 ? (
                  <p className="text-[11px] text-red-300">{eligiblePayments.regulatoryNote}</p>
                ) : (
                  <div className="space-y-1">
                    {eligiblePayments.methods.map((pm) => (
                      <div
                        key={pm.code}
                        className="flex items-center justify-between rounded-lg bg-[#1E2B43] px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="font-semibold text-white">{pm.name}</span>
                        <span className="text-[10px] text-[#00E676] font-mono">{pm.category}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>

          <div className="lg:col-span-7 icz-card p-5">
            <h3 className="text-sm font-extrabold text-white mb-3.5">Recent Deposits</h3>
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {deposits.length === 0 ? (
                <p className="text-xs text-slate-300">No deposits recorded yet.</p>
              ) : (
                deposits.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-white">{d.reference}</div>
                      <div className="text-slate-300 mt-0.5">
                        {d.providerCode} · {d.method} · {formatMatchTime(d.createdAt)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-[#00E676] tabular-nums">
                        +{formatAmount(d.amountKobo, d.currency || activeCurrency)}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-300">{d.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'withdraw' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleWithdrawal} className="icz-card p-5 space-y-4">
              <h2 className="text-base font-extrabold text-white">Request Demo Withdrawal</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Amount ({activeCurrency} {activeCurrencyCfg.symbol})
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={withdrawNaira}
                  onChange={(e) => setWithdrawNaira(e.target.value)}
                  className="icz-input font-extrabold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Destination Bank Account
                </label>
                <select
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(e.target.value)}
                  className="icz-input text-xs"
                >
                  <option value="">-- Select Bank Account --</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} · {b.accountNumber} ({b.accountName})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={withdrawing || bankAccounts.length === 0}
                className="icz-btn-primary w-full py-2.5 text-sm"
              >
                {withdrawing && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Withdrawal Request
              </button>
            </form>

            <form onSubmit={handleAddBank} className="icz-card p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#00E676]" /> Add Demo Bank Account
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank Name"
                  className="icz-input text-xs"
                />
                <input
                  type="text"
                  required
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  placeholder="Code (e.g. 058)"
                  className="icz-input text-xs"
                />
              </div>
              <input
                type="text"
                required
                minLength={6}
                maxLength={34}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Account Number / IBAN"
                className="icz-input text-xs"
              />
              <input
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Account Holder Name"
                className="icz-input text-xs"
              />
              <button type="submit" disabled={addingBank} className="icz-btn-secondary w-full py-2 text-xs">
                {addingBank ? 'Saving...' : 'Save & Verify Bank Account'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="icz-card p-5">
              <h3 className="text-sm font-extrabold text-white mb-3">Saved Bank Accounts</h3>
              <div className="space-y-2">
                {bankAccounts.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {b.bankName} · {b.accountNumber}
                      </div>
                      <div className="text-slate-300">{b.accountName}</div>
                    </div>
                    <button
                      onClick={() => handleDeleteBank(b.id)}
                      className="text-slate-400 hover:text-red-400 p-1.5 transition"
                      aria-label="Remove bank account"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="icz-card p-5">
              <h3 className="text-sm font-extrabold text-white mb-3">Withdrawal History</h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {withdrawals.length === 0 ? (
                  <p className="text-xs text-slate-300">No withdrawals requested yet.</p>
                ) : (
                  withdrawals.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 text-xs"
                    >
                      <div>
                        <div className="font-mono font-bold text-white">{w.reference}</div>
                        <div className="text-slate-300">
                          {w.bankName} ({w.accountNumber})
                        </div>
                        {w.rejectionReason && (
                          <div className="text-red-300 mt-0.5">Reason: {w.rejectionReason}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#FFB020] tabular-nums">
                          {formatAmount(w.amountKobo, activeCurrency)}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-300">{w.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="icz-light-card overflow-hidden">
          <div className="border-b border-[#D8E1EC] bg-white px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#101C35]">Double-Entry Financial Statement</h3>
            <span className="text-xs font-semibold text-[#1E2B43]">
              Currency: {activeCurrency} ({activeCurrencyCfg.symbol})
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#E6ECF3] text-[#101C35] border-b border-[#D8E1EC]">
                <tr>
                  <th className="px-4 py-3 font-bold">Date</th>
                  <th className="px-4 py-3 font-bold">Reference</th>
                  <th className="px-4 py-3 font-bold">Type</th>
                  <th className="px-4 py-3 font-bold">Description</th>
                  <th className="px-4 py-3 font-bold">Direction</th>
                  <th className="px-4 py-3 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E1EC]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-[#1E2B43]">
                      Loading ledger entries...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-[#1E2B43]">
                      No financial entries yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-white transition">
                      <td className="px-4 py-3 text-[#1E2B43] whitespace-nowrap">
                        {formatMatchTime(tx.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#101C35]">{tx.reference}</td>
                      <td className="px-4 py-3 font-semibold text-[#1E2B43]">{tx.type}</td>
                      <td className="px-4 py-3 text-[#1E2B43]">{tx.description}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                            tx.direction === 'CREDIT'
                              ? 'bg-[#00E676]/25 text-[#065F46]'
                              : 'bg-[#FFB020]/25 text-[#92400E]'
                          }`}
                        >
                          {tx.direction}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#101C35]">
                        {formatAmount(tx.amountKobo, activeCurrency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
