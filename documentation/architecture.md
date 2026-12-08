# ICZPLAY Architecture Guide

## Overview
ICZPLAY is an independent, API-first, proprietary sportsbook platform (not a white-label solution).

## Applications & Modules
- **apps/api** (`ICZPLAY Core`): NestJS 11 modular monolith on port `4000`, REST prefix `/api/v1`, Swagger `/api/docs`, Prometheus `/api/v1/metrics`, Socket.IO WebSockets.
- **apps/web** (`ICZPLAY Website`): Next.js 15 App Router customer sportsbook on port `3000`.
- **apps/admin** (`ICZPLAY Admin`): Dedicated administrative control application on port `3002`.
- **packages/shared**: Shared TypeScript domain enums, `BigInt` kobo money arithmetic, and exact integer odds calculators.

## Financial & Betting Integrity
1. **Zero Floating-Point Math**: Money is stored as `BigInt` kobo (`1 NGN = 100 kobo`), and decimal odds as integers scaled by `100` (`1.80 -> 180`).
2. **Double-Entry Ledger**: `LedgerService` enforces `sum(DEBIT) === sum(CREDIT)` on every transaction. `BettingService` never mutates wallet balances directly; it calls `WalletService.reserveBetStake` inside `prisma.$transaction`.
3. **Idempotency & Concurrency**: Every bet requires an `idempotencyKey`, and payment webhooks validate HMAC-SHA256 signatures and prevent duplicate credits.
4. **Settlement Engine**: Deterministically evaluates 12 market types (`1X2`, `OVER_UNDER`, `BTTS`, `DOUBLE_CHANCE`, `DRAW_NO_BET`, `HALF_TIME_RESULT`, `CORRECT_SCORE`, `ASIAN_HANDICAP`, `TOTAL_CORNERS`, `TOTAL_CARDS`, `MONEYLINE`, `POINT_SPREAD`), supports multi-leg accumulators and void recalculation, and supports audited admin settlement adjustments.
