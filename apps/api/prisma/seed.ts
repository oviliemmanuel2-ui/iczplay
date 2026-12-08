import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  ADMIN_PERMISSIONS,
  AdminPermissionCode,
  AdminRoleCode,
} from '@iczplay/shared';

const seedDbUrl = process.env.DATABASE_URL || '';
const seedPostgresUrl = process.env.POSTGRES_URL;
const prisma = new PrismaClient(
  seedDbUrl.startsWith('prisma+postgres://') && seedPostgresUrl
    ? { datasources: { db: { url: seedPostgresUrl } } }
    : undefined,
);

const VALID_PERMISSION_CODES: ReadonlySet<string> = new Set<string>(
  Object.values(ADMIN_PERMISSIONS),
);

function isValidPermissionCode(value: unknown): value is AdminPermissionCode {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    VALID_PERMISSION_CODES.has(value)
  );
}

async function ensureFootballMarkets(
  eventId: string,
  homeName: string,
  awayName: string,
  oddsProfile: { h: number; d: number; a: number },
  status: string,
) {
  const existing = await prisma.market.count({ where: { eventId } });
  if (existing > 0) return;

  const isClosed = status === 'FINISHED' || status === 'CANCELLED';
  const mStatus = isClosed ? 'CLOSED' : 'OPEN';
  const sStatus = isClosed ? 'SUSPENDED' : 'ACTIVE';

  // 1. 1X2 (Main)
  await prisma.market.create({
    data: {
      eventId,
      type: '1X2',
      name: 'Match Result (1X2)',
      status: mStatus,
      isMain: true,
      selections: {
        create: [
          { code: 'HOME', name: homeName, oddsScaled: oddsProfile.h, status: sStatus },
          { code: 'DRAW', name: 'Draw', oddsScaled: oddsProfile.d, status: sStatus },
          { code: 'AWAY', name: awayName, oddsScaled: oddsProfile.a, status: sStatus },
        ],
      },
    },
  });

  // 2. Over/Under 2.5 Goals
  await prisma.market.create({
    data: {
      eventId,
      type: 'OVER_UNDER',
      name: 'Total Goals (Over/Under 2.5)',
      line: '2.5',
      status: mStatus,
      isMain: true,
      selections: {
        create: [
          { code: 'OVER', name: 'Over 2.5 Goals', oddsScaled: 185, status: sStatus },
          { code: 'UNDER', name: 'Under 2.5 Goals', oddsScaled: 195, status: sStatus },
        ],
      },
    },
  });

  // 3. Both Teams to Score
  await prisma.market.create({
    data: {
      eventId,
      type: 'BTTS',
      name: 'Both Teams to Score',
      status: mStatus,
      isMain: true,
      selections: {
        create: [
          { code: 'YES', name: 'Yes', oddsScaled: 175, status: sStatus },
          { code: 'NO', name: 'No', oddsScaled: 205, status: sStatus },
        ],
      },
    },
  });

  // 4. Double Chance
  await prisma.market.create({
    data: {
      eventId,
      type: 'DOUBLE_CHANCE',
      name: 'Double Chance',
      status: mStatus,
      selections: {
        create: [
          { code: '1X', name: `${homeName} or Draw`, oddsScaled: 128, status: sStatus },
          { code: '12', name: `${homeName} or ${awayName}`, oddsScaled: 132, status: sStatus },
          { code: 'X2', name: `Draw or ${awayName}`, oddsScaled: 155, status: sStatus },
        ],
      },
    },
  });

  // 5. Draw No Bet
  await prisma.market.create({
    data: {
      eventId,
      type: 'DRAW_NO_BET',
      name: 'Draw No Bet',
      status: mStatus,
      selections: {
        create: [
          { code: 'HOME', name: `${homeName} (DNB)`, oddsScaled: Math.max(120, Math.round(oddsProfile.h * 0.72)), status: sStatus },
          { code: 'AWAY', name: `${awayName} (DNB)`, oddsScaled: Math.max(120, Math.round(oddsProfile.a * 0.74)), status: sStatus },
        ],
      },
    },
  });

  // 6. Half-Time Result
  await prisma.market.create({
    data: {
      eventId,
      type: 'HALF_TIME_RESULT',
      name: 'Half-Time Result',
      status: mStatus,
      selections: {
        create: [
          { code: 'HOME', name: `${homeName} (HT)`, oddsScaled: 240, status: sStatus },
          { code: 'DRAW', name: 'Draw (HT)', oddsScaled: 215, status: sStatus },
          { code: 'AWAY', name: `${awayName} (HT)`, oddsScaled: 360, status: sStatus },
        ],
      },
    },
  });

  // 7. Correct Score
  await prisma.market.create({
    data: {
      eventId,
      type: 'CORRECT_SCORE',
      name: 'Correct Score',
      status: mStatus,
      selections: {
        create: [
          { code: '1-0', name: '1 - 0', oddsScaled: 650, status: sStatus },
          { code: '2-0', name: '2 - 0', oddsScaled: 800, status: sStatus },
          { code: '2-1', name: '2 - 1', oddsScaled: 850, status: sStatus },
          { code: '1-1', name: '1 - 1', oddsScaled: 620, status: sStatus },
          { code: '0-0', name: '0 - 0', oddsScaled: 950, status: sStatus },
          { code: '0-1', name: '0 - 1', oddsScaled: 1100, status: sStatus },
        ],
      },
    },
  });

  // 8. Asian Handicap (-1.5)
  await prisma.market.create({
    data: {
      eventId,
      type: 'ASIAN_HANDICAP',
      name: 'Asian Handicap (-1.5 / +1.5)',
      line: '-1.5',
      status: mStatus,
      selections: {
        create: [
          { code: 'HOME_-1.5', name: `${homeName} -1.5`, oddsScaled: 275, status: sStatus },
          { code: 'AWAY_+1.5', name: `${awayName} +1.5`, oddsScaled: 145, status: sStatus },
        ],
      },
    },
  });

  // 9. Total Corners (Over/Under 9.5)
  await prisma.market.create({
    data: {
      eventId,
      type: 'TOTAL_CORNERS',
      name: 'Total Corners (Over/Under 9.5)',
      line: '9.5',
      status: mStatus,
      selections: {
        create: [
          { code: 'OVER', name: 'Over 9.5 Corners', oddsScaled: 190, status: sStatus },
          { code: 'UNDER', name: 'Under 9.5 Corners', oddsScaled: 190, status: sStatus },
        ],
      },
    },
  });

  // 10. Total Cards (Over/Under 3.5)
  await prisma.market.create({
    data: {
      eventId,
      type: 'TOTAL_CARDS',
      name: 'Total Cards (Over/Under 3.5)',
      line: '3.5',
      status: mStatus,
      selections: {
        create: [
          { code: 'OVER', name: 'Over 3.5 Cards', oddsScaled: 180, status: sStatus },
          { code: 'UNDER', name: 'Under 3.5 Cards', oddsScaled: 200, status: sStatus },
        ],
      },
    },
  });
}

