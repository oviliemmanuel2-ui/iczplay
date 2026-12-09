'use client';

import React, { useEffect, useState } from 'react';
import { formatMoney } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface ReconciliationResult {
  isBalanced: boolean;
  totalDebitsKobo: number;
  totalCreditsKobo: number;
  ledgerEntriesCount: number;
  accountsChecked: number;
  walletsChecked: number;
  checkedAt: string;
}

export default function AdminFinancePage() {
  const [withdrawals, setWithdrawals] = useState<
    Array<{
      id: string;
      reference: string;
      bankName: string;
      accountNumber: string;
      amountKobo: number;
      currency?: string;
      status: string;
      user: { email: string; fullName: string };
    }>
  >([]);
  const [deposits, setDeposits] = useState<
    Array<{ id: string; reference: string; providerCode: string; amountKobo: number; currency?: string; status: string; user: { email: string } }>
  >([]);
  const [ledger, setLedger] = useState<
    Array<{
      id: string;
      reference: string;
      type: string;
      description: string;
      createdAt: string;
      entries: Array<{ id: string; direction: string; amountKobo: number; account: { code: string } }>;
    }>
  >([]);
  const [reconciliation, setReconciliation] = useState<ReconciliationResult | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [w, d, l, r] = await Promise.all([
      adminFetch<typeof withdrawals>('/admin/withdrawals'),
      adminFetch<typeof deposits>('/admin/deposits'),
      adminFetch<typeof ledger>('/admin/ledger'),
      adminFetch<ReconciliationResult>('/admin/finance/reconciliation'),
    ]);
    setWithdrawals(w);
    setDeposits(d);
    setLedger(l);
    setReconciliation(r);
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const approveWithdrawal = async (id: string) => {
    try {
      await adminFetch(`/admin/withdrawals/${id}/approve`, { method: 'POST' });
      setMsg('Withdrawal finalized and ledger posted.');
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Approval failed');
    }
  };

  const rejectWithdrawal = async (id: string) => {
    const reason = prompt('Reason for rejection:', 'Verification check');
    if (!reason) return;
    try {
      await adminFetch(`/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setMsg('Withdrawal rejected and funds returned to available wallet.');
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Rejection failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-white">Financial Management &amp; Reconciliation</h1>
        <button onClick={() => void load()} className="icz-btn-primary text-xs px-4 py-2">
          Run Reconciliation Check
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      {reconciliation && (
        <div className="icz-light-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="font-semibold text-[#1E2B43]">Ledger Status</div>
            <div
              className={`font-black text-base mt-0.5 ${
                reconciliation.isBalanced ? 'text-[#059669]' : 'text-red-600'
              }`}
            >
              {reconciliation.isBalanced ? '100% BALANCED' : 'UNBALANCED'}
            </div>
          </div>
          <div>
            <div className="font-semibold text-[#1E2B43]">Total Debits</div>
            <div className="font-black text-[#101C35] text-sm mt-0.5 tabular-nums">
              {formatMoney(reconciliation.totalDebitsKobo, 'USD')}
            </div>
          </div>
          <div>
            <div className="font-semibold text-[#1E2B43]">Total Credits</div>
            <div className="font-black text-[#101C35] text-sm mt-0.5 tabular-nums">
              {formatMoney(reconciliation.totalCreditsKobo, 'USD')}
            </div>
          </div>
          <div>
            <div className="font-semibold text-[#1E2B43]">Entries / Wallets Verified</div>
            <div className="font-black text-[#101C35] text-sm mt-0.5 tabular-nums">
              {reconciliation.ledgerEntriesCount} entries · {reconciliation.walletsChecked} wallets
            </div>
          </div>
        </div>
      )}

      <div className="icz-card p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-white">Withdrawal Requests</h2>
        <div className="space-y-2 text-xs">
          {withdrawals.map((w) => (
            <div
              key={w.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2D3F61] bg-[#101C35] p-3"
            >
              <div>
                <div className="font-mono font-bold text-white">{w.reference}</div>
                <div className="text-slate-300">
                  {w.user.email} · {w.bankName} ({w.accountNumber})
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-[#FFB020] tabular-nums">
                  {formatMoney(w.amountKobo, w.currency || 'USD')}
                </span>
                <span className="text-slate-200 font-semibold">{w.status}</span>
                {w.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => void approveWithdrawal(w.id)}
                      className="icz-btn-primary text-xs px-3 py-1"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => void rejectWithdrawal(w.id)}
                      className="rounded-lg bg-red-500/20 px-3 py-1 font-bold text-red-200"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="icz-card p-5 space-y-2.5 text-xs">
          <h2 className="text-sm font-extrabold text-white">Recent Demo Deposits</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {deposits.map((d) => (
              <div
                key={d.id}
                className="flex justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3"
              >
                <div>
                  <div className="font-mono font-bold text-white">{d.reference}</div>
                  <div className="text-slate-300">{d.user.email} · {d.providerCode}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-[#00E676] tabular-nums">
                    {formatMoney(d.amountKobo, d.currency || 'USD')}
                  </div>
                  <div className="text-slate-300">{d.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="icz-card p-5 space-y-2.5 text-xs">
          <h2 className="text-sm font-extrabold text-white">Double-Entry Ledger Transactions</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {ledger.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 space-y-1.5"
              >
                <div className="flex justify-between font-bold">
                  <span className="font-mono text-[#00E676]">{tx.reference}</span>
                  <span className="text-slate-200">{tx.type}</span>
                </div>
                <div className="text-slate-300">{tx.description}</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tx.entries.map((e) => (
                    <span
                      key={e.id}
                      className="rounded-md border border-[#2D3F61] bg-[#0B1427] px-2 py-0.5 text-[10px] text-slate-200"
                    >
                      {e.direction} {e.account.code}: {formatMoney(e.amountKobo, 'USD')}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
