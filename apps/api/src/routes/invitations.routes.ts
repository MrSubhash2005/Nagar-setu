import { Router } from 'express';
import { InvitationStatus, OfficerApprovalStatus, Prisma, UserRoleType, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { buildBilingualEmail, CONFIRMATION_EMAIL_NOTICE_EN, dispatchEmail } from '../services/email.service';
import { generateSecureToken, hashPassword, sha256 } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const invitationsRouter = Router();

invitationsRouter.get('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const where: Prisma.AuthorityInvitationWhereInput =
      req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN
        ? { districtId: req.user!.districtId! }
        : req.query.districtId
        ? { districtId: String(req.query.districtId) }
        : {};

    const invitations = await prisma.authorityInvitation.findMany({
      where,
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        invitedBy: { select: { id: true, email: true } },
        redeemedByUser: {
          select: {
            id: true,
            email: true,
            status: true,
            officerRecord: { select: { id: true, fullName: true, designation: true, employeeCode: true, approvalStatus: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = invitations.map((inv) => {
      const effectiveStatus =
        inv.status === InvitationStatus.PENDING && inv.expiresAt <= new Date() ? InvitationStatus.EXPIRED : inv.status;
      return { ...inv, tokenHash: undefined, effectiveStatus };
    });

    return ok(res, enriched);
  } catch (err) {
    next(err);
  }
});

invitationsRouter.post('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      departmentId: z.string().min(1),
      roleName: z.enum(['AUTHORITY', 'DISTRICT_ADMIN']).default('AUTHORITY'),
      intendedEmail: z.string().trim().email().toLowerCase(),
      expiresInHours: z.number().int().min(1).max(720).default(72),
      jurisdictionNote: z.string().max(300).optional(),
      requireApproval: z.boolean().default(true),
      sendEmail: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid invitation payload.', parsed.error.flatten().fieldErrors);
    }

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN) {
      if (parsed.data.districtId !== req.user!.districtId || parsed.data.roleName !== 'AUTHORITY') {
        return fail(res, 403, 'FORBIDDEN', 'District admins can only invite Authority accounts within their district.');
      }
    }

    const [district, department, role] = await Promise.all([
      prisma.district.findUnique({ where: { id: parsed.data.districtId } }),
      prisma.department.findUnique({ where: { id: parsed.data.departmentId } }),
      prisma.role.findUnique({ where: { name: parsed.data.roleName } }),
    ]);

    if (!district || !department || department.districtId !== district.id || !role) {
      return fail(res, 400, 'INVALID_TARGET', 'District, department, or role binding is invalid.');
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + parsed.data.expiresInHours * 3600 * 1000);

    const invitation = await prisma.authorityInvitation.create({
      data: {
        tokenHash,
        districtId: district.id,
        departmentId: department.id,
        roleId: role.id,
        roleName: role.name,
        intendedEmail: parsed.data.intendedEmail,
        jurisdictionNote: parsed.data.jurisdictionNote,
        requireApproval: parsed.data.requireApproval,
        invitedById: req.user!.id,
        status: InvitationStatus.PENDING,
        expiresAt,
      },
      include: {
        district: { select: { nameEn: true, code: true } },
        department: { select: { nameEn: true, code: true } },
      },
    });

    const inviteUrl = `${env.FRONTEND_URL}/authority/accept-invite?token=${rawToken}`;

    if (parsed.data.sendEmail) {
      const emailPayload = buildBilingualEmail({
        templateKey: 'AUTHORITY_INVITATION',
        language: 'en',
        data: {
          districtName: district.nameEn,
          departmentName: department.nameEn,
          roleName: role.displayName,
          expiresAt: expiresAt.toISOString(),
          inviteUrl,
        },
      });
      await dispatchEmail({
        recipientEmail: parsed.data.intendedEmail,
        recipientType: 'AUTHORITY',
        language: 'en',
        templateKey: 'AUTHORITY_INVITATION',
        ...emailPayload,
        idempotencyKey: `invite:${invitation.id}`,
      });
    }

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'INVITATION_CREATED',
      entityType: 'AuthorityInvitation',
      entityId: invitation.id,
      districtId: district.id,
      metadata: { intendedEmail: parsed.data.intendedEmail, departmentId: department.id, roleName: role.name },
      ipAddress: req.ip,
    });

    return created(
      res,
      {
        id: invitation.id,
        intendedEmail: invitation.intendedEmail,
        district: invitation.district,
        department: invitation.department,
        roleName: invitation.roleName,
        expiresAt: invitation.expiresAt,
        inviteUrl,
        token: rawToken,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
      },
      `Single-use authority invitation generated. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

invitationsRouter.post('/:id/revoke', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const inv = await prisma.authorityInvitation.findUnique({ where: { id } });
    if (!inv) return fail(res, 404, 'NOT_FOUND', 'Invitation not found.');

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && inv.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    if (inv.status !== InvitationStatus.PENDING) {
      return fail(res, 400, 'CANNOT_REVOKE', 'Only pending invitations can be revoked.');
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Revoked by administrator';
    const updated = await prisma.authorityInvitation.update({
      where: { id },
      data: {
        status: InvitationStatus.REVOKED,
        revokedAt: new Date(),
        revokedById: req.user!.id,
        revokeReason: reason,
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'INVITATION_REVOKED',
      entityType: 'AuthorityInvitation',
      entityId: id,
      districtId: inv.districtId,
      metadata: { reason },
      ipAddress: req.ip,
    });

    return ok(res, { id: updated.id, status: updated.status }, 'Invitation revoked.');
  } catch (err) {
    next(err);
  }
});

invitationsRouter.get('/validate/:token', async (req, res, next) => {
  try {
    const token = String(req.params.token);
    const tokenHash = sha256(token);
    const inv = await prisma.authorityInvitation.findUnique({
      where: { tokenHash },
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });

    if (!inv) {
      return fail(res, 404, 'INVITATION_INVALID', 'Invitation link is invalid.');
    }
    if (inv.status === InvitationStatus.REVOKED) {
      return fail(res, 410, 'INVITATION_REVOKED', 'This invitation has been revoked by an administrator.');
    }
    if (inv.status !== InvitationStatus.PENDING || inv.redeemedAt) {
      return fail(res, 410, 'INVITATION_ALREADY_USED', 'This single-use invitation has already been redeemed.');
    }
    if (inv.expiresAt <= new Date()) {
      await prisma.authorityInvitation.update({ where: { id: inv.id }, data: { status: InvitationStatus.EXPIRED } });
      return fail(res, 410, 'INVITATION_EXPIRED', 'This invitation has expired.');
    }

    return ok(res, {
      valid: true,
      intendedEmail: inv.intendedEmail,
      roleName: inv.roleName,
      requireApproval: inv.requireApproval,
      jurisdictionNote: inv.jurisdictionNote,
      expiresAt: inv.expiresAt,
      district: inv.district,
      department: inv.department,
    });
  } catch (err) {
    next(err);
  }
});

invitationsRouter.post('/redeem', async (req, res, next) => {
  try {
    const schema = z.object({
      token: z.string().min(20),
      intendedEmail: z.string().trim().email().toLowerCase(),
      fullName: z.string().trim().min(2).max(120),
      mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
      password: z.string().min(8).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/),
      designation: z.string().trim().min(2).max(120),
      employeeCode: z.string().trim().min(2).max(60),
      officeAddress: z.string().trim().max(250).optional(),
      preferredLanguage: z.enum(['en', 'hi']).default('en'),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please complete all required authority verification fields.', parsed.error.flatten().fieldErrors);
    }

    const tokenHash = sha256(parsed.data.token);
    const inv = await prisma.authorityInvitation.findUnique({
      where: { tokenHash },
      include: { district: true, department: true, role: true },
    });

    if (!inv) return fail(res, 404, 'INVITATION_INVALID', 'Invalid invitation token.');
    if (inv.status === InvitationStatus.REVOKED) return fail(res, 410, 'INVITATION_REVOKED', 'Invitation has been revoked.');
    if (inv.status !== InvitationStatus.PENDING || inv.redeemedAt) return fail(res, 410, 'INVITATION_ALREADY_USED', 'Invitation already redeemed.');
    if (inv.expiresAt <= new Date()) {
      await prisma.authorityInvitation.update({ where: { id: inv.id }, data: { status: InvitationStatus.EXPIRED } });
      return fail(res, 410, 'INVITATION_EXPIRED', 'Invitation has expired.');
    }

    if (inv.intendedEmail.toLowerCase() !== parsed.data.intendedEmail) {
      return fail(res, 403, 'EMAIL_MISMATCH', 'Entered email does not match the intended email on this invitation.');
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email: parsed.data.intendedEmail }, { mobile: parsed.data.mobile }] },
    });
    if (existingUser) {
      return fail(res, 409, 'USER_EXISTS', 'An account with this email or mobile already exists.');
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const needsApproval = inv.requireApproval;
    const roleType = inv.roleName === 'DISTRICT_ADMIN' ? UserRoleType.DISTRICT_ADMIN : UserRoleType.AUTHORITY;

    const result = await prisma.$transaction(async (tx) => {
      // Atomic guard against concurrent redemption of same invitation
      const claim = await tx.authorityInvitation.updateMany({
        where: { id: inv.id, status: InvitationStatus.PENDING, redeemedAt: null },
        data: { status: needsApproval ? InvitationStatus.REDEEMED : InvitationStatus.APPROVED, redeemedAt: new Date() },
      });
      if (claim.count !== 1) {
        throw new Error('INVITATION_RACE_LOST');
      }

      const user = await tx.user.create({
        data: {
          email: parsed.data.intendedEmail,
          mobile: parsed.data.mobile,
          passwordHash,
          primaryRole: roleType,
          status: needsApproval ? UserStatus.PENDING_APPROVAL : UserStatus.ACTIVE,
          emailVerifiedAt: new Date(),
          preferredLanguage: parsed.data.preferredLanguage,
          districtId: inv.districtId,
          departmentId: inv.departmentId,
          profile: {
            create: {
              fullName: parsed.data.fullName,
              designation: parsed.data.designation,
              employeeId: parsed.data.employeeCode,
              address: parsed.data.officeAddress,
            },
          },
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, roleId: inv.roleId, districtId: inv.districtId },
      });

      await tx.authorityInvitation.update({
        where: { id: inv.id },
        data: { redeemedByUserId: user.id },
      });

      const officer = await tx.officer.create({
        data: {
          userId: user.id,
          districtId: inv.districtId,
          departmentId: inv.departmentId,
          fullName: parsed.data.fullName,
          designation: parsed.data.designation,
          officeAddress: parsed.data.officeAddress,
          officialEmail: parsed.data.intendedEmail,
          officialPhone: parsed.data.mobile,
          employeeCode: parsed.data.employeeCode,
          approvalStatus: needsApproval ? OfficerApprovalStatus.PENDING_APPROVAL : OfficerApprovalStatus.APPROVED,
          verificationStatus: 'VERIFIED',
          lastVerifiedDate: new Date(),
          isPublicDirectory: false,
          recordHistory: [
            {
              timestamp: new Date().toISOString(),
              event: 'INVITATION_REDEEMED',
              invitationId: inv.id,
            },
          ] as Prisma.InputJsonValue,
        },
      });

      return { user, officer };
    });

    await recordAuditLog({
      actorUserId: result.user.id,
      action: 'INVITATION_REDEEMED',
      entityType: 'AuthorityInvitation',
      entityId: inv.id,
      districtId: inv.districtId,
      metadata: { officerId: result.officer.id, requiresApproval: needsApproval },
      ipAddress: req.ip,
    });

    return created(
      res,
      {
        userId: result.user.id,
        officerId: result.officer.id,
        status: result.user.status,
        approvalStatus: result.officer.approvalStatus,
        requiresApproval: needsApproval,
      },
      needsApproval
        ? 'Authority registration submitted. Access will be enabled once approved by an administrator.'
        : 'Authority account activated.'
    );
  } catch (err: any) {
    if (err?.message === 'INVITATION_RACE_LOST') {
      return fail(res, 410, 'INVITATION_ALREADY_USED', 'This invitation was already redeemed.');
    }
    next(err);
  }
});

invitationsRouter.post('/:id/approve', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const approve = req.body?.approved !== false;

    const inv = await prisma.authorityInvitation.findUnique({ where: { id } });
    if (!inv || !inv.redeemedByUserId) {
      return fail(res, 404, 'NOT_FOUND', 'Redeemed invitation not found.');
    }
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && inv.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.authorityInvitation.update({
        where: { id },
        data: { status: approve ? InvitationStatus.APPROVED : InvitationStatus.REJECTED },
      });
      await tx.user.update({
        where: { id: inv.redeemedByUserId! },
        data: { status: approve ? UserStatus.ACTIVE : UserStatus.REVOKED },
      });
      await tx.officer.updateMany({
        where: { userId: inv.redeemedByUserId! },
        data: {
          approvalStatus: approve ? OfficerApprovalStatus.APPROVED : OfficerApprovalStatus.REJECTED,
        },
      });
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: approve ? 'AUTHORITY_APPROVED' : 'AUTHORITY_REJECTED',
      entityType: 'User',
      entityId: inv.redeemedByUserId,
      districtId: inv.districtId,
      ipAddress: req.ip,
    });

    return ok(res, { approved: approve }, approve ? 'Authority approved and granted dashboard access.' : 'Authority registration rejected.');
  } catch (err) {
    next(err);
  }
});