async function ensureTwoWayMarkets(
  eventId: string,
  homeName: string,
  awayName: string,
  line: string,
  hOdds: number,
  aOdds: number,
) {
  const existing = await prisma.market.count({ where: { eventId } });
  if (existing > 0) return;

  await prisma.market.create({
    data: {
      eventId,
      type: 'MONEYLINE',
      name: 'Match Winner (Moneyline)',
      status: 'OPEN',
      isMain: true,
      selections: {
        create: [
          { code: 'HOME', name: homeName, oddsScaled: hOdds, status: 'ACTIVE' },
          { code: 'AWAY', name: awayName, oddsScaled: aOdds, status: 'ACTIVE' },
        ],
      },
    },
  });

  await prisma.market.create({
    data: {
      eventId,
      type: 'OVER_UNDER',
      name: `Total Points/Games (O/U ${line})`,
      line,
      status: 'OPEN',
      isMain: true,
      selections: {
        create: [
          { code: 'OVER', name: `Over ${line}`, oddsScaled: 190, status: 'ACTIVE' },
          { code: 'UNDER', name: `Under ${line}`, oddsScaled: 190, status: 'ACTIVE' },
        ],
      },
    },
  });

  await prisma.market.create({
    data: {
      eventId,
      type: 'POINT_SPREAD',
      name: 'Handicap / Point Spread (-3.5 / +3.5)',
      line: '-3.5',
      status: 'OPEN',
      selections: {
        create: [
          { code: 'HOME_-3.5', name: `${homeName} -3.5`, oddsScaled: 205, status: 'ACTIVE' },
          { code: 'AWAY_+3.5', name: `${awayName} +3.5`, oddsScaled: 175, status: 'ACTIVE' },
        ],
      },
    },
  });
}

