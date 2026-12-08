'use client';

import React, { useEffect, useState } from 'react';
import { HelpCircle, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError } from '@/services/api';
import { createTicket, fetchFaq, fetchTickets, replyTicket } from '@/services/promotions';

export default function SupportPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [faq, setFaq] = useState<Array<{ id: string; category: string; question: string; answer: string }>>([]);
  const [tickets, setTickets] = useState<
    Array<{
      id: string;
      reference: string;
      category: string;
      subject: string;
      status: string;
      messages: Array<{ id: string; senderType: string; senderName: string; body: string; createdAt: string }>;
    }>
  >([]);

  const [category, setCategory] = useState('GENERAL');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  useEffect(() => {
    void fetchFaq().then(setFaq).catch(() => {});
  }, []);

  const loadTickets = async () => {
    if (!user) return;
    const list = await fetchTickets();
    setTickets(list);
  };

  useEffect(() => {
    void loadTickets();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTicket({ category, subject, message });
      setSubject('');
      setMessage('');
      pushToast('Ticket Created', 'ICZPLAY Support has received your request.', 'success');
      await loadTickets();
    } catch (err) {
      pushToast('Error', err instanceof ApiError ? err.message : 'Failed', 'error');
    }
  };

  const handleReply = async (ticketId: string) => {
    const body = replyText[ticketId]?.trim();
    if (!body) return;
    await replyTicket(ticketId, body);
    setReplyText((p) => ({ ...p, [ticketId]: '' }));
    await loadTickets();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white">ICZPLAY Customer Support</h1>
        <p className="text-xs text-slate-300">
          FAQ Knowledge Base, complaint resolution, payment disputes, and bet settlement inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 icz-light-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-black text-[#101C35] flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#059669]" /> Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {faq.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-[#D8E1EC] bg-white p-4 space-y-1.5 shadow-sm"
              >
                <div className="text-[11px] font-extrabold text-[#D97706] uppercase tracking-wider">
                  {f.category}
                </div>
                <div className="text-sm font-extrabold text-[#101C35]">{f.question}</div>
                <p className="text-xs text-[#1E2B43] leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          {user ? (
            <>
              <form onSubmit={handleCreate} className="icz-card p-5 space-y-3.5">
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#00E676]" /> Open Support Ticket
                </h2>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="icz-input text-xs"
                >
                  <option value="GENERAL">General Inquiry</option>
                  <option value="PAYMENT_DISPUTE">Deposit / Withdrawal Dispute</option>
                  <option value="BET_DISPUTE">Bet Settlement Dispute</option>
                  <option value="KYC">KYC Verification</option>
                  <option value="RESPONSIBLE_GAMBLING">Responsible Gambling Help</option>
                </select>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject"
                  className="icz-input text-xs"
                />
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or ticket details..."
                  className="icz-input text-xs"
                />
                <button type="submit" className="icz-btn-primary text-xs px-5 py-2.5">
                  Submit Ticket
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-white">Your Tickets</h3>
                {tickets.map((t) => (
                  <div key={t.id} className="icz-card p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#00E676]">{t.reference}</span>
                      <span className="rounded-lg bg-[#101C35] border border-[#2D3F61] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {t.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{t.subject}</div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {t.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl p-3 text-xs ${
                            m.senderType === 'ADMIN'
                              ? 'bg-[#00E676]/15 border border-[#00E676]/40'
                              : 'bg-[#101C35] border border-[#2D3F61]'
                          }`}
                        >
                          <div className="font-bold text-white">{m.senderName}</div>
                          <div className="text-slate-200 mt-0.5">{m.body}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyText[t.id] || ''}
                        onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
                        placeholder="Write a reply..."
                        className="icz-input text-xs flex-1 py-2"
                      />
                      <button
                        onClick={() => void handleReply(t.id)}
                        className="icz-btn-secondary text-xs px-3.5 py-2"
                      >
                        <Send className="h-3.5 w-3.5" /> Send
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="icz-card p-6 text-xs text-slate-300">
              Sign in to open or track support tickets.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
