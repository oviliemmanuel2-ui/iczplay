import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  ADMIN_PERMISSIONS,
  AdminPermissionCode,
  AdminRoleCode,
  CASINO_ORIGINALS_SPEC,
  DEFAULT_INTERNATIONAL_COUNTRIES,
  DEFAULT_MARKET_TEMPLATES,
  INTERNATIONAL_PAYMENT_METHODS,
  INTERNATIONAL_SPORTS_CATALOG,
  SUPPORTED_CURRENCIES,
} from '@iczplay/shared';

const prisma = new PrismaClient();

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

  // 1. System Settings, International Countries & Currencies
  const settings: Array<{ key: string; value: string; description: string }> = [
    { key: 'DEMO_MODE', value: 'true', description: 'Platform operates in virtual demo mode pending jurisdictional licenses' },
    { key: 'REAL_MONEY_ENABLED', value: 'false', description: 'Real-money betting & payment gate (must remain false until licensed)' },
    { key: 'LIVE_SIMULATION_ENABLED', value: 'false', description: 'Live simulated feed ticker (disabled in production; real providers used)' },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  for (const c of DEFAULT_INTERNATIONAL_COUNTRIES) {
    await prisma.country.upsert({
      where: { isoCode: c.isoCode },
      update: {
        name: c.name,
        region: c.region,
        defaultCurrency: c.defaultCurrency,
        defaultTimezone: c.defaultTimezone,
        defaultLanguage: c.defaultLanguage,
        minAge: c.minAge,
      },
      create: {
        isoCode: c.isoCode,
        name: c.name,
        region: c.region,
        defaultCurrency: c.defaultCurrency,
        defaultTimezone: c.defaultTimezone,
        defaultLanguage: c.defaultLanguage,
        minAge: c.minAge,
        bettingStatus: c.bettingStatus,
        realMoneyAllowed: c.realMoneyAllowed,
        isActive: true,
        regulatoryNote: c.regulatoryNote,
      },
    });
  }

  for (const cur of Object.values(SUPPORTED_CURRENCIES)) {
    await prisma.currency.upsert({
      where: { code: cur.code },
      update: {
        symbol: cur.symbol,
        name: cur.name,
        decimals: cur.decimals,
        locale: cur.locale,
      },
      create: {
        code: cur.code,
        symbol: cur.symbol,
        name: cur.name,
        decimals: cur.decimals,
        locale: cur.locale,
        rateToUsdScaled6: BigInt(cur.rateToUsdScaled6),
        minStakeMinor: BigInt(cur.minStakeMinor),
        maxStakeMinor: BigInt(cur.maxStakeMinor),
        maxPayoutMinor: BigInt(cur.maxPayoutMinor),
        minDepositMinor: BigInt(cur.minDepositMinor),
        maxWithdrawalMinor: BigInt(cur.maxWithdrawalMinor),
        isActive: true,
      },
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

  const dataSources = [
    {
      code: 'SPORTRADAR_UOF',
      name: 'Sportradar Unified Odds Feed (UOF AMQP + REST)',
      priority: 1,
      role: 'PRIMARY',
      supportsWebSocket: true,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      realMoneyLicensed: true,
      isActive: Boolean(process.env.SPORTRADAR_UOF_ACCESS_TOKEN && process.env.SPORTRADAR_UOF_BOOKMAKER_ID),
      config: JSON.stringify({
        requiredEnvVars: ['SPORTRADAR_UOF_ACCESS_TOKEN', 'SPORTRADAR_UOF_BOOKMAKER_ID', 'SPORTRADAR_UOF_ENV'],
        docs: 'https://developer.sportradar.com/',
      }),
    },
    {
      code: 'GENIUS_SPORTS',
      name: 'Genius Sports / Betgenius (OAuth2 Fixtures & Ably Push)',
      priority: 2,
      role: 'SECONDARY',
      supportsWebSocket: true,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      realMoneyLicensed: true,
      isActive: Boolean(
        process.env.GENIUS_SPORTS_CLIENT_ID &&
          process.env.GENIUS_SPORTS_CLIENT_SECRET &&
          process.env.GENIUS_SPORTS_API_KEY,
      ),
      config: JSON.stringify({
        requiredEnvVars: [
          'GENIUS_SPORTS_CLIENT_ID',
          'GENIUS_SPORTS_CLIENT_SECRET',
          'GENIUS_SPORTS_API_KEY',
          'GENIUS_SPORTS_AUTH_URL',
          'GENIUS_SPORTS_API_BASE_URL',
        ],
        docs: 'https://developer.geniussports.com/',
      }),
    },
    {
      code: 'THE_ODDS_API',
      name: 'The Odds API v4 (Global Bookmakers, Props & Historical)',
      priority: 3,
      role: 'AGGREGATOR',
      supportsWebSocket: false,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      realMoneyLicensed: false,
      isActive: Boolean(process.env.THE_ODDS_API_KEY),
      config: JSON.stringify({
        requiredEnvVars: ['THE_ODDS_API_KEY', 'THE_ODDS_API_EXTENDED_MARKETS'],
        docs: 'https://the-odds-api.com/liveapi/guides/v4/',
      }),
    },
    {
      code: 'API_SPORTS',
      name: 'API-Sports (Live Football Fixtures, Clocks & NPFL)',
      priority: 4,
      role: 'SUPPLEMENTAL',
      supportsWebSocket: false,
      supportsLiveOdds: true,
      supportsPlayerProps: false,
      realMoneyLicensed: false,
      isActive: Boolean(process.env.API_SPORTS_KEY),
      config: JSON.stringify({
        requiredEnvVars: ['API_SPORTS_KEY'],
        docs: 'https://www.api-sports.io/documentation/football/v3',
      }),
    },
    {
      code: 'ESPN_LIVE_FEED',
      name: 'ESPN Live International Scoreboard (Public Fallback)',
      priority: 5,
      role: 'FALLBACK',
      supportsWebSocket: false,
      supportsLiveOdds: true,
      supportsPlayerProps: false,
      realMoneyLicensed: false,
      isActive: process.env.ESPN_FEED_ENABLED !== 'false',
      config: JSON.stringify({
        requiredEnvVars: ['ESPN_FEED_ENABLED'],
        docs: 'https://site.api.espn.com/',
      }),
    },
  ];

  for (const ds of dataSources) {
    await prisma.sportsDataSource.upsert({
      where: { code: ds.code },
      update: {
        name: ds.name,
        priority: ds.priority,
        role: ds.role,
        supportsWebSocket: ds.supportsWebSocket,
        supportsLiveOdds: ds.supportsLiveOdds,
        supportsPlayerProps: ds.supportsPlayerProps,
        realMoneyLicensed: ds.realMoneyLicensed,
        isActive: ds.isActive,
        config: ds.config,
      },
      create: ds,
    });
  }

  // 5b. Betting Market Category Templates
  for (const tpl of DEFAULT_MARKET_TEMPLATES) {
    await prisma.marketTemplateConfig.upsert({
      where: { marketType: tpl.marketType },
      update: {
        label: tpl.label,
        category: tpl.category,
        sportSlugsJson: JSON.stringify(tpl.sportSlugs),
        displayOrder: tpl.displayOrder,
      },
      create: {
        marketType: tpl.marketType,
        label: tpl.label,
        category: tpl.category,
        sportSlugsJson: JSON.stringify(tpl.sportSlugs),
        isEnabled: tpl.isEnabled,
        allowPreMatch: tpl.allowPreMatch,
        allowLive: tpl.allowLive,
        allowBetBuilder: tpl.allowBetBuilder,
        allowCashOut: tpl.allowCashOut,
        displayOrder: tpl.displayOrder,
      },
    });
  }

  // 6. All 20 International Sports
  const sportMap: Record<string, string> = {};
  for (const sp of INTERNATIONAL_SPORTS_CATALOG) {
    const rec = await prisma.sport.upsert({
      where: { slug: sp.slug },
      update: {
        name: sp.name,
        icon: sp.icon,
        displayOrder: sp.displayOrder,
        isEsports: Boolean(sp.isEsports),
      },
      create: {
        slug: sp.slug,
        name: sp.name,
        icon: sp.icon,
        displayOrder: sp.displayOrder,
        isEsports: Boolean(sp.isEsports),
      },
    });
    sportMap[sp.slug] = rec.id;
  }

  // 7. International Competitions Catalog
  const compData = [
    { slug: 'english-premier-league', sport: 'football', name: 'English Premier League', country: 'England', region: 'EUROPE', externalKey: 'soccer_epl', isFeatured: true },
    { slug: 'english-championship', sport: 'football', name: 'English Championship', country: 'England', region: 'EUROPE', externalKey: 'soccer_efl_champ', isFeatured: false },
    { slug: 'la-liga', sport: 'football', name: 'Spanish La Liga', country: 'Spain', region: 'EUROPE', externalKey: 'soccer_spain_la_liga', isFeatured: true },
    { slug: 'uefa-champions-league', sport: 'football', name: 'UEFA Champions League', country: 'Europe', region: 'EUROPE', externalKey: 'soccer_uefa_champs_league', isFeatured: true },
    { slug: 'uefa-europa-league', sport: 'football', name: 'UEFA Europa League', country: 'Europe', region: 'EUROPE', externalKey: 'soccer_uefa_europa_league', isFeatured: false },
    { slug: 'serie-a', sport: 'football', name: 'Italian Serie A', country: 'Italy', region: 'EUROPE', externalKey: 'soccer_italy_serie_a', isFeatured: true },
    { slug: 'bundesliga', sport: 'football', name: 'German Bundesliga', country: 'Germany', region: 'EUROPE', externalKey: 'soccer_germany_bundesliga', isFeatured: true },
    { slug: 'ligue-1', sport: 'football', name: 'French Ligue 1', country: 'France', region: 'EUROPE', externalKey: 'soccer_france_ligue_one', isFeatured: false },
    { slug: 'primeira-liga', sport: 'football', name: 'Portuguese Primeira Liga', country: 'Portugal', region: 'EUROPE', externalKey: 'soccer_portugal_primeira_liga', isFeatured: false },
    { slug: 'npfl', sport: 'football', name: 'Nigeria Premier Football League', country: 'Nigeria', region: 'AFRICA', externalKey: 'apisports:399', isFeatured: false },
    { slug: 'mls', sport: 'football', name: 'MLS', country: 'United States', region: 'NORTH_AMERICA', externalKey: 'soccer_usa_mls', isFeatured: false },
    { slug: 'brazil-serie-a', sport: 'football', name: 'Brazilian Serie A', country: 'Brazil', region: 'SOUTH_AMERICA', externalKey: 'soccer_brazil_campeonato', isFeatured: false },
    { slug: 'argentina-primera-division', sport: 'football', name: 'Argentine Primera División', country: 'Argentina', region: 'SOUTH_AMERICA', externalKey: 'soccer_argentina_primera_division', isFeatured: false },
    { slug: 'nba', sport: 'basketball', name: 'NBA', country: 'USA', region: 'NORTH_AMERICA', externalKey: 'basketball_nba', isFeatured: true },
    { slug: 'wnba', sport: 'basketball', name: 'WNBA', country: 'USA', region: 'NORTH_AMERICA', externalKey: 'basketball_wnba', isFeatured: false },
    { slug: 'euroleague', sport: 'basketball', name: 'EuroLeague', country: 'Europe', region: 'EUROPE', externalKey: 'basketball_euroleague', isFeatured: true },
    { slug: 'atp-tour', sport: 'tennis', name: 'ATP Tour', country: 'International', region: 'GLOBAL', externalKey: 'tennis_atp', isFeatured: true },
    { slug: 'wta-tour', sport: 'tennis', name: 'WTA Tour', country: 'International', region: 'GLOBAL', externalKey: 'tennis_wta', isFeatured: false },
    { slug: 'icc-t20-international', sport: 'cricket', name: 'International Cricket T20', country: 'International', region: 'GLOBAL', externalKey: 'cricket_international_t20', isFeatured: false },
    { slug: 'rugby-six-nations', sport: 'rugby', name: 'Rugby Union Internationals', country: 'International', region: 'EUROPE', externalKey: 'rugbyunion_six_nations', isFeatured: false },
    { slug: 'mlb', sport: 'baseball', name: 'MLB', country: 'USA', region: 'NORTH_AMERICA', externalKey: 'baseball_mlb', isFeatured: false },
    { slug: 'nhl', sport: 'ice-hockey', name: 'NHL', country: 'USA / Canada', region: 'NORTH_AMERICA', externalKey: 'icehockey_nhl', isFeatured: false },
    { slug: 'nfl', sport: 'american-football', name: 'NFL', country: 'USA', region: 'NORTH_AMERICA', externalKey: 'americanfootball_nfl', isFeatured: true },
    { slug: 'ufc-mma', sport: 'mma', name: 'UFC / International MMA', country: 'International', region: 'GLOBAL', externalKey: 'mma_mixed_martial_arts', isFeatured: false },
    { slug: 'world-boxing', sport: 'boxing', name: 'World Boxing Championship', country: 'International', region: 'GLOBAL', externalKey: 'boxing_boxing', isFeatured: false },
  ];
  const compMap: Record<string, string> = {};
  for (const c of compData) {
    const rec = await prisma.competition.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        country: c.country,
        region: c.region,
        externalKey: c.externalKey,
        isFeatured: c.isFeatured,
      },
      create: {
        slug: c.slug,
        sportId: sportMap[c.sport],
        name: c.name,
        country: c.country,
        region: c.region,
        externalKey: c.externalKey,
        isFeatured: c.isFeatured,
      },
    });
    compMap[c.slug] = rec.id;
  }

  // 8-9. Non-Production Sample Fixtures (strictly skipped in production; production uses real external providers)
  const now = Date.now();
  const min = (m: number) => new Date(now + m * 60 * 1000);
  const hr = (h: number) => new Date(now + h * 3600 * 1000);

  const shouldSeedDemoFixtures =
    process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_FIXTURES === 'true';

  if (shouldSeedDemoFixtures) {
    const teamNames = [
      ['Arsenal', 'ARS', 'England'],
      ['Chelsea', 'CHE', 'England'],
      ['Liverpool', 'LIV', 'England'],
      ['Manchester City', 'MCI', 'England'],
      ['Real Madrid', 'RMA', 'Spain'],
      ['Barcelona', 'BAR', 'Spain'],
      ['Los Angeles Lakers', 'LAL', 'USA'],
      ['Boston Celtics', 'BOS', 'USA'],
      ['Carlos Alcaraz', 'ALC', 'Spain'],
      ['Jannik Sinner', 'SIN', 'Italy'],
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

    const demoEvents = [
      {
        ref: 'demo-evt-epl-1',
        sport: 'football',
        comp: 'english-premier-league',
        home: 'Arsenal',
        away: 'Chelsea',
        start: hr(3),
        status: 'UPCOMING',
        odds: { h: 185, d: 345, a: 410 },
      },
      {
        ref: 'demo-evt-nba-1',
        sport: 'basketball',
        comp: 'nba',
        home: 'Los Angeles Lakers',
        away: 'Boston Celtics',
        start: hr(6),
        status: 'UPCOMING',
        line: '224.5',
        hOdds: 205,
        aOdds: 180,
      },
    ];

    for (const e of demoEvents) {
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
          isFeatured: true,
          isSimulated: true,
          providerCode: 'ICZPLAY_DEMO_FEED',
        },
      });
      if (e.sport === 'football' && e.odds) {
        await ensureFootballMarkets(evt.id, e.home, e.away, e.odds, e.status);
      } else {
        await ensureTwoWayMarkets(evt.id, e.home, e.away, e.line ?? '2.5', e.hOdds ?? 185, e.aOdds ?? 195);
      }
    }
    void min;
  }

  // 10. International Promotions
  const promos = [
    {
      code: 'ICZPLAY100',
      title: 'Welcome Demo Sportsbook Bonus',
      description: 'Claim virtual demo bonus funds to explore international markets and accumulator slips.',
      type: 'WELCOME_BONUS',
      bonusAmountKobo: 5000n,
      minDepositKobo: 0n,
      wageringMult: 1,
      endsAt: hr(24 * 90),
      terms: 'Demo Mode only. Virtual bonus funds credited via double-entry promotional ledger.',
    },
    {
      code: 'ACCABOOST',
      title: 'International Accumulator Boost',
      description: 'Claim free demo stake boost for multi-leg accumulators of 3+ international selections.',
      type: 'ACCA_BOOST',
      bonusAmountKobo: 2500n,
      minDepositKobo: 1000n,
      wageringMult: 1,
      endsAt: hr(24 * 60),
      terms: 'Demo Mode only. Applies to Football, Basketball & Tennis accumulator slips.',
    },
  ];

  for (const p of promos) {
    await prisma.promotion.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  // 11. International Demo Customer Account (player@iczplay.com / Player@ICZ2026!)
  const existingPlayer = await prisma.user.findUnique({ where: { email: 'player@iczplay.com' } });
  if (!existingPlayer) {
    const playerHash = await bcrypt.hash('Player@ICZ2026!', 10);
    const player = await prisma.user.create({
      data: {
        email: 'player@iczplay.com',
        phone: '+447700900123',
        passwordHash: playerHash,
        fullName: 'Alex Mercer',
        dateOfBirth: new Date('1995-05-15T00:00:00Z'),
        status: 'ACTIVE',
        emailVerified: true,
        phoneVerified: true,
        referralCode: 'ICZ-GLOBAL01',
        profile: {
          create: {
            city: 'London',
            state: 'Greater London',
            country: 'GB',
            currency: 'USD',
            timezone: 'Europe/London',
            language: 'en',
          },
        },
        wallet: {
          create: {
            currency: 'USD',
            availableBalanceKobo: 50000n, // $500.00 demo
            totalDepositedKobo: 50000n,
          },
        },
        verifications: {
          create: {
            documentType: 'PASSPORT',
            documentNumber: 'P987654321',
            fullNameOnDoc: 'Alex Mercer',
            dateOfBirth: new Date('1995-05-15T00:00:00Z'),
            status: 'VERIFIED',
            reviewedBy: 'SYSTEM_SEED',
            reviewedAt: new Date(),
          },
        },
        bankAccounts: {
          create: {
            bankName: 'International Clearing Bank (Demo)',
            bankCode: 'INTL01',
            accountNumber: '0123456789',
            accountName: 'ALEX MERCER',
            isVerified: true,
            isPrimary: true,
          },
        },
        rgLimit: {
          create: {
            dailyDepositLimitKobo: 500000n,
            dailyStakeLimitKobo: 250000n,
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
        currency: 'USD',
        balanceKobo: 50000n,
      },
    });

    await prisma.ledgerAccount.create({
      data: {
        code: `USER_RESERVED:${player.id}`,
        name: `User Reserved Wallet (${player.email})`,
        accountType: 'LIABILITY',
        userId: player.id,
        currency: 'USD',
        balanceKobo: 0n,
      },
    });

    const clearingAcc = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { code: 'SYS_DEMO_CASH_CLEARING' },
    });

    await prisma.ledgerAccount.update({
      where: { id: clearingAcc.id },
      data: { balanceKobo: { increment: 50000n } },
    });

    const depositRef = 'DEP-SEED-0001';
    const ledgerTx = await prisma.ledgerTransaction.create({
      data: {
        reference: `LTX-${depositRef}`,
        type: 'DEMO_DEPOSIT',
        description: 'Initial Demo Sandbox Deposit ($500.00)',
        isDemo: true,
        entries: {
          create: [
            { accountId: clearingAcc.id, direction: 'DEBIT', amountKobo: 50000n },
            { accountId: availAcc.id, direction: 'CREDIT', amountKobo: 50000n },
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
        amountKobo: 50000n,
        currency: 'USD',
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
        title: 'Welcome to ICZPLAY International Demo Sportsbook',
        message: 'Your demo account is verified and funded with $500.00 in virtual demo funds.',
      },
    });
  }

  // 12. International Payment Method Configurations
  for (const pm of INTERNATIONAL_PAYMENT_METHODS) {
    await prisma.paymentMethodConfig.upsert({
      where: { code: pm.code },
      update: {
        name: pm.name,
        category: pm.category,
        providerCode: pm.providerCode,
        allowedCountriesJson: JSON.stringify(pm.allowedCountries),
        blockedCountriesJson: JSON.stringify(pm.blockedCountries),
        currenciesJson: JSON.stringify(pm.currencies),
        feeBps: pm.feeBps,
        minAmountMinor: BigInt(pm.minAmountMinor),
        maxAmountMinor: BigInt(pm.maxAmountMinor),
        requiresCryptoLicense: pm.requiresCryptoLicense,
        isDemoSupported: pm.isDemoSupported,
      },
      create: {
        code: pm.code,
        name: pm.name,
        category: pm.category,
        providerCode: pm.providerCode,
        allowedCountriesJson: JSON.stringify(pm.allowedCountries),
        blockedCountriesJson: JSON.stringify(pm.blockedCountries),
        currenciesJson: JSON.stringify(pm.currencies),
        feeBps: pm.feeBps,
        minAmountMinor: BigInt(pm.minAmountMinor),
        maxAmountMinor: BigInt(pm.maxAmountMinor),
        requiresCryptoLicense: pm.requiresCryptoLicense,
        isDemoSupported: pm.isDemoSupported,
        isActive: true,
      },
    });
  }

  // 13. Casino Providers & ICZPLAY Originals Registry (Pending Licensed RNG Certification)
  const aggregatorProvider = await prisma.casinoProvider.upsert({
    where: { code: 'LICENSED_AGGREGATOR_PENDING' },
    update: {},
    create: {
      code: 'LICENSED_AGGREGATOR_PENDING',
      name: 'Licensed International Casino Aggregator (Awaiting Credentials)',
      adapterType: 'SEAMLESS_AGGREGATOR',
      isLicensed: false,
      isActive: false,
      status: 'PROVIDER_PENDING',
      jurisdictionsJson: JSON.stringify([]),
    },
  });

  const originalsProvider = await prisma.casinoProvider.upsert({
    where: { code: 'ICZPLAY_ORIGINALS_ENGINE' },
    update: {},
    create: {
      code: 'ICZPLAY_ORIGINALS_ENGINE',
      name: 'ICZPLAY Provably Fair Originals (Awaiting Certified RNG Audit)',
      adapterType: 'PROVABLY_FAIR_ORIGINALS',
      isLicensed: false,
      isActive: false,
      status: 'PROVIDER_PENDING',
      jurisdictionsJson: JSON.stringify([]),
    },
  });

  void aggregatorProvider;

  for (const orig of CASINO_ORIGINALS_SPEC) {
    await prisma.casinoGame.upsert({
      where: { slug: orig.slug },
      update: {
        name: orig.name,
        category: orig.category,
        rtpBps: orig.rtpBps,
        volatility: orig.volatility,
      },
      create: {
        providerId: originalsProvider.id,
        externalGameId: orig.slug,
        slug: orig.slug,
        name: orig.name,
        category: orig.category,
        rtpBps: orig.rtpBps,
        volatility: orig.volatility,
        isOriginal: true,
        isFeatured: true,
        isActive: true,
        supportsDemo: false,
        tagsJson: JSON.stringify([orig.provablyFairAlgorithm, 'ORIGINALS']),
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
