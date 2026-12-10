'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  FileCheck2,
  Trophy,
  Receipt,
  Wallet,
  ShieldAlert,
  Gift,
  MessageSquare,
  UserCog,
  ScrollText,
  Settings,
  LogOut,
  ExternalLink,
  Globe2,
  Gamepad2,
} from 'lucide-react';
import { AdminAuthProvider, useAdminAuth } from '@/contexts/AdminAuthContext';
import { WEB_URL } from '@/services/adminApi';

const MENU = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/international', label: 'International & Feeds', icon: Globe2 },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/kyc', label: 'KYC Queue', icon: FileCheck2 },
  { href: '/sports', label: 'Sports & Odds', icon: Trophy },
  { href: '/casino', label: 'Casino & Providers', icon: Gamepad2 },
  { href: '/bets', label: 'Bets & Settlements', icon: Receipt },
  { href: '/finance', label: 'Finance & Ledger', icon: Wallet },
  { href: '/risk', label: 'Risk Management', icon: ShieldAlert },
  { href: '/promotions', label: 'Promotions', icon: Gift },
  { href: '/support', label: 'Support Tickets', icon: MessageSquare },
  { href: '/team', label: 'Team & RBAC', icon: UserCog },
  { href: '/audit', label: 'Audit Logs', icon: ScrollText },
  { href: '/settings', label: 'System Settings', icon: Settings },
];

function InnerAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, loading, logout } = useAdminAuth();

  useEffect(() => {
    if (!loading && !admin && pathname !== '/login') {
      router.replace('/login');
    }
  }, [loading, admin, pathname, router]);

  if (pathname === '/login') {
    return (
      <div className="min-h-screen bg-[#101C35] text-white">
        <div className="bg-[#0B1427] border-b border-[#2D3F61] px-4 py-1.5 text-center text-xs text-slate-200">
          <span className="inline-block rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FFB020] mr-2">
            Demo Mode
          </span>
          <strong>ICZPLAY ADMIN:</strong> Virtual balances &amp; sandbox operations pending regulatory approvals.
        </div>
        {children}
      </div>
    );
  }

  if (loading || !admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#101C35] text-slate-300 text-sm">
        Loading ICZPLAY Admin Console...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#101C35] text-white">
      <div className="bg-[#0B1427] border-b border-[#2D3F61] px-4 py-1.5 text-center text-xs text-slate-200">
        <span className="inline-block rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FFB020] mr-2">
          Demo Mode
        </span>
        <strong>ICZPLAY ADMIN:</strong> Real-money transactions disabled. All actions are RBAC-checked and audit-logged.
      </div>

      <div className="flex flex-1">
        <aside className="w-64 shrink-0 border-r border-[#2D3F61] bg-[#0B1427] flex flex-col justify-between p-4">
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2.5 font-black text-lg">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#00E676] to-[#00B85C] text-[#101C35] text-xs font-black shadow-brand-glow">
                  IZ
                </span>
                <span>
                  ICZ<span className="text-[#00E676]">ADMIN</span>
                </span>
              </div>
              <div className="mt-3 rounded-xl bg-[#1E2B43] border border-[#2D3F61] p-3 text-xs">
                <div className="font-bold text-white truncate">{admin.fullName}</div>
                <div className="text-[11px] text-[#00E676] font-bold mt-0.5">{admin.role.name}</div>
              </div>
            </div>

            <nav className="space-y-1">
              {MENU.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#00E676]/15 text-[#00E676] font-bold border-l-2 border-[#00E676]'
                        : 'text-slate-200 hover:bg-[#1E2B43] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2 pt-4 border-t border-[#2D3F61]">
            <a
              href={WEB_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#2D3F61] bg-[#1E2B43] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-[#00E676]/60 transition"
            >
              <span>Sportsbook Site</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#00E676]" />
            </a>
            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold text-red-300 hover:bg-red-500/15 transition"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <InnerAdminShell>{children}</InnerAdminShell>
    </AdminAuthProvider>
  );
}
