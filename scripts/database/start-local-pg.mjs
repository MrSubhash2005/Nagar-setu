import EmbeddedPostgres from 'embedded-postgres';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const dataDir = path.join(rootDir, '.local-pg', 'pgdata');
const pidFile = path.join(rootDir, '.local-pg', 'pg.pid');

const port = Number(process.env.LOCAL_PG_PORT || 54329);
const user = process.env.LOCAL_PG_USER || 'postgres';
const password = process.env.LOCAL_PG_PASSWORD || 'nagarsetu_local';
const dbName = process.env.LOCAL_PG_DB || 'nagar_setu';

async function main() {
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user,
    password,
    port,
    persistent: true,
    initdbFlags: ['--encoding=UTF8'],
    onLog: (msg) => {
      if (process.env.DEBUG_PG === 'true') console.log('[pg]', msg);
    },
    onError: (err) => {
      console.error('[pg-error]', err);
    },
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    console.log(`[local-pg] Initializing PostgreSQL cluster in ${dataDir}...`);
    await pg.initialise();
  }

  console.log(`[local-pg] Starting PostgreSQL on 127.0.0.1:${port}...`);
  await pg.start();
  fs.writeFileSync(pidFile, String(process.pid), 'utf8');

  try {
    await pg.createDatabase(dbName);
    console.log(`[local-pg] Created database "${dbName}".`);
  } catch (err) {
    const msg = String(err?.message || err);
    if (!msg.includes('already exists')) {
      throw err;
    }
    console.log(`[local-pg] Database "${dbName}" already exists.`);
  }

  console.log(`[local-pg] Ready: postgresql://${user}:${password}@127.0.0.1:${port}/${dbName}`);

  const shutdown = async () => {
    console.log('[local-pg] Shutting down PostgreSQL...');
    try {
      await pg.stop();
    } finally {
      if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
      process.exit(0);
    }
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Keep daemon alive
  setInterval(() => {}, 60_000);
}

main().catch((err) => {
  console.error('[local-pg] Fatal error:', err);
  process.exit(1);
});
