'use client';

import React, { useEffect, useState } from 'react';
import { Gift, Users, CheckCircle2, Crown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError } from '@/services/api';
import {
  claimPromotion,
  fetchPromotions,
  fetchReferrals,
  PromotionItem,
} from '@/services/promotions';

export default function PromotionsPage() {
  const { user, refreshUser } = useAuth();
  const { formatAmount } = useLocale();
  const { pushToast } = useToast();
  const [promos, setPromos] = useState<PromotionItem[]>([]);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [referrals, setReferrals] = useState<{
    referralCode: string;
    referrals: Array<{ id: string; bonusKobo: number; status: string; referredUser: { fullName: string } }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchPromotions();
      setPromos(list);
      if (user) {
        const refs = await fetchReferrals();
        setReferrals(refs);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const handleClaim = async (code: string) => {
    if (!user) {
      pushToast('Sign In Required', 'Please log in to claim demo promotions.', 'info');
      return;
    }
    try {
      await claimPromotion(code);
      await refreshUser();
      await load();
      pushToast('Bonus Credited!', `Promo ${code} credited to your demo wallet.`, 'success');
    } catch (err) {
      pushToast('Claim Failed', err instanceof ApiError ? err.message : 'Unable to claim', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="icz-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#FFB020]/35">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-3 py-1 text-[11px] font-bold text-[#FFB020] mb-2">
            <Crown className="h-3.5 w-3.5" /> VIP REWARDS &amp; PROMOTIONS
          </div>
          <h1 className="text-2xl font-black text-white">Promotions &amp; Referral Bonuses</h1>
          <p className="text-xs text-slate-300 mt-1">
            Claim virtual demo bonuses backed by ICZPLAY double-entry promotional ledger accounts.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (promoCodeInput.trim()) void handleClaim(promoCodeInput.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={promoCodeInput}
            onChange={(e) => setPromoCodeInput(e.target.value)}
            placeholder="Enter promo code (e.g. ICZPLAY100)"
            className="icz-input text-xs w-56"
          />
          <button type="submit" className="icz-btn-primary text-xs px-4 py-2 shrink-0">
            Apply Code
          </button>
        </form>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#1E2B43] animate-pulse border border-[#2D3F61]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {promos.map((p) => (
            <div
              key={p.id}
              className="icz-card p-5 flex flex-col justify-between gap-4 hover:border-[#FFB020]/50 transition"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-3 py-0.5 text-[11px] font-bold text-[#FFB020]">
                    <Gift className="h-3.5 w-3.5" /> {p.type}
                  </span>
                  <span className="rounded-lg bg-[#101C35] border border-[#2D3F61] px-2.5 py-1 font-mono text-xs font-bold text-[#FFB020]">
                    {p.code}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-white">{p.title}</h2>
                <p className="text-xs text-slate-200 leading-relaxed">{p.description}</p>
                <p className="text-[11px] text-slate-400">{p.terms}</p>
              </div>

              <div className="flex items-center justify-between pt-3.5 border-t border-[#2D3F61]">
                <div>
                  <span className="text-[11px] text-slate-300">Bonus Value: </span>
                  <span className="text-base font-black text-[#00E676] tabular-nums">
                    {formatAmount(p.bonusAmountKobo, user?.wallet?.currency)}
                  </span>
                </div>
                {p.claimed ? (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#00E676]">
                    <CheckCircle2 className="h-4 w-4" /> Claimed
                  </span>
                ) : (
                  <button
                    onClick={() => void handleClaim(p.code)}
                    className="icz-btn-primary text-xs px-4 py-2"
                  >
                    Claim Bonus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {referrals && (
        <div className="icz-card p-5 space-y-3 border-[#FFB020]/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-[#FFB020]" /> VIP Refer &amp; Earn Program
            </h3>
            <span className="rounded-xl bg-[#101C35] border border-[#FFB020]/40 px-3.5 py-1.5 text-xs font-mono font-bold text-[#FFB020]">
              Your Code: {referrals.referralCode}
            </span>
          </div>
          {referrals.referrals.length === 0 ? (
            <p className="text-xs text-slate-300">
              Share your referral code with friends when they register on ICZPLAY.
            </p>
          ) : (
            <div className="space-y-2">
              {referrals.referrals.map((r) => (
                <div
                  key={r.id}
                  className="flex justify-between text-xs bg-[#101C35] border border-[#2D3F61] p-3 rounded-xl"
                >
                  <span className="text-white font-semibold">{r.referredUser.fullName}</span>
                  <span className="text-[#00E676] font-extrabold">
                    {formatAmount(r.bonusKobo, user?.wallet?.currency)} ({r.status})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
