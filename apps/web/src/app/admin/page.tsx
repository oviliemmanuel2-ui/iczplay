import Link from 'next/link';
import { Shield } from 'lucide-react';
import { ADMIN_URL } from '@/services/api';

export default function AdminPortalRedirectPage() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="icz-card p-8 text-center space-y-4">
        <Shield className="h-12 w-12 text-[#00E676] mx-auto" />
        <h1 className="text-xl font-black text-white">ICZPLAY Administrative Dashboard</h1>
        <p className="text-xs text-slate-300 leading-relaxed">
          Per ICZPLAY architectural separation, ICZPLAY Admin operates as a dedicated administrative application communicating with ICZPLAY Core via RBAC-protected administrative APIs.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <a href={ADMIN_URL} className="icz-btn-primary text-sm px-5 py-2.5">
            Open ICZPLAY Admin →
          </a>
          <Link href="/" className="icz-btn-secondary text-sm px-4 py-2.5">
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
