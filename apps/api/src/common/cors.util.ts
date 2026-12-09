import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const DEFAULT_PROD_ORIGINS = [
  'https://iczplay.vercel.app',
  'https://iczplay-web.vercel.app',
  'https://iczplay-admin.vercel.app',
];

const DEFAULT_DEV_ORIGINS = ['http://localhost:3000', 'http://localhost:3002'];

const ICZPLAY_VERCEL_PREVIEW_REGEX = /^https:\/\/iczplay(?:-[a-z0-9-]+)?\.vercel\.app$/i;

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function getAllowedCorsOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const configured = env.CORS_ORIGINS;
  if (configured && configured.trim().length > 0) {
    const parsed = configured
      .split(',')
      .map(normalizeOrigin)
      .filter((entry) => entry.length > 0 && entry !== '*');

    if (parsed.length > 0) {
      return Array.from(new Set(parsed));
    }
  }

  const isProdOrVercel = env.NODE_ENV === 'production' || env.VERCEL === '1';
  return isProdOrVercel ? [...DEFAULT_PROD_ORIGINS] : [...DEFAULT_DEV_ORIGINS];
}

export function isOriginAllowed(
  origin: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);
  const allowedOrigins = getAllowedCorsOrigins(env);
  if (allowedOrigins.includes(normalized)) {
    return true;
  }

  if (env.CORS_ALLOW_VERCEL_PREVIEWS === 'true' && ICZPLAY_VERCEL_PREVIEW_REGEX.test(normalized)) {
    return true;
  }

  return false;
}

export function buildHttpCorsOptions(env: NodeJS.ProcessEnv = process.env): CorsOptions {
  return {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, env)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin not allowed by CORS: ${origin ?? 'unknown'}`), false);
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Idempotency-Key',
      'X-Requested-With',
      'Accept',
    ],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 86400,
  };
}
