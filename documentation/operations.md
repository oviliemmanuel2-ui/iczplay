# ICZPLAY Operations & Compliance Runbook

## Demo Mode & Regulatory Gate
- `DEMO_MODE=true` and `REAL_MONEY_ENABLED=false` are enforced across backend services and system settings.
- Real-money deposit/withdrawal attempts return `403 Forbidden` until all Nigerian regulatory licenses, state gaming approvals, and payment gateway approvals are secured.

## Backup & Reconciliation
1. Run **Ledger Reconciliation** regularly via `GET /api/v1/admin/finance/reconciliation` (or in ICZPLAY Admin -> Finance & Ledger). It verifies `totalDebitsKobo === totalCreditsKobo` and compares every `Wallet` against its `LedgerAccount` entries.
2. Production PostgreSQL schema is provided in `apps/api/prisma/schema.postgresql.prisma` along with `infrastructure/docker/docker-compose.yml`.
3. Automated daily backups should snapshot PostgreSQL and retain immutable `audit_logs` and `ledger_entries`.