async function main() {
  console.log('Seeding ICZPLAY independent sportsbook database...');

  // 1. System Settings
  const settings: Array<{ key: string; value: string; description: string }> = [
    { key: 'DEMO_MODE', value: 'true', description: 'Platform operates in virtual demo mode pending licenses' },
    { key: 'REAL_MONEY_ENABLED', value: 'false', description: 'Real-money betting & payment gate (must remain false until licensed)' },
    { key: 'LIVE_SIMULATION_ENABLED', value: 'true', description: 'Live odds and clock feed ticker for demo sportsbook' },
    { key: 'MIN_STAKE_KOBO', value: '10000', description: 'Minimum stake in kobo (₦100)' },
    { key: 'MAX_STAKE_KOBO', value: '500000000', description: 'Maximum stake in kobo (₦5,000,000)' },
    { key: 'MAX_PAYOUT_KOBO', value: '5000000000', description: 'Maximum potential payout in kobo (₦50,000,000)' },
    { key: 'MAX_WITHDRAWAL_KOBO', value: '200000000', description: 'Maximum single withdrawal in kobo (₦2,000,000)' },
    { key: 'MIN_DEPOSIT_KOBO', value: '50000', description: 'Minimum deposit in kobo (₦500)' },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 2. Permissions & 7 Admin Roles
  const rawPermissionCodes: readonly unknown[] = Object.values(ADMIN_PERMISSIONS);
  const allPermissionCodes: AdminPermissionCode[] = [];
  const permRecords: Record<string, string> = {};
  for (const rawCode of rawPermissionCodes) {
    if (!isValidPermissionCode(rawCode)) {
      throw new Error(`Invalid admin permission code in seed: ${String(rawCode)}`);
    }
    const code: AdminPermissionCode = rawCode;
    allPermissionCodes.push(code);
    const p = await prisma.adminPermission.upsert({
      where: { code },
      update: {},
      create: { code, description: `Permission for ${code}` },
    });
    permRecords[code] = p.id;
  }

  const roleDefs: Array<{
    code: AdminRoleCode;
    name: string;
    description: string;
    perms: string[];
  }> = [
    {
      code: AdminRoleCode.SUPER_ADMIN,
      name: 'Super Administrator',
      description: 'Full operational and system access across ICZPLAY',
      perms: allPermissionCodes,
    },
    {
      code: AdminRoleCode.OPERATIONS_MANAGER,
      name: 'Operations Manager',
      description: 'Sportsbook events, markets, odds, settlements, and customer ops',
      perms: [
        ADMIN_PERMISSIONS.CUSTOMERS_READ,
        ADMIN_PERMISSIONS.CUSTOMERS_MANAGE,
        ADMIN_PERMISSIONS.SPORTS_MANAGE,
        ADMIN_PERMISSIONS.BETS_READ,
        ADMIN_PERMISSIONS.SETTLEMENTS_OVERRIDE,
        ADMIN_PERMISSIONS.PROMOTIONS_MANAGE,
        ADMIN_PERMISSIONS.SUPPORT_MANAGE,
        ADMIN_PERMISSIONS.AUDIT_READ,
      ],
    },
    {
      code: AdminRoleCode.FINANCE_MANAGER,
      name: 'Finance Manager',
      description: 'Deposits, withdrawals approval, double-entry ledger, and reconciliation',
      perms: [
        ADMIN_PERMISSIONS.CUSTOMERS_READ,
        ADMIN_PERMISSIONS.FINANCE_READ,
        ADMIN_PERMISSIONS.FINANCE_APPROVE,
        ADMIN_PERMISSIONS.BETS_READ,
        ADMIN_PERMISSIONS.AUDIT_READ,
      ],
    },
    {
      code: AdminRoleCode.RISK_MANAGER,
      name: 'Risk Manager',
      description: 'Risk alerts, suspicious betting monitoring, limits, and overrides',
      perms: [
        ADMIN_PERMISSIONS.CUSTOMERS_READ,
        ADMIN_PERMISSIONS.CUSTOMERS_MANAGE,
        ADMIN_PERMISSIONS.BETS_READ,
        ADMIN_PERMISSIONS.SETTLEMENTS_OVERRIDE,
        ADMIN_PERMISSIONS.RISK_MANAGE,
        ADMIN_PERMISSIONS.AUDIT_READ,
      ],
    },
    {
      code: AdminRoleCode.CUSTOMER_SUPPORT,
      name: 'Customer Support',
      description: 'Customer tickets, KYC view, and account assistance',
      perms: [
        ADMIN_PERMISSIONS.CUSTOMERS_READ,
        ADMIN_PERMISSIONS.BETS_READ,
        ADMIN_PERMISSIONS.SUPPORT_MANAGE,
      ],
    },
    {
      code: AdminRoleCode.COMPLIANCE_OFFICER,
      name: 'Compliance Officer',
      description: 'KYC verification reviews, AML, responsible gambling, and audit logs',
      perms: [
        ADMIN_PERMISSIONS.CUSTOMERS_READ,
        ADMIN_PERMISSIONS.CUSTOMERS_MANAGE,
        ADMIN_PERMISSIONS.KYC_REVIEW,
        ADMIN_PERMISSIONS.RISK_MANAGE,
        ADMIN_PERMISSIONS.AUDIT_READ,
      ],
    },
    {
      code: AdminRoleCode.TECHNICAL_ADMIN,
      name: 'Technical Administrator',
      description: 'System configuration, sports feeds, employees, and audit logs',
      perms: [
        ADMIN_PERMISSIONS.SPORTS_MANAGE,
        ADMIN_PERMISSIONS.EMPLOYEES_MANAGE,
        ADMIN_PERMISSIONS.SETTINGS_MANAGE,
        ADMIN_PERMISSIONS.AUDIT_READ,
      ],
    },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.adminRole.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: { code: r.code, name: r.name, description: r.description },
    });
    roleMap[r.code] = role.id;

    for (const permCode of r.perms) {
      await prisma.adminRolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permRecords[permCode] },
        },
        update: {},
        create: { roleId: role.id, permissionId: permRecords[permCode] },
      });
    }
  }

  // 3. Seed Admin Users
  const admins = [
    {
      email: 'admin@iczplay.com',
      fullName: 'ICZPLAY Super Admin',
      pass: 'Admin@ICZ2026!',
      roleCode: AdminRoleCode.SUPER_ADMIN,
    },
    {
      email: 'ops@iczplay.com',
      fullName: 'Chinedu Okafor (Ops Manager)',
      pass: 'Ops@ICZ2026!',
      roleCode: AdminRoleCode.OPERATIONS_MANAGER,
    },
    {
      email: 'finance@iczplay.com',
      fullName: 'Amina Bello (Finance Manager)',
      pass: 'Finance@ICZ2026!',
      roleCode: AdminRoleCode.FINANCE_MANAGER,
    },
  ];

  for (const a of admins) {
    const passwordHash = await bcrypt.hash(a.pass, 10);
    await prisma.adminUser.upsert({
      where: { email: a.email },
      update: {},
      create: {
        email: a.email,
        fullName: a.fullName,
        passwordHash,
        roleId: roleMap[a.roleCode],
      },
    });
  }

  // 4. System Ledger Accounts
  const sysAccounts = [
    { code: 'SYS_DEMO_CASH_CLEARING', name: 'Demo Deposit & Withdrawal Clearing', accountType: 'ASSET' },
    { code: 'SYS_BETTING_POOL', name: 'Active Betting Liability Pool', accountType: 'LIABILITY' },
    { code: 'SYS_HOUSE_REVENUE', name: 'ICZPLAY House Gaming Revenue', accountType: 'REVENUE' },
    { code: 'SYS_PROMO_EXPENSE', name: 'Promotional Bonus Expense', accountType: 'EXPENSE' },
  ];
  for (const acc of sysAccounts) {
    await prisma.ledgerAccount.upsert({
      where: { code: acc.code },
      update: {},
      create: acc,
    });
  }

  // 5. Payment Providers & Sports Data Sources
  const providers = [
    { code: 'DEMO_GATEWAY', name: 'ICZPLAY Demo Sandbox Gateway', isDemo: true, isActive: true },
    { code: 'PAYSTACK_SANDBOX', name: 'Paystack (Sandbox / Pending Approval)', isDemo: true, isActive: true },
    { code: 'FLUTTERWAVE_SANDBOX', name: 'Flutterwave (Sandbox / Pending Approval)', isDemo: true, isActive: true },
  ];
  for (const p of providers) {
    await prisma.paymentProvider.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  await prisma.sportsDataSource.upsert({
    where: { code: 'ICZPLAY_DEMO_FEED' },
    update: {},
    create: { code: 'ICZPLAY_DEMO_FEED', name: 'ICZPLAY Proprietary Demo Feed', isActive: true, lastSyncAt: new Date() },
  });
  await prisma.sportsDataSource.upsert({
    where: { code: 'THE_ODDS_API' },
    update: {},
    create: { code: 'THE_ODDS_API', name: 'The Odds API Adapter', isActive: false },
  });

  // 6. All 9 Sports
  const sportsData = [
    { slug: 'football', name: 'Football', icon: '⚽', displayOrder: 1 },
    { slug: 'basketball', name: 'Basketball', icon: '🏀', displayOrder: 2 },
    { slug: 'tennis', name: 'Tennis', icon: '🎾', displayOrder: 3 },
    { slug: 'volleyball', name: 'Volleyball', icon: '🏐', displayOrder: 4 },
    { slug: 'baseball', name: 'Baseball', icon: '⚾', displayOrder: 5 },
    { slug: 'ice-hockey', name: 'Ice Hockey', icon: '🏒', displayOrder: 6 },
    { slug: 'american-football', name: 'American Football', icon: '🏈', displayOrder: 7 },
    { slug: 'table-tennis', name: 'Table Tennis', icon: '🏓', displayOrder: 8 },
    { slug: 'esports', name: 'Esports', icon: '🎮', displayOrder: 9 },
  ];
  const sportMap: Record<string, string> = {};
  for (const sp of sportsData) {
    const rec = await prisma.sport.upsert({
      where: { slug: sp.slug },
      update: { name: sp.name, icon: sp.icon, displayOrder: sp.displayOrder },
      create: sp,
    });
    sportMap[sp.slug] = rec.id;
  }

  // 7. Competitions (13 leagues)
  const compData = [
    { slug: 'epl', sport: 'football', name: 'English Premier League', country: 'England', isFeatured: true },
    { slug: 'ucl', sport: 'football', name: 'UEFA Champions League', country: 'Europe', isFeatured: true },
    { slug: 'laliga', sport: 'football', name: 'La Liga', country: 'Spain', isFeatured: true },
    { slug: 'npfl', sport: 'football', name: 'Nigeria Premier Football League', country: 'Nigeria', isFeatured: true },
    { slug: 'serie-a', sport: 'football', name: 'Serie A', country: 'Italy', isFeatured: false },
    { slug: 'bundesliga', sport: 'football', name: 'Bundesliga', country: 'Germany', isFeatured: false },
    { slug: 'nba', sport: 'basketball', name: 'NBA', country: 'USA', isFeatured: true },
    { slug: 'euroleague', sport: 'basketball', name: 'EuroLeague', country: 'Europe', isFeatured: false },
    { slug: 'atp-tour', sport: 'tennis', name: 'ATP Tour Masters', country: 'International', isFeatured: true },
    { slug: 'cevl', sport: 'volleyball', name: 'CEV Champions League', country: 'Europe', isFeatured: false },
    { slug: 'mlb', sport: 'baseball', name: 'MLB Regular Season', country: 'USA', isFeatured: false },
    { slug: 'nhl', sport: 'ice-hockey', name: 'NHL', country: 'USA / Canada', isFeatured: false },
    { slug: 'nfl', sport: 'american-football', name: 'NFL', country: 'USA', isFeatured: false },
    { slug: 'wtt', sport: 'table-tennis', name: 'WTT Contender', country: 'International', isFeatured: false },
    { slug: 'esl-cs2', sport: 'esports', name: 'ESL Pro League CS2', country: 'International', isFeatured: false },
  ];
  const compMap: Record<string, string> = {};
  for (const c of compData) {
    const rec = await prisma.competition.upsert({
      where: { slug: c.slug },
      update: { name: c.name, country: c.country, isFeatured: c.isFeatured },
      create: {
        slug: c.slug,
        sportId: sportMap[c.sport],
        name: c.name,
        country: c.country,
        isFeatured: c.isFeatured,
      },
    });
    compMap[c.slug] = rec.id;
  }

  // 8. Teams
  const teamNames = [
    ['Arsenal', 'ARS', 'England'],
    ['Chelsea', 'CHE', 'England'],
    ['Liverpool', 'LIV', 'England'],
    ['Manchester City', 'MCI', 'England'],
    ['Manchester United', 'MUN', 'England'],
    ['Tottenham Hotspur', 'TOT', 'England'],
    ['Real Madrid', 'RMA', 'Spain'],
    ['Barcelona', 'BAR', 'Spain'],
    ['Atletico Madrid', 'ATM', 'Spain'],
    ['Bayern Munich', 'BAY', 'Germany'],
    ['Borussia Dortmund', 'BVB', 'Germany'],
    ['Inter Milan', 'INT', 'Italy'],
    ['AC Milan', 'ACM', 'Italy'],
    ['Napoli', 'NAP', 'Italy'],
    ['Enyimba FC', 'ENY', 'Nigeria'],
    ['Remo Stars', 'REM', 'Nigeria'],
    ['Rivers United', 'RIV', 'Nigeria'],
    ['Kano Pillars', 'KAN', 'Nigeria'],
    ['Shooting Stars', '3SC', 'Nigeria'],
    ['Enugu Rangers', 'RAN', 'Nigeria'],
    ['Los Angeles Lakers', 'LAL', 'USA'],
    ['Boston Celtics', 'BOS', 'USA'],
    ['Golden State Warriors', 'GSW', 'USA'],
    ['Denver Nuggets', 'DEN', 'USA'],
    ['Real Madrid Baloncesto', 'RMB', 'Spain'],
    ['Olympiacos BC', 'OLY', 'Greece'],
    ['Carlos Alcaraz', 'ALC', 'Spain'],
    ['Jannik Sinner', 'SIN', 'Italy'],
    ['Trentino Volley', 'TRE', 'Italy'],
    ['Zaksa Kedzierzyn', 'ZAK', 'Poland'],
    ['New York Yankees', 'NYY', 'USA'],
    ['Los Angeles Dodgers', 'LAD', 'USA'],
    ['Toronto Maple Leafs', 'TOR', 'Canada'],
    ['Edmonton Oilers', 'EDM', 'Canada'],
    ['Kansas City Chiefs', 'KC', 'USA'],
    ['San Francisco 49ers', 'SF', 'USA'],
    ['Quadri Aruna', 'ARU', 'Nigeria'],
    ['Fan Zhendong', 'FAN', 'China'],
    ['Natus Vincere', 'NAVI', 'Ukraine'],
    ['FaZe Clan', 'FAZE', 'International'],
  ];

  const teamMap: Record<string, string> = {};
  for (const [name, shortName, country] of teamNames) {
    const rec = await prisma.team.upsert({
      where: { name },
      update: { shortName, country },
      create: { name, shortName, country },
    });
    teamMap[name] = rec.id;
  }

  // 9. Events (22 events with relative timestamps: 4 LIVE, 8 Today, 6 Tomorrow, 4 Upcoming)
  const now = Date.now();
  const min = (m: number) => new Date(now + m * 60 * 1000);
  const hr = (h: number) => new Date(now + h * 3600 * 1000);

  const eventsDef = [
    // 4 LIVE
    {
      ref: 'evt-live-epl-1',
      sport: 'football',
      comp: 'epl',
      home: 'Arsenal',
      away: 'Chelsea',
      start: min(-62),
      status: 'LIVE',
      homeScore: 2,
      awayScore: 1,
      htHomeScore: 1,
      htAwayScore: 1,
      matchMinute: 62,
      period: '2H',
      isFeatured: true,
      odds: { h: 180, d: 340, a: 420 },
    },
    {
      ref: 'evt-live-npfl-1',
      sport: 'football',
      comp: 'npfl',
      home: 'Enyimba FC',
      away: 'Remo Stars',
      start: min(-38),
      status: 'LIVE',
      homeScore: 1,
      awayScore: 0,
      htHomeScore: 1,
      htAwayScore: 0,
      matchMinute: 38,
      period: '1H',
      isFeatured: true,
      odds: { h: 195, d: 310, a: 390 },
    },
    {
      ref: 'evt-live-nba-1',
      sport: 'basketball',
      comp: 'nba',
      home: 'Los Angeles Lakers',
      away: 'Boston Celtics',
      start: min(-45),
      status: 'LIVE',
      homeScore: 68,
      awayScore: 71,
      matchMinute: 29,
      period: 'Q3',
      isFeatured: true,
      line: '224.5',
      hOdds: 210,
      aOdds: 175,
    },
    {
      ref: 'evt-live-atp-1',
      sport: 'tennis',
      comp: 'atp-tour',
      home: 'Carlos Alcaraz',
      away: 'Jannik Sinner',
      start: min(-55),
      status: 'LIVE',
      homeScore: 1,
      awayScore: 1,
      matchMinute: 55,
      period: 'SET3',
      isFeatured: true,
      line: '22.5',
      hOdds: 185,
      aOdds: 195,
    },

    // 8 TODAY
    {
      ref: 'evt-today-ucl-1',
      sport: 'football',
      comp: 'ucl',
      home: 'Barcelona',
      away: 'Bayern Munich',
      start: hr(2),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 200, d: 350, a: 340 },
    },
    {
      ref: 'evt-today-laliga-1',
      sport: 'football',
      comp: 'laliga',
      home: 'Real Madrid',
      away: 'Atletico Madrid',
      start: hr(3),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 150, d: 410, a: 620 },
    },
    {
      ref: 'evt-today-epl-2',
      sport: 'football',
      comp: 'epl',
      home: 'Liverpool',
      away: 'Manchester City',
      start: hr(4),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 235, d: 345, a: 285 },
    },
    {
      ref: 'evt-today-npfl-2',
      sport: 'football',
      comp: 'npfl',
      home: 'Rivers United',
      away: 'Kano Pillars',
      start: hr(1.5),
      status: 'UPCOMING',
      isFeatured: false,
      odds: { h: 172, d: 330, a: 460 },
    },
    {
      ref: 'evt-today-seriea-1',
      sport: 'football',
      comp: 'serie-a',
      home: 'Inter Milan',
      away: 'AC Milan',
      start: hr(5),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 190, d: 340, a: 390 },
    },
    {
      ref: 'evt-today-nba-2',
      sport: 'basketball',
      comp: 'nba',
      home: 'Golden State Warriors',
      away: 'Denver Nuggets',
      start: hr(6),
      status: 'UPCOMING',
      isFeatured: false,
      line: '229.5',
      hOdds: 195,
      aOdds: 185,
    },
    {
      ref: 'evt-today-tt-1',
      sport: 'table-tennis',
      comp: 'wtt',
      home: 'Quadri Aruna',
      away: 'Fan Zhendong',
      start: hr(3.5),
      status: 'UPCOMING',
      isFeatured: false,
      line: '5.5',
      hOdds: 265,
      aOdds: 145,
    },
    {
      ref: 'evt-today-esports-1',
      sport: 'esports',
      comp: 'esl-cs2',
      home: 'Natus Vincere',
      away: 'FaZe Clan',
      start: hr(4.5),
      status: 'UPCOMING',
      isFeatured: false,
      line: '2.5',
      hOdds: 178,
      aOdds: 202,
    },

    // 6 TOMORROW
    {
      ref: 'evt-tmw-epl-3',
      sport: 'football',
      comp: 'epl',
      home: 'Manchester United',
      away: 'Tottenham Hotspur',
      start: hr(24),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 225, d: 355, a: 295 },
    },
    {
      ref: 'evt-tmw-npfl-3',
      sport: 'football',
      comp: 'npfl',
      home: 'Shooting Stars',
      away: 'Enugu Rangers',
      start: hr(26),
      status: 'UPCOMING',
      isFeatured: false,
      odds: { h: 215, d: 310, a: 345 },
    },
    {
      ref: 'evt-tmw-bundes-1',
      sport: 'football',
      comp: 'bundesliga',
      home: 'Borussia Dortmund',
      away: 'Bayern Munich',
      start: hr(28),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 310, d: 375, a: 210 },
    },
    {
      ref: 'evt-tmw-euro-1',
      sport: 'basketball',
      comp: 'euroleague',
      home: 'Real Madrid Baloncesto',
      away: 'Olympiacos BC',
      start: hr(27),
      status: 'UPCOMING',
      isFeatured: false,
      line: '162.5',
      hOdds: 168,
      aOdds: 218,
    },
    {
      ref: 'evt-tmw-volley-1',
      sport: 'volleyball',
      comp: 'cevl',
      home: 'Trentino Volley',
      away: 'Zaksa Kedzierzyn',
      start: hr(29),
      status: 'UPCOMING',
      isFeatured: false,
      line: '3.5',
      hOdds: 160,
      aOdds: 230,
    },
    {
      ref: 'evt-tmw-mlb-1',
      sport: 'baseball',
      comp: 'mlb',
      home: 'New York Yankees',
      away: 'Los Angeles Dodgers',
      start: hr(30),
      status: 'UPCOMING',
      isFeatured: false,
      line: '8.5',
      hOdds: 192,
      aOdds: 188,
    },

    // 4 UPCOMING (2-4 days)
    {
      ref: 'evt-up-ucl-2',
      sport: 'football',
      comp: 'ucl',
      home: 'Arsenal',
      away: 'Real Madrid',
      start: hr(52),
      status: 'UPCOMING',
      isFeatured: true,
      odds: { h: 230, d: 335, a: 295 },
    },
    {
      ref: 'evt-up-seriea-2',
      sport: 'football',
      comp: 'serie-a',
      home: 'Napoli',
      away: 'Inter Milan',
      start: hr(56),
      status: 'UPCOMING',
      isFeatured: false,
      odds: { h: 270, d: 325, a: 255 },
    },
    {
      ref: 'evt-up-nhl-1',
      sport: 'ice-hockey',
      comp: 'nhl',
      home: 'Toronto Maple Leafs',
      away: 'Edmonton Oilers',
      start: hr(60),
      status: 'UPCOMING',
      isFeatured: false,
      line: '6.5',
      hOdds: 195,
      aOdds: 185,
    },
    {
      ref: 'evt-up-nfl-1',
      sport: 'american-football',
      comp: 'nfl',
      home: 'Kansas City Chiefs',
      away: 'San Francisco 49ers',
      start: hr(72),
      status: 'UPCOMING',
      isFeatured: true,
      line: '48.5',
      hOdds: 175,
      aOdds: 205,
    },
  ];

  for (const e of eventsDef) {
    const evt = await prisma.event.upsert({
      where: { externalRef: e.ref },
      update: {},
      create: {
        externalRef: e.ref,
        sportId: sportMap[e.sport],
        competitionId: compMap[e.comp],
        homeTeamId: teamMap[e.home],
        awayTeamId: teamMap[e.away],
        startTime: e.start,
        status: e.status,
        homeScore: e.homeScore ?? 0,
        awayScore: e.awayScore ?? 0,
        htHomeScore: e.htHomeScore ?? null,
        htAwayScore: e.htAwayScore ?? null,
        matchMinute: e.matchMinute ?? null,
        period: e.period ?? null,
        isFeatured: e.isFeatured,
        statsJson:
          e.status === 'LIVE'
            ? JSON.stringify({
                possessionHome: 54,
                possessionAway: 46,
                shotsOnTargetHome: 6,
                shotsOnTargetAway: 4,
                cornersHome: 5,
                cornersAway: 3,
              })
            : null,
      },
    });

    if (e.sport === 'football' && e.odds) {
      await ensureFootballMarkets(evt.id, e.home, e.away, e.odds, e.status);
    } else {
      await ensureTwoWayMarkets(
        evt.id,
        e.home,
        e.away,
        e.line ?? '2.5',
        e.hOdds ?? 185,
        e.aOdds ?? 195,
      );
    }
  }

  // 10. Promotions
  const promos = [
    {
      code: 'ICZPLAY100',
      title: '₦5,000 Demo Welcome Bonus',
      description: 'Claim ₦5,000 virtual bonus funds to explore the ICZPLAY sportsbook and accumulator markets.',
      type: 'WELCOME_BONUS',
      bonusAmountKobo: 500000n,
      minDepositKobo: 0n,
      wageringMult: 1,
      endsAt: hr(24 * 90),
      terms: 'Demo Mode only. Virtual bonus funds credited via double-entry promotional ledger.',
    },
    {
      code: 'ACCABOOST',
      title: 'Weekend Accumulator Boost',
      description: 'Claim ₦2,500 free demo stake for multi-leg accumulators of 3+ selections.',
      type: 'ACCA_BOOST',
      bonusAmountKobo: 250000n,
      minDepositKobo: 100000n,
      wageringMult: 1,
      endsAt: hr(24 * 60),
      terms: 'Demo Mode only. Applies to Football & Basketball accumulator slips.',
    },
    {
      code: 'CASHBACK10',
      title: '10% Weekly Cashback Demo',
      description: 'Get ₦1,500 virtual cashback credit on weekly demo betting volume.',
      type: 'CASHBACK',
      bonusAmountKobo: 150000n,
      minDepositKobo: 0n,
      wageringMult: 1,
      endsAt: hr(24 * 60),
      terms: 'Demo Mode only. One claim per customer account.',
    },
    {
      code: 'NPFLDERBY',
      title: 'NPFL Matchday Free Bet',
      description: 'Celebrate Nigerian football with ₦2,000 demo free-bet bonus.',
      type: 'FREE_BET',
      bonusAmountKobo: 200000n,
      minDepositKobo: 0n,
      wageringMult: 1,
      endsAt: hr(24 * 45),
      terms: 'Demo Mode only. Valid on all Nigeria Premier Football League fixtures.',
    },
  ];

  for (const p of promos) {
    await prisma.promotion.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  // 11. Demo Customer Account (player@iczplay.com / Player@ICZ2026!) with genuine ₦50,000 double-entry deposit
  const existingPlayer = await prisma.user.findUnique({ where: { email: 'player@iczplay.com' } });
  if (!existingPlayer) {
    const playerHash = await bcrypt.hash('Player@ICZ2026!', 10);
    const player = await prisma.user.create({
      data: {
        email: 'player@iczplay.com',
        phone: '+2348012345678',
        passwordHash: playerHash,
        fullName: 'Tunde Adeyemi',
        dateOfBirth: new Date('1995-05-15T00:00:00Z'),
        status: 'ACTIVE',
        emailVerified: true,
        phoneVerified: true,
        referralCode: 'ICZ-TUNDE01',
        profile: {
          create: {
            city: 'Lagos',
            state: 'Lagos',
            country: 'Nigeria',
            currency: 'NGN',
          },
        },
        wallet: {
          create: {
            currency: 'NGN',
            availableBalanceKobo: 5000000n, // ₦50,000.00
            totalDepositedKobo: 5000000n,
          },
        },
        verifications: {
          create: {
            documentType: 'NIN',
            documentNumber: '12345678901',
            fullNameOnDoc: 'Tunde Adeyemi',
            dateOfBirth: new Date('1995-05-15T00:00:00Z'),
            status: 'VERIFIED',
            reviewedBy: 'SYSTEM_SEED',
            reviewedAt: new Date(),
          },
        },
        bankAccounts: {
          create: {
            bankName: 'GTBank (Demo Sandbox)',
            bankCode: '058',
            accountNumber: '0123456789',
            accountName: 'TUNDE ADEYEMI',
            isVerified: true,
            isPrimary: true,
          },
        },
        rgLimit: {
          create: {
            dailyDepositLimitKobo: 50000000n,
            dailyStakeLimitKobo: 25000000n,
          },
        },
      },
    });

    const availAcc = await prisma.ledgerAccount.create({
      data: {
        code: `USER_AVAILABLE:${player.id}`,
        name: `User Available Wallet (${player.email})`,
        accountType: 'LIABILITY',
        userId: player.id,
        balanceKobo: 5000000n,
      },
    });

    await prisma.ledgerAccount.create({
      data: {
        code: `USER_RESERVED:${player.id}`,
        name: `User Reserved Wallet (${player.email})`,
        accountType: 'LIABILITY',
        userId: player.id,
        balanceKobo: 0n,
      },
    });

    const clearingAcc = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { code: 'SYS_DEMO_CASH_CLEARING' },
    });

    await prisma.ledgerAccount.update({
      where: { id: clearingAcc.id },
      data: { balanceKobo: { increment: 5000000n } },
    });

    const depositRef = 'DEP-SEED-0001';
    const ledgerTx = await prisma.ledgerTransaction.create({
      data: {
        reference: `LTX-${depositRef}`,
        type: 'DEMO_DEPOSIT',
        description: 'Initial Demo Sandbox Deposit (₦50,000.00)',
        isDemo: true,
        entries: {
          create: [
            { accountId: clearingAcc.id, direction: 'DEBIT', amountKobo: 5000000n },
            { accountId: availAcc.id, direction: 'CREDIT', amountKobo: 5000000n },
          ],
        },
      },
    });

    await prisma.deposit.create({
      data: {
        reference: depositRef,
        providerRef: 'DEMO-GW-SEED-0001',
        userId: player.id,
        providerCode: 'DEMO_GATEWAY',
        method: 'DEMO_INSTANT',
        amountKobo: 5000000n,
        status: 'COMPLETED',
        isDemo: true,
        ledgerTxId: ledgerTx.id,
        completedAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: player.id,
        category: 'DEPOSIT',
        title: 'Welcome to ICZPLAY Demo Sportsbook',
        message: 'Your demo account is verified and funded with ₦50,000.00 in virtual demo funds.',
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
