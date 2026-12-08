import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const apiDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(apiDir, '../..');
const require = createRequire(import.meta.url);

const args = new Set(process.argv.slice(2));
const forceSqlite = args.has('--sqlite');
const forcePostgres = args.has('--postgres');
const forceGenerate = args.has('--force');
const databaseUrl = process.env.DATABASE_URL || '';

const isPostgres =
  !forceSqlite &&
  (forcePostgres ||
    process.env.PRISMA_SCHEMA === 'postgresql' ||
    process.env.VERCEL === '1' ||
    databaseUrl.startsWith('postgres://') ||
    databaseUrl.startsWith('postgresql://') ||
    databaseUrl.startsWith('prisma+postgres://'));

const schemaRelPath = isPostgres
  ? 'prisma/schema.postgresql.prisma'
  : 'prisma/schema.prisma';
const schemaAbsPath = path.resolve(apiDir, schemaRelPath);
const generatedClientDir = path.resolve(rootDir, 'node_modules/.prisma/client');
const generatedSchemaPath = path.resolve(generatedClientDir, 'schema.prisma');
const generatedTypesPath = path.resolve(generatedClientDir, 'index.d.ts');

const normalizeSchema = (text) => text.replace(/\s+/g, ' ').trim();

if (!forceGenerate && fs.existsSync(generatedSchemaPath) && fs.existsSync(generatedTypesPath)) {
  const targetSchema = normalizeSchema(fs.readFileSync(schemaAbsPath, 'utf8'));
  const currentSchema = normalizeSchema(fs.readFileSync(generatedSchemaPath, 'utf8'));
  if (targetSchema === currentSchema) {
    console.log(
      `[iczplay/api] Prisma Client is already up to date for ${schemaRelPath} (${isPostgres ? 'postgresql' : 'sqlite'})`,
    );
    process.exit(0);
  }
}

const prismaCliPath = require.resolve('prisma/build/index.js', { paths: [apiDir] });

console.log(
  `[iczplay/api] Generating Prisma Client using ${schemaRelPath} (${isPostgres ? 'postgresql' : 'sqlite'})`,
);

execFileSync(process.execPath, [prismaCliPath, 'generate', `--schema=${schemaAbsPath}`], {
  cwd: apiDir,
  stdio: 'inherit',
  env: process.env,
});
