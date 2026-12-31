import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'apps/web/dist');
if (!fs.existsSync(distDir)) {
  console.error('apps/web/dist does not exist. Run npm run build first.');
  process.exit(1);
}

const forbiddenPatterns = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'DATABASE_URL',
  'DIRECT_URL',
  'SESSION_SECRET',
  'TURNSTILE_SECRET_KEY',
  'RESEND_API_KEY',
  'nagarsetu_local',
];

function scanDir(dir) {
  let hits = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      hits += scanDir(full);
    } else if (/\.(js|css|html|json)$/i.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      for (const pat of forbiddenPatterns) {
        if (text.includes(pat)) {
          console.error(`[SECURITY FAIL] Found forbidden secret reference "${pat}" in ${full}`);
          hits++;
        }
      }
    }
  }
  return hits;
}

const leaks = scanDir(distDir);
if (leaks > 0) {
  process.exit(1);
}
console.log('[security] Verified 0 secret exposures in built frontend bundle (apps/web/dist).');
