import { Router } from 'express';
import {
  AuthorityRequestStatus,
  InvitationStatus,
  OfficerApprovalStatus,
  Prisma,
  UserRoleType,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { authRateLimiter, requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { verifyCaptchaToken } from '../services/captcha.service';
import { buildBilingualEmail, CONFIRMATION_EMAIL_NOTICE_EN, dispatchEmail } from '../services/email.service';
import { readPrivateLocalFile, uploadPrivateFile } from '../services/storage.service';
import { generateSecureToken, hashPassword, sanitizeText, sha256 } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const authorityVerificationRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

/**
 * Step 1: Official submits an Authority Access Verification request (CAPTCHA verified).
 * Never grants access automatically; enters Admin Verification queue as PENDING.
 */
authorityVerificationRouter.post('/', authRateLimiter, upload.single('supportingDoc'), async (req, res, next) => {
  try {
    const schema = z.object({
      intendedEmail: z.string().trim().email().toLowerCase(),
      fullName: z.string().trim().min(2).max(120),
      mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
      designation: z.string().trim().min(2).max(120),
      employeeCode: z.string().trim().min(2).max(60),
      districtId: z.string().min(1),
      departmentId: z.string().min(1),
      requestedRoleName: z.enum(['AUTHORITY', 'DISTRICT_ADMIN']).default('AUTHORITY'),
      officeAddress: z.string().trim().max(250).optional(),
      remarks: z.string().trim().max(600).optional(),
      captchaToken: z.string().min(1),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please check your authority verification details.', parsed.error.flatten().fieldErrors);
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, captcha.reason === 'CAPTCHA_MISSING' ? 400 : 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const [district, department] = await Promise.all([
      prisma.district.findUnique({ where: { id: parsed.data.districtId } }),
      prisma.department.findUnique({ where: { id: parsed.data.departmentId } }),
    ]);
    if (!district || !department || department.districtId !== district.id) {
      return fail(res, 400, 'INVALID_JURISDICTION', 'Selected district and department binding is invalid.');
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email: parsed.data.intendedEmail }, { mobile: parsed.data.mobile }] },
    });
    if (existingUser && existingUser.status === UserStatus.ACTIVE) {
      return fail(res, 409, 'ACCOUNT_EXISTS', 'An active account with this email or mobile already exists.');
    }

    const existingPending = await prisma.authorityAccessRequest.findFirst({
      where: {
        intendedEmail: parsed.data.intendedEmail,
        verificationStatus: { in: [AuthorityRequestStatus.PENDING, AuthorityRequestStatus.UNDER_REVIEW, AuthorityRequestStatus.INFO_REQUESTED] },
      },
    });
    if (existingPending) {
      return fail(res, 409, 'REQUEST_ALREADY_PENDING', 'A verification request for this email is already under Administrator review.');
    }

    let supportingDocPath: string | null = null;
    let supportingDocName: string | null = null;
    if (req.file) {
      const uploaded = await uploadPrivateFile({
        bucket: 'complaint-documents',
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
        folderPrefix: 'authority-verification',
      });
      supportingDocPath = uploaded.storagePath;
      supportingDocName = req.file.originalname;
    }

    const reqRecord = await prisma.authorityAccessRequest.create({
      data: {
        intendedEmail: parsed.data.intendedEmail,
        fullName: sanitizeText(parsed.data.fullName),
        mobile: parsed.data.mobile,
        designation: sanitizeText(parsed.data.designation),
        employeeCode: sanitizeText(parsed.data.employeeCode),
        districtId: district.id,
        departmentId: department.id,
        requestedRoleName: parsed.data.requestedRoleName,
        officeAddress: parsed.data.officeAddress ? sanitizeText(parsed.data.officeAddress) : null,
        remarks: parsed.data.remarks ? sanitizeText(parsed.data.remarks) : null,
        supportingDocPath,
        supportingDocName,
        verificationStatus: AuthorityRequestStatus.PENDING,
      },
    });

    await recordAuditLog({
      action: 'AUTHORITY_ACCESS_REQUESTED',
      entityType: 'AuthorityAccessRequest',
      entityId: reqRecord.id,
      districtId: district.id,
      metadata: { intendedEmail: reqRecord.intendedEmail, departmentId: department.id },
      ipAddress: req.ip,
    });

    return created(
      res,
      {
        id: reqRecord.id,
        verificationStatus: reqRecord.verificationStatus,
        createdAt: reqRecord.createdAt,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
      },
      `Authority verification request recorded. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Admin Verification Queue listing (Pending -> Under Review -> Approved/Rejected).
 */
authorityVerificationRouter.get('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const statusParam = req.query.status ? (String(req.query.status) as AuthorityRequestStatus) : undefined;
    const where: Prisma.AuthorityAccessRequestWhereInput = {
      ...(req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN ? { districtId: req.user!.districtId! } : {}),
      ...(statusParam ? { verificationStatus: statusParam } : {}),
    };

    const requests = await prisma.authorityAccessRequest.findMany({
      where,
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        reviewedBy: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
        invitation: { select: { id: true, status: true, expiresAt: true, redeemedAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(res, requests);
  } catch (err) {
    next(err);
  }
});

/**
 * Download supporting verification proof privately (Admin / District Admin only).
 */
authorityVerificationRouter.get('/:id/document', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const rec = await prisma.authorityAccessRequest.findUnique({ where: { id: String(req.params.id) } });
    if (!rec || !rec.supportingDocPath) {
      return fail(res, 404, 'DOCUMENT_NOT_FOUND', 'No supporting document attached to this verification request.');
    }
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && rec.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const buf = await readPrivateLocalFile('complaint-documents', rec.supportingDocPath);
    res.setHeader('Content-Disposition', `inline; filename="${rec.supportingDocName || 'verification-proof.pdf'}"`);
    res.send(buf);
  } catch (err) {
    next(err);
  }
});

/**
 * Admin Verification actions: UNDER_REVIEW, INFO_REQUESTED, APPROVE (dispatches single-use password-setup link), REJECT, SUSPEND.
 */
authorityVerificationRouter.patch('/:id/review', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const schema = z.object({
      action: z.enum(['UNDER_REVIEW', 'INFO_REQUESTED', 'APPROVE', 'REJECT', 'SUSPEND']),
      districtId: z.string().optional(),
      departmentId: z.string().optional(),
      roleName: z.enum(['AUTHORITY', 'DISTRICT_ADMIN']).optional(),
      adminRemarks: z.string().trim().max(800).optional(),
      expiresInHours: z.number().int().min(1).max(168).default(48),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid verification action payload.', parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.authorityAccessRequest.findUnique({
      where: { id },
      include: { district: true, department: true },
    });
    if (!existing) return fail(res, 404, 'NOT_FOUND', 'Authority verification request not found.');

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && existing.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const action = parsed.data.action;
    if ((action === 'REJECT' || action === 'INFO_REQUESTED' || action === 'SUSPEND') && !parsed.data.adminRemarks) {
      return fail(res, 400, 'REMARKS_REQUIRED', 'Please enter official remarks explaining this decision.');
    }

    if (action === 'UNDER_REVIEW' || action === 'INFO_REQUESTED' || action === 'REJECT') {
      const nextStatus =
        action === 'UNDER_REVIEW'
          ? AuthorityRequestStatus.UNDER_REVIEW
          : action === 'INFO_REQUESTED'
          ? AuthorityRequestStatus.INFO_REQUESTED
          : AuthorityRequestStatus.REJECTED;

      const updated = await prisma.authorityAccessRequest.update({
        where: { id },
        data: {
          verificationStatus: nextStatus,
          adminRemarks: parsed.data.adminRemarks || null,
          reviewedById: req.user!.id,
          reviewedAt: new Date(),
        },
      });

      if (action !== 'UNDER_REVIEW') {
        const emailMsg = buildBilingualEmail({
          templateKey: 'AUTHORITY_REQUEST_UPDATE',
          language: 'en',
          data: {
            fullName: existing.fullName,
            districtName: existing.district.nameEn,
            departmentName: existing.department.nameEn,
            statusLabel: nextStatus,
            remarks: parsed.data.adminRemarks || '',
          },
        });
        await dispatchEmail({
          recipientEmail: existing.intendedEmail,
          recipientType: 'AUTHORITY',
          language: 'en',
          templateKey: 'AUTHORITY_REQUEST_UPDATE',
          ...emailMsg,
          idempotencyKey: `auth-req:${id}:${action}:${Date.now()}`,
        });
      }

      await recordAuditLog({
        actorUserId: req.user!.id,
        action: `AUTHORITY_REQUEST_${action}`,
        entityType: 'AuthorityAccessRequest',
        entityId: id,
        districtId: existing.districtId,
        metadata: { remarks: parsed.data.adminRemarks },
        ipAddress: req.ip,
      });

      return ok(res, updated, `Verification request marked ${nextStatus}.`);
    }

    if (action === 'SUSPEND') {
      const targetUser = await prisma.user.findUnique({ where: { email: existing.intendedEmail } });
      await prisma.$transaction(async (tx) => {
        await tx.authorityAccessRequest.update({
          where: { id },
          data: {
            verificationStatus: AuthorityRequestStatus.SUSPENDED,
            adminRemarks: parsed.data.adminRemarks,
            reviewedById: req.user!.id,
            reviewedAt: new Date(),
          },
        });
        if (targetUser) {
          await tx.user.update({ where: { id: targetUser.id }, data: { status: UserStatus.SUSPENDED } });
          await tx.session.updateMany({ where: { userId: targetUser.id, revokedAt: null }, data: { revokedAt: new Date() } });
          await tx.officer.updateMany({ where: { userId: targetUser.id }, data: { approvalStatus: OfficerApprovalStatus.SUSPENDED } });
        }
      });
      await recordAuditLog({
        actorUserId: req.user!.id,
        action: 'AUTHORITY_ACCESS_SUSPENDED',
        entityType: 'AuthorityAccessRequest',
        entityId: id,
        districtId: existing.districtId,
        metadata: { remarks: parsed.data.adminRemarks },
        ipAddress: req.ip,
      });
      return ok(res, { verificationStatus: AuthorityRequestStatus.SUSPENDED }, 'Authority access suspended and active sessions revoked.');
    }

    // APPROVE flow -> Assign district/dept/role + generate single-use password-setup activation link (NO plaintext passwords!)
    const targetDistrictId = parsed.data.districtId || existing.districtId;
    const targetDepartmentId = parsed.data.departmentId || existing.departmentId;
    const targetRoleName = parsed.data.roleName || (existing.requestedRoleName === 'DISTRICT_ADMIN' ? 'DISTRICT_ADMIN' : 'AUTHORITY');

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && (targetDistrictId !== req.user!.districtId || targetRoleName !== 'AUTHORITY')) {
      return fail(res, 403, 'FORBIDDEN', 'District Admins can only approve AUTHORITY accounts in their assigned district.');
    }

    const [district, department, role] = await Promise.all([
      prisma.district.findUnique({ where: { id: targetDistrictId } }),
      prisma.department.findUnique({ where: { id: targetDepartmentId } }),
      prisma.role.findUnique({ where: { name: targetRoleName } }),
    ]);

    if (!district || !department || department.districtId !== district.id || !role) {
      return fail(res, 400, 'INVALID_TARGET', 'Assigned district, department, or role is invalid.');
    }

    const rawActivationToken = generateSecureToken(32);
    const tokenHash = sha256(rawActivationToken);
    const expiresAt = new Date(Date.now() + parsed.data.expiresInHours * 3600 * 1000);
    const roleType = targetRoleName === 'DISTRICT_ADMIN' ? UserRoleType.DISTRICT_ADMIN : UserRoleType.AUTHORITY;

    // Unusable locked placeholder hash until official sets their own password via activation link
    const lockedPlaceholderHash = await hashPassword(generateSecureToken(32));

    const approvedOutcome = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { email: existing.intendedEmail } });
      if (!user) {
        user = await tx.user.create({
          data: {
            email: existing.intendedEmail,
            mobile: existing.mobile,
            passwordHash: lockedPlaceholderHash,
            primaryRole: roleType,
            status: UserStatus.PENDING_VERIFICATION, // Activated strictly after official opens activation link and sets password!
            districtId: district.id,
            departmentId: department.id,
            profile: {
              create: {
                fullName: existing.fullName,
                designation: existing.designation,
                employeeId: existing.employeeCode,
                address: existing.officeAddress,
              },
            },
          },
        });
        await tx.userRole.create({
          data: { userId: user.id, roleId: role.id, districtId: district.id },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            primaryRole: roleType,
            status: UserStatus.PENDING_VERIFICATION,
            districtId: district.id,
            departmentId: department.id,
          },
        });
      }

      const existingOfficer = await tx.officer.findUnique({ where: { userId: user.id } });
      if (!existingOfficer) {
        await tx.officer.create({
          data: {
            userId: user.id,
            districtId: district.id,
            departmentId: department.id,
            fullName: existing.fullName,
            designation: existing.designation,
            recordCategory: 'AUTHORITY_USER',
            officeAddress: existing.officeAddress,
            officialEmail: existing.intendedEmail,
            officialPhone: existing.mobile,
            employeeCode: existing.employeeCode,
            proofDocumentPath: existing.supportingDocPath,
            approvalStatus: OfficerApprovalStatus.APPROVED,
            verificationStatus: VerificationStatus.VERIFIED,
            lastVerifiedDate: new Date(),
            isPublicDirectory: false,
            recordHistory: [
              { timestamp: new Date().toISOString(), actorId: req.user!.id, event: 'APPROVED_VIA_VERIFICATION_QUEUE', requestId: existing.id },
            ] as Prisma.InputJsonValue,
          },
        });
      } else {
        await tx.officer.update({
          where: { id: existingOfficer.id },
          data: {
            districtId: district.id,
            departmentId: department.id,
            approvalStatus: OfficerApprovalStatus.APPROVED,
            verificationStatus: VerificationStatus.VERIFIED,
            lastVerifiedDate: new Date(),
          },
        });
      }

      const invitation = await tx.authorityInvitation.create({
        data: {
          tokenHash,
          districtId: district.id,
          departmentId: department.id,
          roleId: role.id,
          roleName: role.name,
          intendedEmail: existing.intendedEmail,
          invitationType: 'ACTIVATION_AFTER_APPROVAL',
          jurisdictionNote: parsed.data.adminRemarks || 'Approved via Authority Verification queue',
          requireApproval: false,
          invitedById: req.user!.id,
          redeemedByUserId: user.id,
          status: InvitationStatus.PENDING,
          expiresAt,
        },
      });

      const updatedReq = await tx.authorityAccessRequest.update({
        where: { id },
        data: {
          districtId: district.id,
          departmentId: department.id,
          requestedRoleName: role.name,
          verificationStatus: AuthorityRequestStatus.APPROVED,
          adminRemarks: parsed.data.adminRemarks || 'Approved; single-use activation link dispatched.',
          reviewedById: req.user!.id,
          reviewedAt: new Date(),
          invitationId: invitation.id,
        },
      });

      return { updatedReq, invitation, user };
    });

    const activationUrl = `${env.FRONTEND_URL}/authority/activate?token=${rawActivationToken}`;
    const activationEmail = buildBilingualEmail({
      templateKey: 'AUTHORITY_ACTIVATION',
      language: 'en',
      data: {
        fullName: existing.fullName,
        districtName: district.nameEn,
        departmentName: department.nameEn,
        roleName: role.displayName,
        expiresAt: expiresAt.toISOString(),
        activationUrl,
      },
    });
    const emailResult = await dispatchEmail({
      recipientEmail: existing.intendedEmail,
      recipientType: 'AUTHORITY',
      language: 'en',
      templateKey: 'AUTHORITY_ACTIVATION',
      ...activationEmail,
      idempotencyKey: `authority-activation:${approvedOutcome.invitation.id}`,
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'AUTHORITY_REQUEST_APPROVED',
      entityType: 'AuthorityAccessRequest',
      entityId: id,
      districtId: district.id,
      metadata: {
        departmentId: department.id,
        roleName: role.name,
        invitationId: approvedOutcome.invitation.id,
        emailStatus: emailResult.status,
      },
      ipAddress: req.ip,
    });

    return ok(
      res,
      {
        request: approvedOutcome.updatedReq,
        emailStatus: emailResult.status,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
        devActivationUrl: activationUrl,
        activationToken: rawActivationToken,
      },
      `Authority request approved and single-use password setup link generated. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Step 5a: Validate single-use activation link before allowing password setup.
 */
authorityVerificationRouter.get('/activate/:token', async (req, res, next) => {
  try {
    const tokenHash = sha256(String(req.params.token));
    const inv = await prisma.authorityInvitation.findUnique({
      where: { tokenHash },
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });
    if (!inv) return fail(res, 404, 'ACTIVATION_INVALID', 'Activation link is invalid.');
    if (inv.status === InvitationStatus.REVOKED) return fail(res, 410, 'ACTIVATION_REVOKED', 'Activation link was revoked.');
    if (inv.status !== InvitationStatus.PENDING || inv.redeemedAt) {
      return fail(res, 410, 'ACTIVATION_ALREADY_USED', 'This single-use activation link has already been used.');
    }
    if (inv.expiresAt <= new Date()) {
      await prisma.authorityInvitation.update({ where: { id: inv.id }, data: { status: InvitationStatus.EXPIRED } });
      return fail(res, 410, 'ACTIVATION_EXPIRED', 'This activation link has expired.');
    }

    return ok(res, {
      valid: true,
      intendedEmail: inv.intendedEmail,
      roleName: inv.roleName,
      district: inv.district,
      department: inv.department,
      expiresAt: inv.expiresAt,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Step 5b & 6: Official opens link, sets own strong password -> consumes single-use link & enables dashboard access.
 */
authorityVerificationRouter.post('/activate', authRateLimiter, async (req, res, next) => {
  try {
    const schema = z
      .object({
        token: z.string().min(20),
        intendedEmail: z.string().trim().email().toLowerCase(),
        password: z.string().min(8).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/),
        confirmPassword: z.string(),
      })
      .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Provide matching strong password (8+ chars, upper, lower, digit).', parsed.error.flatten().fieldErrors);
    }

    const tokenHash = sha256(parsed.data.token);
    const inv = await prisma.authorityInvitation.findUnique({ where: { tokenHash } });
    if (!inv) return fail(res, 404, 'ACTIVATION_INVALID', 'Invalid activation token.');
    if (inv.status === InvitationStatus.REVOKED) return fail(res, 410, 'ACTIVATION_REVOKED', 'Activation link revoked.');
    if (inv.status !== InvitationStatus.PENDING || inv.redeemedAt) {
      return fail(res, 410, 'ACTIVATION_ALREADY_USED', 'Activation link already consumed.');
    }
    if (inv.expiresAt <= new Date()) {
      await prisma.authorityInvitation.update({ where: { id: inv.id }, data: { status: InvitationStatus.EXPIRED } });
      return fail(res, 410, 'ACTIVATION_EXPIRED', 'Activation link expired.');
    }
    if (inv.intendedEmail.toLowerCase() !== parsed.data.intendedEmail) {
      return fail(res, 403, 'EMAIL_MISMATCH', 'Entered email does not match the verified authority account.');
    }
    if (!inv.redeemedByUserId) {
      return fail(res, 400, 'ACCOUNT_NOT_LINKED', 'No approved user linked to this activation token.');
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const claim = await tx.authorityInvitation.updateMany({
        where: { id: inv.id, status: InvitationStatus.PENDING, redeemedAt: null },
        data: { status: InvitationStatus.APPROVED, redeemedAt: new Date() },
      });
      if (claim.count !== 1) throw new Error('ACTIVATION_RACE_LOST');

      await tx.user.update({
        where: { id: inv.redeemedByUserId! },
        data: {
          passwordHash,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: new Date(),
        },
      });
    });

    await recordAuditLog({
      actorUserId: inv.redeemedByUserId,
      action: 'AUTHORITY_ACCOUNT_ACTIVATED',
      entityType: 'AuthorityInvitation',
      entityId: inv.id,
      districtId: inv.districtId,
      ipAddress: req.ip,
    });

    return ok(res, { activated: true }, 'Account activated! You may now log in with your email and new password.');
  } catch (err: any) {
    if (err?.message === 'ACTIVATION_RACE_LOST') {
      return fail(res, 410, 'ACTIVATION_ALREADY_USED', 'This activation link has already been used.');
    }
    next(err);
  }
});

/**
 * Admin Action: Resend single-use activation link (invalidating previous unredeemed activation link).
 */
authorityVerificationRouter.post('/:id/resend-activation', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const reqRec = await prisma.authorityAccessRequest.findUnique({
      where: { id },
      include: { district: true, department: true, invitation: true },
    });
    if (!reqRec) return fail(res, 404, 'NOT_FOUND', 'Authority verification request not found.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && reqRec.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }
    if (reqRec.verificationStatus !== AuthorityRequestStatus.APPROVED) {
      return fail(res, 400, 'NOT_APPROVED', 'Only approved authority requests can receive a fresh activation link.');
    }

    const linkedUser = await prisma.user.findUnique({ where: { email: reqRec.intendedEmail } });
    if (!linkedUser) return fail(res, 404, 'USER_NOT_FOUND', 'Linked authority user account not found.');
    if (linkedUser.status === UserStatus.ACTIVE && reqRec.invitation?.redeemedAt) {
      return fail(res, 400, 'ALREADY_ACTIVATED', 'This authority account is already activated. User may log in via /authority/login.');
    }

    const role = await prisma.role.findUnique({ where: { name: reqRec.requestedRoleName } });
    if (!role) return fail(res, 400, 'ROLE_INVALID', 'Assigned role missing.');

    const rawActivationToken = generateSecureToken(32);
    const tokenHash = sha256(rawActivationToken);
    const expiresAt = new Date(Date.now() + 48 * 3600 * 1000);

    const nextInv = await prisma.$transaction(async (tx) => {
      if (reqRec.invitationId) {
        await tx.authorityInvitation.updateMany({
          where: { id: reqRec.invitationId, status: InvitationStatus.PENDING, redeemedAt: null },
          data: { status: InvitationStatus.REVOKED },
        });
      }

      const createdInv = await tx.authorityInvitation.create({
        data: {
          tokenHash,
          districtId: reqRec.districtId,
          departmentId: reqRec.departmentId,
          roleId: role.id,
          roleName: role.name,
          intendedEmail: reqRec.intendedEmail,
          invitationType: 'ACTIVATION_AFTER_APPROVAL',
          jurisdictionNote: 'Resent activation link by Administrator',
          requireApproval: false,
          invitedById: req.user!.id,
          redeemedByUserId: linkedUser.id,
          status: InvitationStatus.PENDING,
          expiresAt,
        },
      });

      await tx.authorityAccessRequest.update({
        where: { id: reqRec.id },
        data: { invitationId: createdInv.id, adminRemarks: 'Fresh activation link dispatched by Administrator.' },
      });

      return createdInv;
    });

    const activationUrl = `${env.FRONTEND_URL}/authority/activate?token=${rawActivationToken}`;
    const emailMsg = buildBilingualEmail({
      templateKey: 'AUTHORITY_ACTIVATION',
      language: 'en',
      data: {
        fullName: reqRec.fullName,
        districtName: reqRec.district.nameEn,
        departmentName: reqRec.department.nameEn,
        roleName: role.displayName,
        expiresAt: expiresAt.toISOString(),
        activationUrl,
      },
    });
    const emailResult = await dispatchEmail({
      recipientEmail: reqRec.intendedEmail,
      recipientType: 'AUTHORITY',
      language: 'en',
      templateKey: 'AUTHORITY_ACTIVATION',
      ...emailMsg,
      idempotencyKey: `authority-activation-resend:${nextInv.id}:${Date.now()}`,
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'AUTHORITY_ACTIVATION_RESENT',
      entityType: 'AuthorityAccessRequest',
      entityId: reqRec.id,
      districtId: reqRec.districtId,
      metadata: { invitationId: nextInv.id, emailStatus: emailResult.status },
      ipAddress: req.ip,
    });

    return ok(
      res,
      {
        invitationId: nextInv.id,
        emailStatus: emailResult.status,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
        sent: false,
        devActivationUrl: activationUrl,
        activationToken: rawActivationToken,
      },
      `Single-use activation link generated. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Admin Action: Revoke pending activation link and/or approved authority dashboard access immediately.
 */
authorityVerificationRouter.post('/:id/revoke', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const schema = z.object({ reason: z.string().trim().min(3).max(500) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'REMARKS_REQUIRED', 'Provide a revocation reason (min 3 characters).');

    const reqRec = await prisma.authorityAccessRequest.findUnique({ where: { id } });
    if (!reqRec) return fail(res, 404, 'NOT_FOUND', 'Authority request not found.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && reqRec.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const linkedUser = await prisma.user.findUnique({ where: { email: reqRec.intendedEmail } });
    await prisma.$transaction(async (tx) => {
      await tx.authorityAccessRequest.update({
        where: { id },
        data: {
          verificationStatus: AuthorityRequestStatus.SUSPENDED,
          adminRemarks: `REVOKED: ${parsed.data.reason}`,
          reviewedById: req.user!.id,
          reviewedAt: new Date(),
        },
      });
      if (reqRec.invitationId) {
        await tx.authorityInvitation.updateMany({
          where: { id: reqRec.invitationId, status: InvitationStatus.PENDING },
          data: { status: InvitationStatus.REVOKED },
        });
      }
      if (linkedUser) {
        await tx.user.update({ where: { id: linkedUser.id }, data: { status: UserStatus.REVOKED } });
        await tx.session.updateMany({ where: { userId: linkedUser.id, revokedAt: null }, data: { revokedAt: new Date() } });
        await tx.officer.updateMany({ where: { userId: linkedUser.id }, data: { approvalStatus: OfficerApprovalStatus.REVOKED } });
      }
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'AUTHORITY_ACCESS_REVOKED',
      entityType: 'AuthorityAccessRequest',
      entityId: id,
      districtId: reqRec.districtId,
      metadata: { reason: parsed.data.reason },
      ipAddress: req.ip,
    });

    return ok(res, { revoked: true }, 'Authority invitation and access permanently revoked.');
  } catch (err) {
    next(err);
  }
});
