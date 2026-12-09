'use client';

import React from 'react';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { LocaleProvider } from '@/contexts/LocaleContext';
import { SocketProvider } from '@/contexts/SocketContext';
import { BetSlipProvider } from '@/contexts/BetSlipContext';
import { DemoModeBanner } from './DemoModeBanner';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import { Footer } from './Footer';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <LocaleProvider>
          <SocketProvider>
            <BetSlipProvider>
              <div className="min-h-screen flex flex-col bg-[#101C35] text-white">
                <DemoModeBanner />
                <Header />
                <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6">{children}</main>
                <Footer />
                <MobileBottomNav />
              </div>
            </BetSlipProvider>
          </SocketProvider>
        </LocaleProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
