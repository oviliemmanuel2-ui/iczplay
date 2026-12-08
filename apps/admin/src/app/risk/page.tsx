'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/services/adminApi';

interface RiskAlert {
  id: string;
  alertType: string;
  severity: string;
  description: string;
  status: string;
  resolution?: string;
  user?: { email: string; fullName: string } | null;
  createdAt: string;
}

export default function AdminRiskPage() {
  const [alerts, setAlerts] = useState<RiskAlert[]>([]);

  const load = async () => {
    const data = await adminFetch<RiskAlert[]>('/admin/risk-alerts');
    setAlerts(data);
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const resolve = async (id: string, status: string) => {
    const resolution = prompt('Resolution note:', 'Reviewed by Risk Management') || 'Reviewed';
    await adminFetch(`/admin/risk-alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolution }),
    });
    await load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">Risk &amp; Fraud Monitoring</h1>
      <div className="space-y-3 text-xs">
        {alerts.length === 0 ? (
          <div className="icz-card p-6 text-slate-300">No risk alerts triggered.</div>
        ) : (
          alerts.map((a) => (
            <div
              key={a.id}
              className="icz-card p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="font-bold text-white">
                  {a.alertType} · <span className="text-[#FFB020]">{a.severity}</span> · {a.status}
                </div>
                <div className="text-slate-200 mt-0.5">{a.description}</div>
                {a.user && <div className="text-slate-400">Customer: {a.user.email}</div>}
              </div>
              {a.status === 'OPEN' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => void resolve(a.id, 'RESOLVED')}
                    className="icz-btn-primary text-xs px-3 py-1.5"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => void resolve(a.id, 'DISMISSED')}
                    className="rounded-xl border border-[#2D3F61] bg-[#101C35] px-3 py-1.5 text-slate-200"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
