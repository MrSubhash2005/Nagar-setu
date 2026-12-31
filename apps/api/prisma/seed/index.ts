import 'dotenv/config';
import { PrismaClient, AreaType, PriorityLevel, VerificationStatus } from '@prisma/client';
import { DIVISIONS_SEED } from './data/divisions';
import { DISTRICTS_SEED } from './data/districts';
import { TEHSILS_SEED, BLOCKS_SEED } from './data/tehsils-blocks';
import { CORE_DEPARTMENTS, DISTRICT_DEPT_OVERRIDES, OFFICERS_SEED } from './data/departments-officers';
import { CATEGORIES_SEED, CMS_SEED } from './data/categories-cms';
import { TOURISM_SEED } from './data/tourism';

const prisma = new PrismaClient();

async function seedRoles() {
  const roles = [
    {
      name: 'CITIZEN',
      displayName: 'Citizen',
      description: 'Public resident able to submit complaints, track status, message assigned departments, and submit genuine feedback.',
      permissions: ['complaint:create', 'complaint:read_own', 'feedback:create', 'ai:citizen', 'sessions:manage_own'],
    },
    {
      name: 'AUTHORITY',
      displayName: 'Department Authority',
      description: 'Verified government department officer scoped to one district and one department.',
      permissions: ['complaint:read_dept', 'complaint:update_dept', 'complaint:assign_dept', 'complaint:resolve', 'ai:authority', 'sessions:manage_own'],
    },
    {
      name: 'DISTRICT_ADMIN',
      displayName: 'District Administrator',
      description: 'District-level supervisor able to manage district routing, review unrouted queue, and verify district records.',
      permissions: ['complaint:read_district', 'complaint:reassign_district', 'district:manage', 'officer:verify', 'ai:admin', 'sessions:manage_own'],
    },
    {
      name: 'SUPER_ADMIN',
      displayName: 'Super Administrator',
      description: 'Full platform control centre access across all districts, departments, invitations, CMS, AI settings, and audit logs.',
      permissions: ['*'],
    },
  ];

  for (const r of roles) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: { name: r.name, displayName: r.displayName, description: r.description, isSystem: true },
    });

    for (const permCode of r.permissions) {
      await prisma.permission.upsert({
        where: { roleId_code: { roleId: role.id, code: permCode } },
        update: {},
        create: { roleId: role.id, code: permCode, description: `${r.name} permission ${permCode}` },
      });
    }
  }
}

