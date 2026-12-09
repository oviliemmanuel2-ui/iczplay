import {
  buildHttpCorsOptions,
  getAllowedCorsOrigins,
  isOriginAllowed,
  normalizeOrigin,
} from '../src/common/cors.util';

describe('ICZPLAY CORS Security Policy', () => {
  test('normalizes trailing slashes and whitespace', () => {
    expect(normalizeOrigin(' https://iczplay.vercel.app/// ')).toBe('https://iczplay.vercel.app');
  });

  test('production defaults allow ICZPLAY origins and reject untrusted domains', () => {
    const prodEnv: NodeJS.ProcessEnv = { NODE_ENV: 'production' };

    expect(getAllowedCorsOrigins(prodEnv)).toEqual([
      'https://iczplay.vercel.app',
      'https://iczplay-web.vercel.app',
      'https://iczplay-admin.vercel.app',
    ]);
    expect(isOriginAllowed('https://iczplay.vercel.app', prodEnv)).toBe(true);
    expect(isOriginAllowed('https://iczplay-admin.vercel.app/', prodEnv)).toBe(true);
    expect(isOriginAllowed('https://evil.example.com', prodEnv)).toBe(false);
    expect(isOriginAllowed('https://iczplay.vercel.app.evil.com', prodEnv)).toBe(false);
  });

  test('strips wildcard entries and honors explicit CORS_ORIGINS list', () => {
    const customEnv: NodeJS.ProcessEnv = {
      NODE_ENV: 'production',
      CORS_ORIGINS: '*, https://iczplay.vercel.app/, https://custom.iczplay.ng',
    };

    expect(getAllowedCorsOrigins(customEnv)).toEqual([
      'https://iczplay.vercel.app',
      'https://custom.iczplay.ng',
    ]);
    expect(isOriginAllowed('https://iczplay.vercel.app', customEnv)).toBe(true);
    expect(isOriginAllowed('https://custom.iczplay.ng', customEnv)).toBe(true);
    expect(isOriginAllowed('https://other.example.com', customEnv)).toBe(false);
  });

  test('allows non-browser requests with missing Origin header', () => {
    const prodEnv: NodeJS.ProcessEnv = { NODE_ENV: 'production' };
    expect(isOriginAllowed(undefined, prodEnv)).toBe(true);
  });

  test('allows ICZPLAY Vercel previews only when explicitly enabled', () => {
    const withoutPreviews: NodeJS.ProcessEnv = {
      NODE_ENV: 'production',
      CORS_ALLOW_VERCEL_PREVIEWS: 'false',
    };
    const withPreviews: NodeJS.ProcessEnv = {
      NODE_ENV: 'production',
      CORS_ALLOW_VERCEL_PREVIEWS: 'true',
    };

    expect(isOriginAllowed('https://iczplay-git-main-icz.vercel.app', withoutPreviews)).toBe(false);
    expect(isOriginAllowed('https://iczplay-git-main-icz.vercel.app', withPreviews)).toBe(true);
    expect(isOriginAllowed('https://other-app.vercel.app', withPreviews)).toBe(false);
  });

  test('HTTP CORS options enable credentials and reject disallowed origins via callback', () => {
    const opts = buildHttpCorsOptions({ NODE_ENV: 'production' });
    expect(opts.credentials).toBe(true);

    const originFn = opts.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void,
    ) => void;

    originFn('https://iczplay.vercel.app', (err, allow) => {
      expect(err).toBeNull();
      expect(allow).toBe(true);
    });

    originFn('https://untrusted.example.com', (err, allow) => {
      expect(err).toBeInstanceOf(Error);
      expect(allow).toBe(false);
    });
  });
});
