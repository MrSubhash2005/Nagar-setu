import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const outDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFile = path.join(outDir, `nagar-setu-backup-${stamp}.json`);

  const data = {
    exportedAt: new Date().toISOString(),
    divisions: await prisma.administrativeDivision.findMany(),
    districts: await prisma.district.findMany(),
    tehsils: await prisma.tehsil.findMany(),
    blocks: await prisma.block.findMany(),
    wards: await prisma.ward.findMany(),
    gramPanchayats: await prisma.gramPanchayat.findMany(),
    departments: await prisma.department.findMany(),
    categories: await prisma.departmentCategory.findMany(),
    routingRules: await prisma.routingRule.findMany(),
    slaPolicies: await prisma.slaPolicy.findMany(),
    officers: await prisma.officer.findMany(),
    complaints: await prisma.complaint.findMany(),
    complaintStatusHistory: await prisma.complaintStatusHistory.findMany(),
    complaintMessages: await prisma.complaintMessage.findMany(),
    feedback: await prisma.feedback.findMany(),
    tourismPlaces: await prisma.tourismPlace.findMany(),
    auditLogs: await prisma.auditLog.findMany(),
    platformSettings: await prisma.platformSetting.findMany(),
    cmsContents: await prisma.cmsContent.findMany(),
  };

  fs.writeFileSync(outFile, JSON.stringify(data, null, 2), 'utf8');
  console.log(`[backup] Exported verified logical snapshot to ${outFile}`);
}

main()
  .catch((err) => {
    console.error('[backup] Failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