async function main() {
  console.log('[seed] Starting Nagar Setu database seed...');
  const now = new Date();

  await seedRoles();
  console.log('[seed] Roles and permissions synced.');

  // 1. Divisions
  const divisionMap = new Map<string, string>();
  for (const div of DIVISIONS_SEED) {
    const rec = await prisma.administrativeDivision.upsert({
      where: { code: div.code },
      update: {
        nameEn: div.nameEn,
        nameHi: div.nameHi,
        headquarters: div.headquarters,
        commissionerEmail: div.commissionerEmail,
        commissionerPhone: div.commissionerPhone,
        sourceUrl: div.sourceUrl,
      },
      create: div,
    });
    divisionMap.set(div.code, rec.id);
  }
  console.log(`[seed] Synced ${DIVISIONS_SEED.length} administrative divisions.`);

  // 2. Districts
  const districtMap = new Map<string, string>();
  for (const d of DISTRICTS_SEED) {
    const divisionId = divisionMap.get(d.divisionCode);
    if (!divisionId) throw new Error(`Missing division ${d.divisionCode}`);

    const rec = await prisma.district.upsert({
      where: { code: d.code },
      update: {
        slug: d.slug,
        nameEn: d.nameEn,
        nameHi: d.nameHi,
        divisionId,
        urbanLocalBodyName: d.urbanLocalBodyName,
        urbanLocalBodyType: d.urbanLocalBodyType,
        introEn: d.introEn,
        introHi: d.introHi,
        historyEn: d.historyEn,
        historyHi: d.historyHi,
        officialPortalUrl: d.officialPortalUrl,
        municipalPortalUrl: d.municipalPortalUrl,
        collectorateAddress: d.collectorateAddress,
        dmEmail: d.dmEmail,
        dmPhone: d.dmPhone,
        cdoEmail: d.cdoEmail,
        cdoPhone: d.cdoPhone,
        helplineNumbers: d.helplineNumbers,
        importantLocations: d.importantLocations,
        latitude: d.latitude,
        longitude: d.longitude,
        tehsilCountOfficial: d.tehsilCountOfficial,
        blockCountOfficial: d.blockCountOfficial,
        gramPanchayatCount: d.gramPanchayatCount,
        verificationStatus: VerificationStatus.VERIFIED,
        lastVerifiedDate: now,
      },
      create: {
        code: d.code,
        slug: d.slug,
        nameEn: d.nameEn,
        nameHi: d.nameHi,
        divisionId,
        urbanLocalBodyName: d.urbanLocalBodyName,
        urbanLocalBodyType: d.urbanLocalBodyType,
        introEn: d.introEn,
        introHi: d.introHi,
        historyEn: d.historyEn,
        historyHi: d.historyHi,
        officialPortalUrl: d.officialPortalUrl,
        municipalPortalUrl: d.municipalPortalUrl,
        collectorateAddress: d.collectorateAddress,
        dmEmail: d.dmEmail,
        dmPhone: d.dmPhone,
        cdoEmail: d.cdoEmail,
        cdoPhone: d.cdoPhone,
        helplineNumbers: d.helplineNumbers,
        importantLocations: d.importantLocations,
        latitude: d.latitude,
        longitude: d.longitude,
        tehsilCountOfficial: d.tehsilCountOfficial,
        blockCountOfficial: d.blockCountOfficial,
        gramPanchayatCount: d.gramPanchayatCount,
        verificationStatus: VerificationStatus.VERIFIED,
        lastVerifiedDate: now,
      },
    });
    districtMap.set(d.code, rec.id);

    // Official info source records per district
    await prisma.officialInformationSource.deleteMany({ where: { districtId: rec.id } });
    await prisma.officialInformationSource.createMany({
      data: [
        {
          districtId: rec.id,
          title: `${d.nameEn} Official District Administration Portal`,
          sourceType: 'DISTRICT_PORTAL',
          sourceUrl: d.officialPortalUrl,
          lastVerifiedDate: now,
          verificationStatus: VerificationStatus.VERIFIED,
        },
        {
          districtId: rec.id,
          title: `${d.urbanLocalBodyName} Portal`,
          sourceType: 'MUNICIPAL_PORTAL',
          sourceUrl: d.municipalPortalUrl,
          lastVerifiedDate: now,
          verificationStatus: VerificationStatus.VERIFIED,
        },
      ],
    });
  }
  console.log(`[seed] Synced ${DISTRICTS_SEED.length} UP districts & official sources.`);

  // 3. Tehsils
  const tehsilMap = new Map<string, string>();
  for (const t of TEHSILS_SEED) {
    const districtId = districtMap.get(t.districtCode);
    if (!districtId) continue;
    const rec = await prisma.tehsil.upsert({
      where: { districtId_nameEn: { districtId, nameEn: t.nameEn } },
      update: {
        nameHi: t.nameHi,
        sdmPhone: t.sdmPhone,
        sdmEmail: t.sdmEmail,
        tehsildarPhone: t.tehsildarPhone,
        sourceUrl: t.sourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      create: {
        districtId,
        nameEn: t.nameEn,
        nameHi: t.nameHi,
        sdmPhone: t.sdmPhone,
        sdmEmail: t.sdmEmail,
        tehsildarPhone: t.tehsildarPhone,
        sourceUrl: t.sourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
      },
    });
    tehsilMap.set(`${t.districtCode}:${t.nameEn}`, rec.id);
  }
  console.log(`[seed] Synced ${TEHSILS_SEED.length} tehsils.`);

  // 4. Blocks
  for (const b of BLOCKS_SEED) {
    const districtId = districtMap.get(b.districtCode);
    if (!districtId) continue;
    const tehsilId = b.tehsilNameEn ? tehsilMap.get(`${b.districtCode}:${b.tehsilNameEn}`) : undefined;
    await prisma.block.upsert({
      where: { districtId_nameEn: { districtId, nameEn: b.nameEn } },
      update: {
        tehsilId,
        nameHi: b.nameHi,
        bdoPhone: b.bdoPhone,
        bdoEmail: b.bdoEmail,
        sourceUrl: b.sourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      create: {
        districtId,
        tehsilId,
        nameEn: b.nameEn,
        nameHi: b.nameHi,
        bdoPhone: b.bdoPhone,
        bdoEmail: b.bdoEmail,
        sourceUrl: b.sourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
      },
    });
  }
  console.log(`[seed] Synced ${BLOCKS_SEED.length} development blocks.`);

  // 5. Departments per district
  const deptMap = new Map<string, string>();
  const overrideMap = new Map(DISTRICT_DEPT_OVERRIDES.map((o) => [`${o.districtCode}:${o.deptCode}`, o]));

  for (const d of DISTRICTS_SEED) {
    const districtId = districtMap.get(d.code)!;
    for (const tmpl of CORE_DEPARTMENTS) {
      const ov = overrideMap.get(`${d.code}:${tmpl.code}`);
      const rec = await prisma.department.upsert({
        where: { districtId_code: { districtId, code: tmpl.code } },
        update: {
          nameEn: tmpl.nameEn,
          nameHi: tmpl.nameHi,
          descriptionEn: tmpl.descriptionEn,
          descriptionHi: tmpl.descriptionHi,
          jurisdictionScope: tmpl.jurisdictionScope,
          officialEmail: ov?.officialEmail ?? null,
          officialPhone: ov?.officialPhone ?? null,
          officeAddress: ov?.officeAddress ?? null,
          sourceUrl: ov?.sourceUrl ?? d.officialPortalUrl,
          verificationStatus: ov?.verificationStatus === 'VERIFIED' ? VerificationStatus.VERIFIED : VerificationStatus.VERIFICATION_REQUIRED,
          lastVerifiedDate: ov?.verificationStatus === 'VERIFIED' ? now : null,
        },
        create: {
          districtId,
          code: tmpl.code,
          nameEn: tmpl.nameEn,
          nameHi: tmpl.nameHi,
          descriptionEn: tmpl.descriptionEn,
          descriptionHi: tmpl.descriptionHi,
          jurisdictionScope: tmpl.jurisdictionScope,
          officialEmail: ov?.officialEmail ?? null,
          officialPhone: ov?.officialPhone ?? null,
          officeAddress: ov?.officeAddress ?? null,
          sourceUrl: ov?.sourceUrl ?? d.officialPortalUrl,
          verificationStatus: ov?.verificationStatus === 'VERIFIED' ? VerificationStatus.VERIFIED : VerificationStatus.VERIFICATION_REQUIRED,
          lastVerifiedDate: ov?.verificationStatus === 'VERIFIED' ? now : null,
          isActive: true,
        },
      });
      deptMap.set(`${d.code}:${tmpl.code}`, rec.id);
    }
  }
  console.log(`[seed] Synced ${DISTRICTS_SEED.length * CORE_DEPARTMENTS.length} district department entries.`);

  // 6. Categories + Routing Rules + SLA Policies
  for (const cat of CATEGORIES_SEED) {
    const category = await prisma.departmentCategory.upsert({
      where: { code: cat.code },
      update: {
        nameEn: cat.nameEn,
        nameHi: cat.nameHi,
        descriptionEn: cat.descriptionEn,
        descriptionHi: cat.descriptionHi,
        icon: cat.icon,
        defaultArea: cat.defaultArea,
      },
      create: {
        code: cat.code,
        nameEn: cat.nameEn,
        nameHi: cat.nameHi,
        descriptionEn: cat.descriptionEn,
        descriptionHi: cat.descriptionHi,
        icon: cat.icon,
        defaultArea: cat.defaultArea,
      },
    });

    for (const d of DISTRICTS_SEED) {
      const districtId = districtMap.get(d.code)!;
      const urbanDeptId = deptMap.get(`${d.code}:${cat.urbanDeptCode}`)!;
      const ruralDeptId = deptMap.get(`${d.code}:${cat.ruralDeptCode}`)!;

      await prisma.routingRule.upsert({
        where: { districtId_categoryId_areaType: { districtId, categoryId: category.id, areaType: AreaType.URBAN } },
        update: { departmentId: urbanDeptId },
        create: {
          districtId,
          categoryId: category.id,
          areaType: AreaType.URBAN,
          departmentId: urbanDeptId,
          priority: 10,
          notes: `Default urban routing for ${cat.nameEn}`,
        },
      });

      await prisma.routingRule.upsert({
        where: { districtId_categoryId_areaType: { districtId, categoryId: category.id, areaType: AreaType.RURAL } },
        update: { departmentId: ruralDeptId },
        create: {
          districtId,
          categoryId: category.id,
          areaType: AreaType.RURAL,
          departmentId: ruralDeptId,
          priority: 10,
          notes: `Default rural routing for ${cat.nameEn}`,
        },
      });
    }

    // Global category-level SLA policy (platform-configured service target, NOT statutory deadline)
    const existingSla = await prisma.slaPolicy.findFirst({
      where: { categoryId: category.id, districtId: null, departmentId: null },
    });
    if (!existingSla) {
      await prisma.slaPolicy.create({
        data: {
          categoryId: category.id,
          priority: PriorityLevel.MEDIUM,
          firstResponseHours: 24,
          resolutionTargetDays: cat.slaDays,
          reminderThresholdPct: 75,
          escalationDeptCode: 'DISTRICT_ADMIN',
          isStatutory: false,
        },
      });
    }
  }
  console.log(`[seed] Synced ${CATEGORIES_SEED.length} categories, routing rules, and SLA policies.`);

  // 7. Officials Directory
  for (const off of OFFICERS_SEED) {
    const districtId = districtMap.get(off.districtCode)!;
    const departmentId = deptMap.get(`${off.districtCode}:${off.deptCode}`)!;
    const existing = await prisma.officer.findFirst({
      where: { districtId, departmentId, designation: off.designation, userId: null },
    });
    const historyEntry = {
      timestamp: now.toISOString(),
      event: 'INITIAL_VERIFIED_SEED',
      sourceUrl: off.sourceUrl,
      verificationStatus: off.verificationStatus,
    };

    if (existing) {
      await prisma.officer.update({
        where: { id: existing.id },
        data: {
          fullName: off.fullName ?? null,
          designationHi: off.designationHi,
          recordCategory: off.recordCategory ?? 'ADMINISTRATIVE',
          constituency: off.constituency ?? null,
          cadreOrService: off.cadreOrService ?? null,
          officeAddress: off.officeAddress ?? null,
          officialEmail: off.officialEmail ?? null,
          officialPhone: off.officialPhone ?? null,
          cugPhone: off.cugPhone ?? null,
          sourceUrl: off.sourceUrl,
          verificationStatus: off.verificationStatus === 'VERIFIED' ? VerificationStatus.VERIFIED : VerificationStatus.VERIFICATION_REQUIRED,
          lastVerifiedDate: off.verificationStatus === 'VERIFIED' ? now : null,
          verificationNotes: off.verificationNotes ?? null,
          termNote: off.termNote ?? null,
        },
      });
    } else {
      await prisma.officer.create({
        data: {
          districtId,
          departmentId,
          fullName: off.fullName ?? null,
          designation: off.designation,
          designationHi: off.designationHi,
          recordCategory: off.recordCategory ?? 'ADMINISTRATIVE',
          constituency: off.constituency ?? null,
          cadreOrService: off.cadreOrService ?? null,
          officeAddress: off.officeAddress ?? null,
          officialEmail: off.officialEmail ?? null,
          officialPhone: off.officialPhone ?? null,
          cugPhone: off.cugPhone ?? null,
          sourceUrl: off.sourceUrl,
          verificationStatus: off.verificationStatus === 'VERIFIED' ? VerificationStatus.VERIFIED : VerificationStatus.VERIFICATION_REQUIRED,
          lastVerifiedDate: off.verificationStatus === 'VERIFIED' ? now : null,
          verificationNotes: off.verificationNotes ?? null,
          termNote: off.termNote ?? null,
          recordHistory: [historyEntry],
          isPublicDirectory: true,
        },
      });
    }
  }
  console.log(`[seed] Synced ${OFFICERS_SEED.length} public official & representative directory entries.`);

  // 8. Tourism Places & Verified Documentary Images
  for (const tp of TOURISM_SEED) {
    const districtId = districtMap.get(tp.districtCode)!;
    const place = await prisma.tourismPlace.upsert({
      where: { districtId_nameEn: { districtId, nameEn: tp.nameEn } },
      update: {
        nameHi: tp.nameHi,
        category: tp.category,
        descriptionEn: tp.descriptionEn,
        descriptionHi: tp.descriptionHi,
        address: tp.address,
        openingHours: tp.openingHours ?? 'Verification Required — see official district/tourism portal',
        officialSourceUrl: tp.officialSourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
        lastVerifiedDate: now,
      },
      create: {
        districtId,
        nameEn: tp.nameEn,
        nameHi: tp.nameHi,
        category: tp.category,
        descriptionEn: tp.descriptionEn,
        descriptionHi: tp.descriptionHi,
        address: tp.address,
        openingHours: tp.openingHours ?? 'Verification Required — see official district/tourism portal',
        officialSourceUrl: tp.officialSourceUrl,
        verificationStatus: VerificationStatus.VERIFIED,
        lastVerifiedDate: now,
      },
    });
    if (tp.image) {
      await prisma.tourismImage.deleteMany({ where: { tourismPlaceId: place.id } });
      await prisma.tourismImage.create({
        data: {
          tourismPlaceId: place.id,
          imageUrl: tp.image.imageUrl,
          captionEn: tp.image.captionEn,
          captionHi: tp.image.captionHi,
          attribution: tp.image.attribution,
          licenseInfo: tp.image.licenseInfo,
        },
      });
    }
  }
  console.log(`[seed] Synced ${TOURISM_SEED.length} tourism entries across 10 districts.`);

  // 9. State Official Information Sources & CMS & Settings
  const existingGlobalSource = await prisma.officialInformationSource.findFirst({
    where: { districtId: null, sourceUrl: 'https://igrsup.gov.in' },
  });
  if (!existingGlobalSource) {
    await prisma.officialInformationSource.createMany({
      data: [
        { title: 'Government of Uttar Pradesh Official Portal', sourceType: 'STATE_PORTAL', sourceUrl: 'https://up.gov.in', lastVerifiedDate: now },
        { title: 'IGRS Uttar Pradesh (Jansunwai)', sourceType: 'STATE_GRIEVANCE', sourceUrl: 'https://igrsup.gov.in', lastVerifiedDate: now },
        { title: 'e-District Uttar Pradesh', sourceType: 'STATE_SERVICES', sourceUrl: 'https://edistrict.up.gov.in', lastVerifiedDate: now },
      ],
    });
  }

  for (const cms of CMS_SEED) {
    await prisma.cmsContent.upsert({
      where: { key: cms.key },
      update: { titleEn: cms.titleEn, titleHi: cms.titleHi, bodyEn: cms.bodyEn, bodyHi: cms.bodyHi },
      create: { ...cms, isPublished: true },
    });
  }

  const defaultSettings = [
    { key: 'platform_name', value: { en: 'NAGAR SETU', hi: 'नगर सेतु' }, category: 'branding', isPublic: true },
    { key: 'default_language', value: 'en', category: 'localization', isPublic: true },
    { key: 'ai_modules', value: { classification: true, duplicateDetection: true, summarization: true, chatbot: true, analytics: true }, category: 'ai', isPublic: false },
    { key: 'maintenance_mode', value: { enabled: false, messageEn: '', messageHi: '' }, category: 'system', isPublic: true },
    { key: 'session_policy', value: { standardHours: 24, rememberMeDays: 14 }, category: 'security', isPublic: false },
  ];

  for (const s of defaultSettings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  console.log('[seed] Completed Nagar Setu database seed successfully.');
}

main()
  .catch((err) => {
    console.error('[seed] Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
