'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/services/adminApi';

interface AuditRow {
  id: string;
  actorType: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
  createdAt: string;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    void adminFetch<AuditRow[]>('/admin/audit-logs').then(setLogs).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">Immutable Audit Logs</h1>
      <div className="icz-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#101C35] text-slate-300 border-b border-[#2D3F61]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2D3F61]">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-[#273856]/40">
                <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                  {new Date(l.createdAt).toLocaleString('en-NG')}
                </td>
                <td className="px-4 py-3 text-white font-semibold">{l.actorEmail || l.actorType}</td>
                <td className="px-4 py-3 font-extrabold text-[#00E676]">{l.action}</td>
                <td className="px-4 py-3 text-slate-200">
                  {l.entityType} ({l.entityId.slice(0, 10)})
                </td>
                <td className="px-4 py-3 text-slate-300 font-mono text-[11px] max-w-md truncate">
                  {l.details || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
