import EmbeddedPostgres from 'embedded-postgres';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const dataDir = path.join(rootDir, '.local-pg', 'pgdata');

const port = Number(process.env.LOCAL_PG_PORT || 54329);
const user = process.env.LOCAL_PG_USER || 'postgres';
const password = process.env.LOCAL_PG_PASSWORD || 'nagarsetu_local';
const dbName = process.env.LOCAL_PG_DB || 'nagar_setu';

async function main() {
  const command = process.argv.slice(2).join(' ');
  if (!command) {
    console.error('Usage: node scripts/database/with-local-pg.mjs "<command>"');
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user,
    password,
    port,
    persistent: true,
    initdbFlags: ['--encoding=UTF8'],
    onLog: () => {},
    onError: (err) => console.error('[pg-error]', err),
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    console.log('[local-pg] Initializing PostgreSQL cluster...');
    await pg.initialise();
  }

  console.log(`[local-pg] Starting PostgreSQL on 127.0.0.1:${port}...`);
  await pg.start();
  try {
    await pg.createDatabase(dbName);
  } catch (err) {
    if (!String(err?.message || err).includes('already exists')) throw err;
  }
  console.log('[local-pg] PostgreSQL ready. Running command:', command);

  const exitCode = await new Promise((resolve) => {
    const child = spawn(command, {
      cwd: rootDir,
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        DATABASE_URL: `postgresql://${user}:${password}@127.0.0.1:${port}/${dbName}`,
        DIRECT_URL: `postgresql://${user}:${password}@127.0.0.1:${port}/${dbName}`,
      },
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });

  console.log('[local-pg] Stopping PostgreSQL...');
  await Promise.race([
    pg.stop().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  if (pg.process?.pid) {
    try {
      process.kill(pg.process.pid);
    } catch {}
  }
  process.exit(exitCode);
}

main().catch((err) => {
  console.error('[local-pg] Fatal:', err);
  process.exit(1);
});
