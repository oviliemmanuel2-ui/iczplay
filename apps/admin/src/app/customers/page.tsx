'use client';

import React, { useEffect, useState } from 'react';
import { formatMoney } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface CustomerRow {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  status: string;
  kycStatus: string;
  betsCount: number;
  wallet: { currency?: string; availableBalanceKobo: number; reservedBalanceKobo: number } | null;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const list = await adminFetch<CustomerRow[]>(`/admin/customers${qs}`);
    setCustomers(list);
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const changeStatus = async (id: string, status: string) => {
    const reason = prompt(`Reason for setting status to ${status}:`, 'Compliance review');
    if (!reason) return;
    try {
      await adminFetch(`/admin/customers/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      });
      setMsg(`Updated customer status to ${status}`);
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Update failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-white">Customer Management</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="icz-input text-xs w-56"
          />
          <button className="icz-btn-primary text-xs px-4 py-2">Search</button>
        </form>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      <div className="icz-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#101C35] text-slate-300 border-b border-[#2D3F61]">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">KYC</th>
              <th className="px-4 py-3">Bets</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2D3F61]">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-[#273856]/40">
                <td className="px-4 py-3">
                  <div className="font-bold text-white">{c.fullName}</div>
                  <div className="text-slate-300">{c.email} · {c.phone}</div>
                </td>
                <td className="px-4 py-3 font-extrabold text-[#00E676]">{c.status}</td>
                <td className="px-4 py-3 text-slate-200">{c.kycStatus}</td>
                <td className="px-4 py-3 tabular-nums">{c.betsCount}</td>
                <td className="px-4 py-3 tabular-nums font-bold text-white">
                  {formatMoney(c.wallet?.availableBalanceKobo ?? 0, c.wallet?.currency || 'USD')}
                </td>
                <td className="px-4 py-3 tabular-nums font-bold text-[#FFB020]">
                  {formatMoney(c.wallet?.reservedBalanceKobo ?? 0, c.wallet?.currency || 'USD')}
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  <button
                    onClick={() => void changeStatus(c.id, 'ACTIVE')}
                    className="rounded-lg bg-[#00E676]/20 px-2.5 py-1 font-bold text-[#00E676] hover:bg-[#00E676]/30"
                  >
                    Activate
                  </button>
                  <button
                    onClick={() => void changeStatus(c.id, 'RESTRICTED')}
                    className="rounded-lg bg-[#FFB020]/20 px-2.5 py-1 font-bold text-[#FFB020] hover:bg-[#FFB020]/30"
                  >
                    Restrict
                  </button>
                  <button
                    onClick={() => void changeStatus(c.id, 'SUSPENDED')}
                    className="rounded-lg bg-red-500/20 px-2.5 py-1 font-bold text-red-300 hover:bg-red-500/30"
                  >
                    Suspend
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
