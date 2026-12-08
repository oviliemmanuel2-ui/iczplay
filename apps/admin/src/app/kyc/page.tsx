'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface KycItem {
  id: string;
  documentType: string;
  documentNumber: string;
  fullNameOnDoc: string;
  dateOfBirth: string;
  status: string;
  rejectionReason?: string;
  user: { email: string; fullName: string; phone: string };
}

export default function AdminKycPage() {
  const [items, setItems] = useState<KycItem[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const data = await adminFetch<KycItem[]>('/admin/kyc');
    setItems(data);
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const review = async (id: string, decision: 'VERIFIED' | 'REJECTED') => {
    const rejectionReason =
      decision === 'REJECTED' ? prompt('Rejection reason:', 'Document details mismatch') || 'Rejected' : undefined;
    try {
      await adminFetch(`/admin/kyc/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, rejectionReason }),
      });
      setMsg(`KYC ${decision}`);
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Failed');
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">KYC Verification Queue</h1>
      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}
      <div className="space-y-3">
        {items.map((k) => (
          <div
            key={k.id}
            className="icz-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
          >
            <div>
              <div className="font-bold text-white">
                {k.user.fullName} ({k.user.email})
              </div>
              <div className="text-slate-300 mt-0.5">
                {k.documentType}: <span className="font-mono font-bold text-[#00E676]">{k.documentNumber}</span> · Name on Doc: {k.fullNameOnDoc}
              </div>
              <div className="text-slate-400">Status: {k.status}</div>
            </div>
            {k.status === 'PENDING' && (
              <div className="flex gap-2">
                <button
                  onClick={() => void review(k.id, 'VERIFIED')}
                  className="icz-btn-primary text-xs px-3.5 py-1.5"
                >
                  Approve
                </button>
                <button
                  onClick={() => void review(k.id, 'REJECTED')}
                  className="rounded-xl bg-red-500/20 border border-red-400/40 px-3.5 py-1.5 font-bold text-red-200"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
