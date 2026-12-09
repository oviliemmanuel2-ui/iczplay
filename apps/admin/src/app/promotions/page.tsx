'use client';

import React, { useEffect, useState } from 'react';
import { formatMoney, majorToMinorUnits } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface AdminPromo {
  id: string;
  code: string;
  title: string;
  description: string;
  type: string;
  bonusAmountKobo: number;
  isActive: boolean;
  _count?: { claims: number };
}

export default function AdminPromotionsPage() {
  const [promos, setPromos] = useState<AdminPromo[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('FREE_BET');
  const [bonusNaira, setBonusNaira] = useState('2500');
  const [terms] = useState('Demo Mode only.');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setPromos(await adminFetch<AdminPromo[]>('/admin/promotions'));
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/promotions', {
        method: 'POST',
        body: JSON.stringify({
          code,
          title,
          description,
          type,
          bonusAmountKobo: majorToMinorUnits(bonusNaira, 'USD'),
          endsAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
          terms,
        }),
      });
      setCode('');
      setTitle('');
      setDescription('');
      setMsg('Promotion created');
      await load();
    } catch (err) {
      setMsg(err instanceof AdminApiError ? err.message : 'Failed');
    }
  };

  const toggle = async (id: string, isActive: boolean) => {
    await adminFetch(`/admin/promotions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-white">Promotional Campaigns</h1>
      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}

      <form
        onSubmit={createPromo}
        className="icz-card p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs items-end"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (e.g. AFCON50)"
          className="icz-input"
        />
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Campaign Title"
          className="icz-input"
        />
        <input
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="icz-input"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="icz-input"
        >
          <option value="FREE_BET">FREE_BET</option>
          <option value="WELCOME_BONUS">WELCOME_BONUS</option>
          <option value="ACCA_BOOST">ACCA_BOOST</option>
          <option value="CASHBACK">CASHBACK</option>
        </select>
        <input
          type="number"
          required
          value={bonusNaira}
          onChange={(e) => setBonusNaira(e.target.value)}
          placeholder="Bonus (USD minor units *100)"
          className="icz-input"
        />
        <button className="icz-btn-primary text-xs py-2.5">+ Create Promo</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {promos.map((p) => (
          <div key={p.id} className="icz-card p-4 flex justify-between gap-4">
            <div>
              <div className="font-mono text-[#FFB020] font-bold">{p.code} · {p.type}</div>
              <div className="text-sm font-extrabold text-white mt-0.5">{p.title}</div>
              <div className="text-slate-300 mt-1">{p.description}</div>
              <div className="text-[#00E676] font-extrabold mt-2">
                {formatMoney(p.bonusAmountKobo, 'USD')} · {p._count?.claims ?? 0} claims
              </div>
            </div>
            <button
              onClick={() => void toggle(p.id, p.isActive)}
              className={`h-fit rounded-xl px-3 py-1.5 font-extrabold ${
                p.isActive ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-[#101C35] text-slate-400'
              }`}
            >
              {p.isActive ? 'ACTIVE' : 'PAUSED'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
