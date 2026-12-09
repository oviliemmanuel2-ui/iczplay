import { spawnSync } from 'node:child_process';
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
const forceGenerate = args.has('--force');

const schemaRelPath = 'prisma/schema.prisma';
const schemaAbsPath = path.resolve(apiDir, schemaRelPath);
const generatedClientDir = path.resolve(rootDir, 'node_modules/.prisma/client');
const generatedSchemaPath = path.resolve(generatedClientDir, 'schema.prisma');
const generatedTypesPath = path.resolve(generatedClientDir, 'index.d.ts');
const generatedIndexPath = path.resolve(generatedClientDir, 'index.js');
const windowsEnginePath = path.resolve(generatedClientDir, 'query_engine-windows.dll.node');

const normalizeSchema = (text) => text.replace(/\s+/g, ' ').trim();

if (!forceGenerate && fs.existsSync(generatedSchemaPath) && fs.existsSync(generatedTypesPath)) {
  const targetSchema = normalizeSchema(fs.readFileSync(schemaAbsPath, 'utf8'));
  const currentSchema = normalizeSchema(fs.readFileSync(generatedSchemaPath, 'utf8'));
  if (targetSchema === currentSchema) {
    console.log(`[iczplay/api] Prisma Client is already up to date for ${schemaRelPath} (mysql)`);
    process.exit(0);
  }
}

const prismaCliPath = require.resolve('prisma/build/index.js', { paths: [apiDir] });

console.log(`[iczplay/api] Generating Prisma Client using ${schemaRelPath} (mysql)`);

const result = spawnSync(process.execPath, [prismaCliPath, 'generate', `--schema=${schemaAbsPath}`], {
  cwd: apiDir,
  env: process.env,
  encoding: 'utf8',
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.status !== 0) {
  const combinedOutput = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  const isWindowsDllRenameLock =
    process.platform === 'win32' &&
    combinedOutput.includes('EPERM') &&
    combinedOutput.includes('query_engine-windows.dll.node') &&
    fs.existsSync(windowsEnginePath) &&
    fs.existsSync(generatedTypesPath) &&
    fs.existsSync(generatedIndexPath) &&
    fs.readFileSync(generatedIndexPath, 'utf8').includes('"activeProvider": "mysql"');

  if (isWindowsDllRenameLock) {
    for (const file of fs.readdirSync(generatedClientDir)) {
      if (file.startsWith('query_engine-windows.dll.node.tmp')) {
        try {
          fs.unlinkSync(path.join(generatedClientDir, file));
        } catch {
          // Best-effort cleanup of locked temp engine copy
        }
      }
    }
    fs.copyFileSync(schemaAbsPath, generatedSchemaPath);
    console.warn(
      '[iczplay/api] Notice: MySQL Prisma Client JS & TypeScript types generated; reused existing Prisma query_engine-windows.dll.node locked by Windows.',
    );
    process.exit(0);
  }

  process.exit(result.status ?? 1);
}
