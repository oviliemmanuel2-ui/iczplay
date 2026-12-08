'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface SettingItem {
  key: string;
  value: string;
  description?: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const list = await adminFetch<SettingItem[]>('/admin/settings');
    setSettings(list);
    setEdits(Object.fromEntries(list.map((s) => [s.key, s.value])));
  };

  useEffect(() => {
    void load().catch((err) => setMsg(err instanceof AdminApiError ? err.message : 'Restricted'));
  }, []);

  const save = async (key: string) => {
    try {
      await adminFetch('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ key, value: edits[key] }),
      });
      setMsg(`Updated ${key}`);
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Update failed');
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">System Configuration</h1>
      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}
      <div className="space-y-3 text-xs">
        {settings.map((s) => (
          <div
            key={s.key}
            className="icz-card p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <div className="font-mono font-bold text-white">{s.key}</div>
              <div className="text-slate-300 mt-0.5">{s.description}</div>
            </div>
            <div className="flex gap-2">
              <input
                value={edits[s.key] ?? ''}
                onChange={(e) => setEdits((p) => ({ ...p, [s.key]: e.target.value }))}
                className="icz-input font-mono w-48"
              />
              <button onClick={() => void save(s.key)} className="icz-btn-primary text-xs px-4 py-2">
                Save
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
