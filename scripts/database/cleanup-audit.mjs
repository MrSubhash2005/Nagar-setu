/**
 * Non-Destructive Production Cleanup Audit Script (Dry-Run ONLY)
 * Inspects PostgreSQL and local filesystem artifacts to identify temporary,
 * E2E, or development-only data without deleting any genuine civic records.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rootDir = process.cwd();
  const reportLines = [];

  // 1. Identify development/test users (excluding genuine accounts & admin@nagarsetu.in)
  const testUsers = await prisma.user.findMany({
    where: {
      OR: [
        { email: { contains: '@test.local' } },
        { email: { startsWith: 'e2e_' } },
        { email: { contains: '@up.example.gov.in' } },
        { email: { endsWith: '.example.com' } },
        { email: 'superadmin@nagarsetu.local' },
      ],
    },
    select: { id: true, email: true, primaryRole: true, status: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  // 2. Identify sample/E2E complaints
  const testComplaints = await prisma.complaint.findMany({
    where: {
      OR: [
        { title: { contains: 'E2E' } },
        { title: { contains: 'Concurrent road pothole test' } },
        { citizen: { email: { contains: '@test.local' } } },
        { citizen: { email: { startsWith: 'e2e_' } } },
      ],
    },
    select: { id: true, complaintNumber: true, title: true, status: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  // 3. Identify authority access requests from test/e2e runs
  const testAuthRequests = await prisma.authorityAccessRequest.findMany({
    where: {
      OR: [
        { intendedEmail: { contains: '@test.local' } },
        { intendedEmail: { startsWith: 'e2e_' } },
        { intendedEmail: { contains: '@up.example.gov.in' } },
      ],
    },
    select: { id: true, intendedEmail: true, verificationStatus: true, createdAt: true },
  });

  // 4. Genuine protected counts (NEVER deleted by cleanup)
  const [totalComplaints, totalUsers, totalOfficers, totalAuditLogs] = await Promise.all([
    prisma.complaint.count(),
    prisma.user.count(),
    prisma.officer.count(),
    prisma.auditLog.count(),
  ]);

  const genuineComplaintsCount = Math.max(0, totalComplaints - testComplaints.length);
  const genuineUsersCount = Math.max(0, totalUsers - testUsers.length);

  // 5. Identify filesystem dev artifacts & test uploads
  const candidateFiles = [];
  const staticChecks = [
    { rel: 'scripts/setup-admin/.bootstrap-credentials.txt', reason: 'One-time plaintext local bootstrap file (remove before cloud deploy)' },
    { rel: 'apps/api/scripts/setup-admin/.bootstrap-credentials.txt', reason: 'Alternate bootstrap file if present' },
    { rel: 'legacy-backup', reason: 'Original pre-React static HTML backup directory (optional archival)' },
    { rel: 'test-results', reason: 'Playwright temporary failure/trace output directory' },
    { rel: 'apps/api/storage', reason: 'Local disk upload test files (when moving to Supabase Private Storage buckets)' },
  ];

  for (const item of staticChecks) {
    const abs = path.join(rootDir, item.rel);
    const exists = fs.existsSync(abs);
    let sizeBytes = 0;
    if (exists) {
      const stat = fs.statSync(abs);
      sizeBytes = stat.size;
    }
    if (exists) {
      candidateFiles.push({ path: item.rel, reason: item.reason, exists, sizeBytes });
    }
  }

  // Backup check
  const backupsDir = path.join(rootDir, 'backups');
  const backupFiles = fs.existsSync(backupsDir) ? fs.readdirSync(backupsDir).filter((f) => f.endsWith('.json')) : [];

  reportLines.push('# Production Cleanup & Pre-Deployment Audit Report — NAGAR SETU');
  reportLines.push('');
  reportLines.push(`- **Generated At:** ${new Date().toISOString()}`);
  reportLines.push('- **Execution Mode:** `DRY-RUN AUDIT ONLY` (**Zero records or files were deleted.**)');
  reportLines.push(`- **Verified Database Backup Snapshots Present:** ${backupFiles.length} (${backupFiles.slice(-1)[0] || 'None — run backup first!'})`);
  reportLines.push('');
  reportLines.push('---');
  reportLines.push('');
  reportLines.push('## 1. Protected Data (MUST NEVER Be Deleted)');
  reportLines.push(`- Primary Super Admin account (\`admin@nagarsetu.in\`) and active Administrators.`);
  reportLines.push(`- Genuine citizen accounts outside test patterns (**${genuineUsersCount}** user record(s) outside dev/E2E patterns).`);
  reportLines.push(`- Genuine citizen complaints & full status history (**${genuineComplaintsCount}** record(s)).`);
  reportLines.push(`- Approved official directory, MPs/MLAs, 10 UP districts, 140 departments & tourism items (**${totalOfficers}** official directory entries).`);
  reportLines.push(`- Immutable append-only security audit trail (**${totalAuditLogs}** \`audit_logs\` rows).`);
  reportLines.push('');
  reportLines.push('## 2. Database Development / E2E Test Records Proposed for Cleanup (After Your Explicit Confirmation)');
  reportLines.push(`- **Test / E2E Users Found (${testUsers.length}):**`);
  for (const u of testUsers.slice(0, 25)) {
    reportLines.push(`  - \`${u.email}\` (\`${u.primaryRole}\`, status: \`${u.status}\`, created: ${u.createdAt.toISOString()})`);
  }
  if (testUsers.length > 25) reportLines.push(`  - ...and ${testUsers.length - 25} additional test user rows.`);
  reportLines.push('');
  reportLines.push(`- **Sample / E2E Complaints Found (${testComplaints.length}):**`);
  for (const c of testComplaints.slice(0, 25)) {
    reportLines.push(`  - \`${c.complaintNumber}\` — "${c.title}" (\`${c.status}\`)`);
  }
  if (testComplaints.length > 25) reportLines.push(`  - ...and ${testComplaints.length - 25} additional sample complaint rows.`);
  reportLines.push('');
  reportLines.push(`- **Test Authority Verification Requests Found (${testAuthRequests.length}):**`);
  for (const r of testAuthRequests.slice(0, 20)) {
    reportLines.push(`  - \`${r.intendedEmail}\` (status: \`${r.verificationStatus}\`)`);
  }
  reportLines.push('');
  reportLines.push('## 3. Filesystem Temporary / Development Artifacts Proposed for Cleanup');
  for (const f of candidateFiles) {
    reportLines.push(`- \`${f.path}\` — ${f.reason}`);
  }
  reportLines.push('');
  reportLines.push('## 4. Environment & Security Hygiene Check');
  reportLines.push('- Keep `.env` files strictly local/server-side; push ONLY `.env.example` templates with blank/placeholder keys.');
  reportLines.push('- Ensure `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `JWT_SECRET`, and `FILE_SIGNING_SECRET` are set exclusively inside Railway/server settings before launch.');
  reportLines.push('- Clear `scripts/setup-admin/.bootstrap-credentials.txt` before deployment; confirm Super Admin (`admin@nagarsetu.in`) password can be rotated inside **Admin Dashboard → AI, Security & Settings**.');
  reportLines.push('');
  reportLines.push('## 5. Confirmation Required');
  reportLines.push('No destructive deletions have been executed. Review the lists above and explicitly confirm which test records/files should be cleaned before production cutover.');
  reportLines.push('');

  const outPath = path.join(rootDir, 'docs', 'PRODUCTION_CLEANUP_REPORT.md');
  fs.writeFileSync(outPath, reportLines.join('\n'), 'utf8');
  console.log(`[cleanup-audit] Generated non-destructive audit report at ${outPath}`);
  console.log(`[cleanup-audit] Summary -> testUsers=${testUsers.length}, testComplaints=${testComplaints.length}, testAuthRequests=${testAuthRequests.length}, artifacts=${candidateFiles.length}`);
}

main()
  .catch((err) => {
    console.error('[cleanup-audit] Error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
