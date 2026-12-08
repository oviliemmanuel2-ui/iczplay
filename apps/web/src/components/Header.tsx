'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Menu,
  X,
  Wallet,
  User,
  LogOut,
  Wifi,
  WifiOff,
  CheckCheck,
} from 'lucide-react';
import { formatNGN } from '@iczplay/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/account';
import { IczPlayLogo } from './IczPlayLogo';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/sports', label: 'Sports' },
  { href: '/live', label: 'Live', live: true },
  { href: '/football', label: 'Football' },
  { href: '/basketball', label: 'Basketball' },
  { href: '/matches', label: 'Upcoming' },
  { href: '/promotions', label: 'Promotions', vip: true },
  { href: '/my-bets', label: 'My Bets' },
  { href: '/wallet', label: 'Wallet' },
  { href: '/account', label: 'Account' },
];

export function Header() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; message: string; isRead: boolean; createdAt: string }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    void fetchNotifications()
      .then((res) => {
        setNotifications(res.items);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
  }, [user, notifOpen]);

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2D3F61] bg-[#101C35]/95 backdrop-blur-md shadow-lg shadow-black/20">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 gap-4">
        <div className="flex items-center gap-5">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden rounded-xl border border-[#2D3F61] bg-[#1E2B43] p-2 text-white hover:border-[#00E676]/60 transition"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="shrink-0">
            <IczPlayLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-150 ${
                    active
                      ? 'bg-[#00E676]/15 text-[#00E676] shadow-inner'
                      : 'text-slate-200 hover:bg-[#1E2B43] hover:text-white'
                  }`}
                >
                  {item.live && <span className="h-2 w-2 rounded-full bg-[#FF4D6D] animate-pulse" />}
                  {item.vip && !active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FFB020]" />
                  )}
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#00E676]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            title={connected ? 'Live odds feed connected' : 'Reconnecting live feed'}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2D3F61] bg-[#1E2B43] px-3 py-1 text-[11px] font-semibold text-slate-200"
          >
            {connected ? (
              <Wifi className="h-3.5 w-3.5 text-[#00E676]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[#FFB020]" />
            )}
            <span>{connected ? 'LIVE FEED' : 'SYNCING'}</span>
          </span>

          {user ? (
            <>
              <Link
                href="/wallet"
                className="flex items-center gap-2 rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#00E676] hover:border-[#00E676] hover:bg-[#273856] transition tabular-nums shadow-sm"
              >
                <Wallet className="h-4 w-4 text-[#00E676]" />
                <span>{formatNGN(user.wallet?.availableBalanceKobo ?? 0)}</span>
              </Link>

              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-xl border border-[#2D3F61] bg-[#1E2B43] p-2.5 text-white hover:border-[#00E676]/60 transition"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#FFB020] text-[10px] font-extrabold text-[#101C35]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#2D3F61] bg-[#1E2B43] shadow-2xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[#2D3F61] bg-[#101C35] px-4 py-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-white">
                        Notifications
                      </span>
                      <button
                        onClick={handleMarkAll}
                        className="flex items-center gap-1 text-xs font-semibold text-[#00E676] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#2D3F61]">
                      {notifications.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-300">No notifications yet.</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => handleMarkRead(n.id)}
                            className={`w-full text-left p-3.5 hover:bg-[#273856] transition ${
                              n.isRead ? 'opacity-65' : 'bg-[#00E676]/10'
                            }`}
                          >
                            <div className="text-xs font-bold text-white">{n.title}</div>
                            <div className="text-[11px] text-slate-300 mt-0.5">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/account"
                className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#2D3F61] bg-[#1E2B43] px-3 py-2 text-xs font-semibold text-white hover:border-[#00E676]/60 transition"
              >
                <User className="h-3.5 w-3.5 text-[#00E676]" />
                <span className="max-w-[100px] truncate">{user.fullName.split(' ')[0]}</span>
              </Link>

              <button
                onClick={() => void logout()}
                className="rounded-xl border border-[#2D3F61] bg-[#1E2B43] p-2.5 text-slate-300 hover:border-red-400/60 hover:text-red-300 transition"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-xl border border-[#2D3F61] bg-[#1E2B43] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:border-[#00E676]/60 hover:bg-[#273856] transition"
              >
                Log In
              </Link>
              <Link
                href="/auth/register"
                className="icz-btn-primary text-xs sm:text-sm px-4 py-2"
              >
                Join Now
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav className="lg:hidden border-t border-[#2D3F61] bg-[#0B1427] px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`block rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                pathname === item.href
                  ? 'bg-[#00E676]/15 text-[#00E676]'
                  : 'text-slate-200 hover:bg-[#1E2B43] hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/support"
            onClick={() => setMobileMenuOpen(false)}
            className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#1E2B43] hover:text-white"
          >
            Support &amp; FAQ
          </Link>
        </nav>
      )}
    </header>
  );
}
