import { AreaType, PriorityLevel } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface RoutingDecision {
  departmentId: string | null;
  departmentCode: string | null;
  needsRoutingReview: boolean;
  reason: string;
  slaPolicyId: string | null;
  firstResponseDueAt: Date | null;
  slaDueAt: Date | null;
}

export async function resolveComplaintRouting(params: {
  districtId: string;
  categoryId: string;
  areaType: AreaType;
  tehsilId?: string | null;
  blockId?: string | null;
  wardId?: string | null;
  gramPanchayatId?: string | null;
  priority?: PriorityLevel;
}): Promise<RoutingDecision> {
  const { districtId, categoryId, areaType, tehsilId, blockId, wardId, gramPanchayatId } = params;

  // 1. Check sub-unit explicit jurisdiction match (ward/GP/block/tehsil) if provided
  let routedDepartmentId: string | null = null;
  let routedDepartmentCode: string | null = null;
  let reason = '';

  const matchingRule = await prisma.routingRule.findFirst({
    where: {
      districtId,
      categoryId,
      isActive: true,
      OR: [{ areaType }, { areaType: null }],
    },
    include: { department: true },
    orderBy: [{ areaType: 'desc' }, { priority: 'asc' }],
  });

  if (matchingRule && matchingRule.department.isActive) {
    routedDepartmentId = matchingRule.departmentId;
    routedDepartmentCode = matchingRule.department.code;
    reason = `Routed via configured ${areaType} rule to ${matchingRule.department.nameEn}`;
  } else {
    // 2. Check specific jurisdiction table if rule wasn't matched
    const jurisdiction = await prisma.departmentJurisdiction.findFirst({
      where: {
        districtId,
        areaType,
        isActive: true,
        OR: [
          ...(wardId ? [{ wardId }] : []),
          ...(gramPanchayatId ? [{ gramPanchayatId }] : []),
          ...(blockId ? [{ blockId }] : []),
          ...(tehsilId ? [{ tehsilId }] : []),
        ],
      },
      include: { department: true },
    });

    if (jurisdiction && jurisdiction.department.isActive) {
      routedDepartmentId = jurisdiction.departmentId;
      routedDepartmentCode = jurisdiction.department.code;
      reason = `Routed via ${areaType} jurisdiction mapping to ${jurisdiction.department.nameEn}`;
    }
  }

  const needsRoutingReview = !routedDepartmentId;
  if (needsRoutingReview) {
    reason = 'No exact department routing rule configured; placed in supervisor review queue.';
  }

  // 3. Resolve SLA policy (district+dept > category > default)
  const slaPolicy = await prisma.slaPolicy.findFirst({
    where: {
      isActive: true,
      OR: [
        { districtId, departmentId: routedDepartmentId ?? undefined, categoryId },
        { districtId: null, departmentId: null, categoryId },
        { districtId: null, departmentId: null, categoryId: null },
      ],
    },
    orderBy: [{ districtId: 'desc' }, { departmentId: 'desc' }, { categoryId: 'desc' }],
  });

  const now = new Date();
  const responseHours = slaPolicy?.firstResponseHours ?? 24;
  const targetDays = slaPolicy?.resolutionTargetDays ?? 15;
  const firstResponseDueAt = new Date(now.getTime() + responseHours * 3600 * 1000);
  const slaDueAt = new Date(now.getTime() + targetDays * 24 * 3600 * 1000);

  return {
    departmentId: routedDepartmentId,
    departmentCode: routedDepartmentCode,
    needsRoutingReview,
    reason,
    slaPolicyId: slaPolicy?.id ?? null,
    firstResponseDueAt,
    slaDueAt,
  };
}
