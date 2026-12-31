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

async function waitForHttp(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const resp = await fetch(url);
      if (resp.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

function runCommandSync(cmd, envExtra = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, {
      cwd: rootDir,
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, ...envExtra },
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

function startDaemon(cmd, label, envExtra = {}) {
  const child = spawn(cmd, {
    cwd: rootDir,
    stdio: 'pipe',
    shell: true,
    env: { ...process.env, ...envExtra },
  });
  child.stdout?.on('data', (d) => {
    const msg = d.toString().trim();
    if (msg) console.log(`[${label}] ${msg}`);
  });
  child.stderr?.on('data', (d) => {
    const msg = d.toString().trim();
    if (msg) console.error(`[${label}:err] ${msg}`);
  });
  return child;
}

function killTree(child) {
  if (!child?.pid) return;
  try {
    spawn('taskkill', ['/pid', String(child.pid), '/f', '/t']);
  } catch {}
}

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user,
    password,
    port,
    persistent: true,
    initdbFlags: ['--encoding=UTF8'],
    onLog: () => {},
    onError: (e) => console.error('[pg-err]', e),
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(dbName);
  } catch (err) {
    if (!String(err?.message || err).includes('already exists')) throw err;
  }

  const aiPort = Number(process.env.E2E_AI_PORT || 8100);
  const dbEnv = {
    DATABASE_URL: `postgresql://${user}:${password}@127.0.0.1:${port}/${dbName}`,
    DIRECT_URL: `postgresql://${user}:${password}@127.0.0.1:${port}/${dbName}`,
    AI_SERVICE_URL: `http://127.0.0.1:${aiPort}`,
  };

  // Ensure bootstrap admin credentials exist cleanly at scripts/setup-admin/.bootstrap-credentials.txt
  await runCommandSync('npm --workspace=apps/api run setup:admin', dbEnv);

  // Start Python AI service on isolated E2E port
  const aiProc = startDaemon(`python -m uvicorn main:app --app-dir apps/ai-service --host 127.0.0.1 --port ${aiPort}`, 'ai-service');
  // Start Express API (built JS for clean realistic production-like execution + restart test!)
  let apiProc = startDaemon('node apps/api/dist/server.js', 'api', dbEnv);
  // Start Vite Preview Server (built static bundle + /api and /socket.io proxy, eliminating cold-bundling reloads)
  const webProc = startDaemon('npm --workspace=apps/web run preview -- --host 127.0.0.1 --port 5173', 'web');

  let exitCode = 1;
  try {
    console.log(`[e2e] Waiting for AI (${aiPort}), API (4000), and Web (5173)...`);
    await waitForHttp(`http://127.0.0.1:${aiPort}/health`);
    await waitForHttp('http://127.0.0.1:4000/api/health');
    await waitForHttp('http://127.0.0.1:5173');
    console.log('[e2e] All 3 services + PostgreSQL are live! Launching Playwright...');

    exitCode = await runCommandSync('npx playwright test', dbEnv);

    if (exitCode === 0) {
      // Restart Express API & check DB persistence + AI offline fallback!
      console.log('[e2e] Testing Backend Restart Persistence & AI Offline Fallback...');
      killTree(apiProc);
      killTree(aiProc);
      await new Promise((r) => setTimeout(r, 2000));

      apiProc = startDaemon('node apps/api/dist/server.js', 'api-restarted', dbEnv);
      await waitForHttp('http://127.0.0.1:4000/api/health');

      const pubResp = await fetch('http://127.0.0.1:4000/api/reports/public');
      const pubJson = await pubResp.json();
      console.log('[e2e] Post-restart public totalComplaints:', pubJson?.data?.totals?.totalComplaints);
      if (!pubJson?.data?.totals?.totalComplaints || pubJson.data.totals.totalComplaints < 1) {
        throw new Error('Expected persisted complaints after backend restart!');
      }

      const healthResp = await fetch('http://127.0.0.1:4000/api/health');
      const healthJson = await healthResp.json();
      console.log('[e2e] Post-AI-shutdown API health AI mode:', healthJson?.data?.ai?.mode);
      if (healthJson?.data?.ai?.mode !== 'typescript-rule-fallback') {
        throw new Error('Expected graceful typescript-rule-fallback when Python AI service is offline!');
      }
    }
  } finally {
    killTree(webProc);
    killTree(apiProc);
    killTree(aiProc);
    await Promise.race([pg.stop().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    if (pg.process?.pid) {
      try {
        process.kill(pg.process.pid);
      } catch {}
    }
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error('[e2e] Fatal error:', err);
  process.exit(1);
});
