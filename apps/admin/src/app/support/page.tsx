'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/services/adminApi';

interface AdminTicket {
  id: string;
  reference: string;
  category: string;
  subject: string;
  status: string;
  user: { email: string; fullName: string };
  messages: Array<{ id: string; senderType: string; senderName: string; body: string }>;
}

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const load = async () => {
    setTickets(await adminFetch<AdminTicket[]>('/admin/support/tickets'));
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const reply = async (id: string, status = 'IN_PROGRESS') => {
    const body = replyMap[id]?.trim();
    if (!body) return;
    await adminFetch(`/admin/support/tickets/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ body, status }),
    });
    setReplyMap((p) => ({ ...p, [id]: '' }));
    await load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">Customer Support Desk</h1>
      <div className="space-y-3 text-xs">
        {tickets.length === 0 ? (
          <div className="icz-card p-6 text-slate-300">No support tickets open.</div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="icz-card p-4 space-y-2.5">
              <div className="flex justify-between">
                <span className="font-mono font-bold text-[#00E676]">{t.reference}</span>
                <span className="text-slate-200 font-semibold">{t.status} · {t.category}</span>
              </div>
              <div className="text-sm font-extrabold text-white">{t.subject}</div>
              <div className="text-slate-300">Customer: {t.user.fullName} ({t.user.email})</div>
              <div className="space-y-1.5">
                {t.messages.map((m) => (
                  <div key={m.id} className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-2.5">
                    <span className="font-bold text-white">{m.senderName}: </span>
                    <span className="text-slate-200">{m.body}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={replyMap[t.id] || ''}
                  onChange={(e) => setReplyMap((p) => ({ ...p, [t.id]: e.target.value }))}
                  placeholder="Write staff response..."
                  className="icz-input flex-1"
                />
                <button
                  onClick={() => void reply(t.id, 'IN_PROGRESS')}
                  className="icz-btn-primary text-xs px-3.5 py-1.5"
                >
                  Reply
                </button>
                <button
                  onClick={() => void reply(t.id, 'RESOLVED')}
                  className="rounded-xl bg-[#FFB020] px-3.5 py-1.5 font-extrabold text-[#101C35]"
                >
                  Reply &amp; Resolve
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
