'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  pushToast: (title: string, message?: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue>({ pushToast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (title: string, message?: string, variant: ToastVariant = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2.5 md:bottom-6 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition-all ${
              t.variant === 'success'
                ? 'border-[#00E676]/50 bg-[#1E2B43]/95 text-white'
                : t.variant === 'error'
                  ? 'border-[#FF4D6D]/50 bg-[#1E2B43]/95 text-white'
                  : 'border-[#FFB020]/50 bg-[#1E2B43]/95 text-white'
            }`}
          >
            {t.variant === 'success' && <CheckCircle2 className="h-5 w-5 text-[#00E676] shrink-0 mt-0.5" />}
            {t.variant === 'error' && <AlertTriangle className="h-5 w-5 text-[#FF4D6D] shrink-0 mt-0.5" />}
            {t.variant === 'info' && <Info className="h-5 w-5 text-[#FFB020] shrink-0 mt-0.5" />}
            <div className="flex-1 text-xs">
              <div className="font-bold text-sm text-white">{t.title}</div>
              {t.message && <div className="mt-0.5 text-slate-200">{t.message}</div>}
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-slate-300 hover:text-white transition"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
