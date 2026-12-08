# ICZPLAY — Independent Sportsbook Platform

**Built for the Game. Designed for the Future.**

ICZPLAY is a complete, proprietary, API-first sports betting platform built independently (not a white-label solution). Currently configured in **Demo Mode** (`DEMO_MODE=true`, `REAL_MONEY_ENABLED=false`) using virtual Naira (`₦`) balances and simulated transactions pending regulatory licensing and payment approvals.

## Monorepo Architecture

- `apps/api` — **ICZPLAY Core** (NestJS + Prisma + Socket.IO + Swagger) on port `4000`
- `apps/web` — **ICZPLAY Website** (Next.js 15 + React + Tailwind CSS) on port `3000`
- `apps/admin` — **ICZPLAY Admin** (Dedicated Admin Console) on port `3002`
- `packages/shared` — Shared domain enums, `BigInt` kobo money & exact integer odds helpers
- `infrastructure/` — Production Dockerfiles, `docker-compose.yml` (PostgreSQL + Redis), Prometheus config
- `documentation/` — Architecture and Operations guides

## Quick Start (Local Development)

> **Windows Note:** If PowerShell execution policy restricts `npm.ps1`, run commands via `cmd /c "npm ..."` or `npm.cmd`.

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Build shared package, push database schema & seed demo data:**
   ```bash
   npm run build:shared
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
3. **Start all services (in separate terminals):**
   ```bash
   npm run dev:api    # http://localhost:4000/api/v1 (Swagger: http://localhost:4000/api/docs)
   npm run dev:web    # http://localhost:3000
   npm run dev:admin  # http://localhost:3002
   ```

## Demo Credentials

- **Customer Account:** `player@iczplay.com` / `Player@ICZ2026!` (pre-funded with ₦50,000.00 virtual demo balance via double-entry ledger)
- **Super Administrator:** `admin@iczplay.com` / `Admin@ICZ2026!`
- **Operations Manager:** `ops@iczplay.com` / `Ops@ICZ2026!`
- **Finance Manager:** `finance@iczplay.com` / `Finance@ICZ2026!`

## Running Tests & Builds

```bash
npm test          # Runs unit, financial, double-entry ledger, betting, settlement & RBAC E2E tests
npm run build     # Builds shared, api, web, and admin workspaces
```
