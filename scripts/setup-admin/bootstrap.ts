import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient, UserRoleType, UserStatus } from '@prisma/client';
import { hashPassword } from '../../apps/api/src/utils/crypto';
import { recordAuditLog } from '../../apps/api/src/services/audit.service';

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const emailArg = args.find((a) => a.startsWith('--email='))?.split('=')[1];
  const nameArg = args.find((a) => a.startsWith('--name='))?.split('=')[1];
  const resetFlag = args.includes('--reset-password');
  const noPrintFlag = args.includes('--no-print');

  const adminEmail = (emailArg || process.env.BOOTSTRAP_ADMIN_EMAIL || 'superadmin@nagarsetu.local').trim().toLowerCase();
  const adminName = nameArg || process.env.BOOTSTRAP_ADMIN_NAME || 'Nagar Setu Super Administrator';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing && !resetFlag) {
    console.log(`[setup-admin] Super Admin account "${adminEmail}" already exists.`);
    console.log('[setup-admin] Run with --reset-password if you need to rotate credentials.');
    return;
  }

  // Generate high-entropy one-time password unless supplied dynamically at runtime via env
  const suppliedPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();
  const rawPassword =
    suppliedPassword || 'NS#' + crypto.randomBytes(6).toString('base64url') + '9aZ!';
  const passwordHash = await hashPassword(rawPassword);

  const superAdminRole = await prisma.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: {},
    create: {
      name: 'SUPER_ADMIN',
      displayName: 'Super Administrator',
      description: 'Full platform control centre access',
      isSystem: true,
    },
  });

  let userId: string;
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash, status: UserStatus.ACTIVE, primaryRole: UserRoleType.SUPER_ADMIN },
    });
    await prisma.session.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date() } });
    userId = existing.id;
  } else {
    const created = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        primaryRole: UserRoleType.SUPER_ADMIN,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
        preferredLanguage: 'en',
        profile: {
          create: {
            fullName: adminName,
            designation: 'Platform Super Administrator',
          },
        },
      },
    });
    await prisma.userRole.create({
      data: { userId: created.id, roleId: superAdminRole.id },
    });
    userId = created.id;
  }

  await recordAuditLog({
    actorUserId: userId,
    action: existing ? 'SUPER_ADMIN_PASSWORD_ROTATED' : 'SUPER_ADMIN_BOOTSTRAPPED',
    entityType: 'User',
    entityId: userId,
    metadata: { email: adminEmail },
  });

  if (noPrintFlag) {
    console.log(`[setup-admin] Super Admin account "${adminEmail}" configured and saved securely in database.`);
    return;
  }

  const outPath = path.resolve(__dirname, '.bootstrap-credentials.txt');
  const credBlock = [
    '============================================================',
    'NAGAR SETU — ONE-TIME SUPER ADMIN BOOTSTRAP CREDENTIALS',
    'Store securely and change password immediately after login!',
    'This file is gitignored and MUST NEVER be committed.',
    '============================================================',
    `Admin Portal : /admin/login`,
    `Email        : ${adminEmail}`,
    `Password     : ${rawPassword}`,
    `Generated At : ${new Date().toISOString()}`,
    '============================================================',
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, credBlock, { encoding: 'utf8', mode: 0o600 });

  console.log(credBlock);
  console.log(`[setup-admin] Saved gitignored one-time copy to: ${outPath}`);
}

main()
  .catch((err) => {
    console.error('[setup-admin] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
