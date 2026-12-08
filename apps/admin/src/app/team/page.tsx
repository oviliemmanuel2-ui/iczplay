'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch, AdminApiError } from '@/services/adminApi';

export default function AdminTeamPage() {
  const [employees, setEmployees] = useState<
    Array<{ id: string; email: string; fullName: string; isActive: boolean; role: { code: string; name: string } }>
  >([]);
  const [roles, setRoles] = useState<
    Array<{ id: string; code: string; name: string; description: string; permissions: Array<{ permission: { code: string } }> }>
  >([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState('CUSTOMER_SUPPORT');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [e, r] = await Promise.all([
      adminFetch<typeof employees>('/admin/employees'),
      adminFetch<typeof roles>('/admin/roles'),
    ]);
    setEmployees(e);
    setRoles(r);
  };

  useEffect(() => {
    void load().catch((err) => setMsg(err instanceof AdminApiError ? err.message : 'Restricted'));
  }, []);

  const create = async (ev: React.FormEvent) => {
    ev.preventDefault();
    try {
      await adminFetch('/admin/employees', {
        method: 'POST',
        body: JSON.stringify({ email, fullName, password, roleCode }),
      });
      setEmail('');
      setFullName('');
      setPassword('');
      setMsg('Employee created');
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-white">Employee &amp; RBAC Permissions</h1>
      {msg && (
        <div className="rounded-xl border border-[#FFB020]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#FFB020]">
          {msg}
        </div>
      )}

      <form
        onSubmit={create}
        className="icz-card p-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs"
      >
        <input
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full Name"
          className="icz-input"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Staff Email"
          className="icz-input"
        />
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="icz-input"
        />
        <select
          value={roleCode}
          onChange={(e) => setRoleCode(e.target.value)}
          className="icz-input"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.code}>{r.name}</option>
          ))}
        </select>
        <button className="icz-btn-primary text-xs py-2">+ Add Admin Staff</button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="icz-card p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-white">Admin Personnel</h2>
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="flex justify-between rounded-xl border border-[#2D3F61] bg-[#101C35] p-3"
            >
              <div>
                <div className="font-bold text-white">{emp.fullName}</div>
                <div className="text-slate-300">{emp.email}</div>
              </div>
              <span className="font-bold text-[#00E676]">{emp.role.name}</span>
            </div>
          ))}
        </div>

        <div className="icz-card p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold text-white">7 Administrative RBAC Roles</h2>
          {roles.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 space-y-1.5"
            >
              <div className="font-bold text-white">{r.name} ({r.code})</div>
              <div className="text-slate-300">{r.description}</div>
              <div className="flex flex-wrap gap-1 pt-1">
                {r.permissions.map((p) => (
                  <span
                    key={p.permission.code}
                    className="rounded-md border border-[#2D3F61] bg-[#0B1427] px-2 py-0.5 text-[10px] font-semibold text-[#00E676]"
                  >
                    {p.permission.code}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
