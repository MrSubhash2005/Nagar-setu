import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';
import { createCaptchaChallenge } from '../src/services/captcha.service';
import { hashPassword } from '../src/utils/crypto';
import { processSlaAndEmailCycle } from '../src/jobs/slaWorker';

const app = createApp();

function solveLocalCaptcha(): string {
  const ch = createCaptchaChallenge();
  if (ch.mode !== 'local-dev-challenge' || !ch.prompt) return 'test-token';
  const [a, b] = ch.prompt.split('+').map((s) => Number(s.trim()));
  return `${ch.challengeId}:${a + b}:${ch.expiresAt}:${ch.signature}`;
}

describe('NAGAR SETU — Backend API, DB, Security & Concurrency Integration Tests', () => {
  let gkpDistrict: any;
  let lkoDistrict: any;
  let gkpPwdDept: any;
  let lkoNagarDept: any;
  let roadCategory: any;

  let adminAgent = request.agent(app);
  let citizenAAgent = request.agent(app);
  let citizenBAgent = request.agent(app);
  let authorityAgent = request.agent(app);

  let citizenAEmail = `cit_a_${Date.now()}@test.local`;
  let citizenBEmail = `cit_b_${Date.now()}@test.local`;
  let authEmail = `auth_gkp_${Date.now()}@test.local`;
  let adminEmail = `test_superadmin_${Date.now()}@test.local`;
  const testPass = 'StrongPass123!';

  let createdComplaintId = '';
  let createdComplaintNumber = '';

  beforeAll(async () => {
    gkpDistrict = await prisma.district.findUniqueOrThrow({ where: { code: 'GKP' } });
    lkoDistrict = await prisma.district.findUniqueOrThrow({ where: { code: 'LKO' } });
    gkpPwdDept = await prisma.department.findUniqueOrThrow({
      where: { districtId_code: { districtId: gkpDistrict.id, code: 'PWD' } },
    });
    lkoNagarDept = await prisma.department.findUniqueOrThrow({
      where: { districtId_code: { districtId: lkoDistrict.id, code: 'NAGAR_NIGAM' } },
    });
    roadCategory = await prisma.departmentCategory.findUniqueOrThrow({ where: { code: 'ROAD_DAMAGE' } });

    // Create dedicated test Super Admin in DB (without relying on hardcoded password in repo)
    const pwdHash = await hashPassword(testPass);
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: pwdHash,
        primaryRole: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        profile: { create: { fullName: 'Test Super Admin' } },
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('verifies 10 UP districts, divisions, categories, and public health endpoint', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.data.databaseConnected).toBe(true);

    const districtsResp = await request(app).get('/api/districts');
    expect(districtsResp.status).toBe(200);
    expect(districtsResp.body.data.length).toBeGreaterThanOrEqual(10);

    const catsResp = await request(app).get('/api/departments/categories');
    expect(catsResp.status).toBe(200);
    expect(catsResp.body.data.length).toBeGreaterThanOrEqual(16);
  });

  it('enforces CAPTCHA missing, CAPTCHA invalid, duplicate email rejection, and email verification', async () => {
    // Missing CAPTCHA -> 400
    const missingCap = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen A',
      email: citizenAEmail,
      mobile: `98${String(Date.now()).slice(-8)}`,
      password: testPass,
      confirmPassword: testPass,
      districtId: gkpDistrict.id,
      preferredLanguage: 'en',
      captchaToken: '',
    });
    expect(missingCap.status).toBe(400);

    // Invalid CAPTCHA -> 403
    const badCap = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen A',
      email: citizenAEmail,
      mobile: `98${String(Date.now()).slice(-8)}`,
      password: testPass,
      confirmPassword: testPass,
      districtId: gkpDistrict.id,
      preferredLanguage: 'en',
      captchaToken: 'fake:1:9999999999999:invalidsig',
    });
    expect(badCap.status).toBe(403);

    // Valid Citizen A registration
    const mobileA = `98${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    const regA = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen A',
      email: citizenAEmail,
      mobile: mobileA,
      password: testPass,
      confirmPassword: testPass,
      districtId: gkpDistrict.id,
      preferredLanguage: 'en',
      captchaToken: solveLocalCaptcha(),
    });
    expect(regA.status).toBe(201);
    expect(regA.body.data.requiresEmailVerification).toBe(true);
    const verifyTokenA = regA.body.data.devVerificationToken;
    expect(verifyTokenA).toBeTruthy();

    // Duplicate email rejected -> 409
    const dupReg = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen Dup',
      email: citizenAEmail,
      mobile: `97${String(Math.floor(10000000 + Math.random() * 89999999))}`,
      password: testPass,
      confirmPassword: testPass,
      districtId: gkpDistrict.id,
      preferredLanguage: 'en',
      captchaToken: solveLocalCaptcha(),
    });
    expect(dupReg.status).toBe(409);

    // Login before verification blocked -> 403
    const preVerifyLogin = await citizenAAgent.post('/api/auth/login').send({
      identifier: citizenAEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(preVerifyLogin.status).toBe(403);

    // Verify Email
    const verResp = await request(app).post('/api/auth/verify-email').send({ token: verifyTokenA });
    expect(verResp.status).toBe(200);

    // Login Citizen A succeeds
    const loginA = await citizenAAgent.post('/api/auth/login').send({
      identifier: citizenAEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(loginA.status).toBe(200);

    // Register & verify Citizen B
    const mobileB = `96${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    const regB = await request(app).post('/api/auth/register').send({
      fullName: 'Citizen B',
      email: citizenBEmail,
      mobile: mobileB,
      password: testPass,
      confirmPassword: testPass,
      districtId: lkoDistrict.id,
      preferredLanguage: 'hi',
      captchaToken: solveLocalCaptcha(),
    });
    await request(app).post('/api/auth/verify-email').send({ token: regB.body.data.devVerificationToken });
    await citizenBAgent.post('/api/auth/login').send({
      identifier: citizenBEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
  });

  it('enforces admin portal separation, one-time authority invite, revocation, and approval', async () => {
    // Citizen cannot use admin login -> 401
    const citOnAdmin = await request(app).post('/api/auth/admin/login').send({
      identifier: citizenAEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(citOnAdmin.status).toBe(401);

    // Citizen cannot access admin overview -> 403
    const citAdminOverview = await citizenAAgent.get('/api/admin/overview');
    expect(citAdminOverview.status).toBe(403);

    // Admin logs in
    const adminLogin = await adminAgent.post('/api/auth/admin/login').send({
      identifier: adminEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(adminLogin.status).toBe(200);

    // Create & revoke an invite
    const revokeInv = await adminAgent.post('/api/invitations').send({
      districtId: gkpDistrict.id,
      departmentId: gkpPwdDept.id,
      intendedEmail: 'revoked@test.local',
      roleName: 'AUTHORITY',
      sendEmail: false,
    });
    expect(revokeInv.status).toBe(201);
    const revokeRes = await adminAgent.post(`/api/invitations/${revokeInv.body.data.id}/revoke`).send({ reason: 'Test revoke' });
    expect(revokeRes.status).toBe(200);
    const validateRevoked = await request(app).get(`/api/invitations/validate/${revokeInv.body.data.token}`);
    expect(validateRevoked.status).toBe(410);

    // Create real invite for Gorakhpur PWD
    const invResp = await adminAgent.post('/api/invitations').send({
      districtId: gkpDistrict.id,
      departmentId: gkpPwdDept.id,
      intendedEmail: authEmail,
      roleName: 'AUTHORITY',
      requireApproval: true,
      sendEmail: false,
    });
    expect(invResp.status).toBe(201);
    const rawToken = invResp.body.data.token;

    // Intended email mismatch rejected -> 403
    const mismatchResp = await request(app).post('/api/invitations/redeem').send({
      token: rawToken,
      intendedEmail: 'wrong@test.local',
      fullName: 'Officer One',
      mobile: '9450001122',
      password: testPass,
      designation: 'Assistant Engineer',
      employeeCode: 'PWD-GKP-101',
    });
    expect(mismatchResp.status).toBe(403);

    // Valid redemption -> PENDING_APPROVAL
    const redeemResp = await request(app).post('/api/invitations/redeem').send({
      token: rawToken,
      intendedEmail: authEmail,
      fullName: 'Er. Test Officer',
      mobile: `94${String(Math.floor(10000000 + Math.random() * 89999999))}`,
      password: testPass,
      designation: 'Executive Engineer',
      employeeCode: 'PWD-GKP-202',
    });
    expect(redeemResp.status).toBe(201);
    expect(redeemResp.body.data.approvalStatus).toBe('PENDING_APPROVAL');

    // Reuse rejected -> 410
    const reuseResp = await request(app).post('/api/invitations/redeem').send({
      token: rawToken,
      intendedEmail: authEmail,
      fullName: 'Dup',
      mobile: '9450009988',
      password: testPass,
      designation: 'JE',
      employeeCode: 'PWD-000',
    });
    expect(reuseResp.status).toBe(410);

    // Login before approval blocked -> 403
    const preApproveLogin = await authorityAgent.post('/api/auth/login').send({
      identifier: authEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(preApproveLogin.status).toBe(403);

    // Admin approves -> Authority login succeeds!
    const approveResp = await adminAgent.post(`/api/invitations/${invResp.body.data.id}/approve`).send({ approved: true });
    expect(approveResp.status).toBe(200);

    const authLogin = await authorityAgent.post('/api/auth/login').send({
      identifier: authEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(authLogin.status).toBe(200);
  });

  it('generates unique sequential Complaint IDs under concurrent submissions and enforces district/role isolation', async () => {
    // 8 concurrent submissions to Gorakhpur Rural -> routed to GKP PWD
    const payloads = Array.from({ length: 8 }).map((_, i) =>
      citizenAAgent.post('/api/complaints').send({
        districtId: gkpDistrict.id,
        areaType: 'RURAL',
        locality: `Block Khorabar Spot ${i}`,
        categoryId: roadCategory.id,
        title: `Concurrent road pothole test #${i} <script>alert(1)</script>`,
        description: `Detailed road damage issue number ${i} with safety risk on approach road.`,
        manualAddress: `Village Khorabar ${i}, Gorakhpur`,
        preferredLanguage: 'en',
        gpsConsentGranted: false,
      })
    );

    const results = await Promise.all(payloads);
    const numbers = results.map((r) => {
      expect(r.status).toBe(201);
      expect(r.body.data.title).not.toContain('<script>'); // XSS escaped
      expect(r.body.data.complaintNumber).toMatch(/^NS-GKP-\d{4}-\d{6}$/);
      return r.body.data.complaintNumber;
    });

    // All 8 IDs must be strictly unique
    expect(new Set(numbers).size).toBe(8);
    createdComplaintId = results[0].body.data.id;
    createdComplaintNumber = results[0].body.data.complaintNumber;

    // Citizen B cannot view Citizen A's complaint -> 403
    const crossCitizen = await citizenBAgent.get(`/api/complaints/${createdComplaintId}`);
    expect(crossCitizen.status).toBe(403);

    // Citizen B submits a Lucknow Urban complaint -> routed to LKO NAGAR_NIGAM (different district/dept from GKP PWD!)
    const lkoCmp = await citizenBAgent.post('/api/complaints').send({
      districtId: lkoDistrict.id,
      areaType: 'URBAN',
      locality: 'Gomti Nagar',
      categoryId: roadCategory.id,
      title: 'Urban road crater in Gomti Nagar',
      description: 'Large road crater near Gomti Nagar crossing affecting evening traffic.',
      manualAddress: 'Sector 4, Gomti Nagar, Lucknow',
      preferredLanguage: 'hi',
    });
    expect(lkoCmp.status).toBe(201);
    expect(lkoCmp.body.data.departmentId).toBe(lkoNagarDept.id);

    // Gorakhpur PWD Authority CANNOT access Lucknow Nagar Nigam complaint -> 403
    const crossAuthority = await authorityAgent.get(`/api/complaints/${lkoCmp.body.data.id}`);
    expect(crossAuthority.status).toBe(403);

    // Predictable Complaint ID alone WITHOUT ?access= or auth must be rejected (401)
    const anonTrack = await request(app).get(`/api/complaints/track/${createdComplaintNumber}`);
    expect(anonTrack.status).toBe(401);

    // Citizen owner session can track directly without query token and gets NO raw citizen PII fields
    const ownerTrack = await citizenAAgent.get(`/api/complaints/track/${createdComplaintNumber}`);
    expect(ownerTrack.status).toBe(200);
    expect(ownerTrack.body.data.citizen).toBeUndefined();
    expect(ownerTrack.body.data.manualAddress).toBeUndefined();

    // Confirmation notice recorded in DB cleanly without external mail server dependency
    expect(results[0].body.data.emailDelivery.sent).toBe(false);
    expect(results[0].body.data.emailDelivery.noticeMode).toBe('PENDING_RESEND_DOMAIN');
    expect(results[0].body.data.emailDelivery.notice).toContain('after a safe domain service activation — Resend');
    expect(results[0].body.message).toContain('after a safe domain service activation — Resend');
  });

  it('validates file uploads (rejects malicious spoofed payload, accepts valid PNG, enforces signed download isolation)', async () => {
    // Malicious fake PNG -> rejected
    const fakePng = Buffer.from('#!/bin/sh\nrm -rf /', 'utf8');
    const badUpload = await citizenAAgent
      .post('/api/attachments/upload')
      .field('complaintId', createdComplaintId)
      .field('bucket', 'complaint-photos')
      .attach('file', fakePng, { filename: 'evil.png', contentType: 'image/png' });
    expect(badUpload.status).toBe(400);

    // Valid PNG magic header
    const realPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const okUpload = await citizenAAgent
      .post('/api/attachments/upload')
      .field('complaintId', createdComplaintId)
      .field('bucket', 'complaint-photos')
      .attach('file', realPng, { filename: 'pothole.png', contentType: 'image/png' });
    expect(okUpload.status).toBe(201);
    const attId = okUpload.body.data.id;

    // Citizen B cannot request signed URL -> 403
    const bUrl = await citizenBAgent.get(`/api/attachments/${attId}/signed-url`);
    expect(bUrl.status).toBe(403);

    // Citizen A gets signed URL & downloads cleanly (works with both live Supabase signed URL and local signed URL)
    const aUrl = await citizenAAgent.get(`/api/attachments/${attId}/signed-url`);
    expect(aUrl.status).toBe(200);
    const signedUrl: string = aUrl.body.data.url;
    if (signedUrl.startsWith('http')) {
      const dl = await fetch(signedUrl);
      expect(dl.status).toBe(200);
      const bytes = Buffer.from(await dl.arrayBuffer());
      expect(bytes.equals(realPng)).toBe(true);
      if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && okUpload.body.data.storagePath) {
        const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
        await sb.storage.from(okUpload.body.data.bucket || 'complaint-photos').remove([okUpload.body.data.storagePath]);
      }
    } else {
      const dl = await request(app).get(signedUrl);
      expect(dl.status).toBe(200);
    }
  }, 15000);

  it('runs complete Authority resolution, Citizen feedback, SLA escalation, Audit log & session revocation', async () => {
    // Authority updates status to RESOLVED
    const resResp = await authorityAgent.patch(`/api/complaints/${createdComplaintId}/status`).send({
      status: 'RESOLVED',
      remarks: 'Road patch completed and inspected.',
    });
    expect(resResp.status).toBe(200);

    // Citizen submits feedback
    const fbResp = await citizenAAgent.post(`/api/feedback/complaint/${createdComplaintId}`).send({
      rating: 5,
      comment: 'Prompt repair by Gorakhpur PWD team.',
      isSatisfied: true,
    });
    expect(fbResp.status).toBe(201);

    // Test SLA auto-escalation on an overdue open complaint
    const pastDue = new Date(Date.now() - 3600 * 1000);
    const openCmp = await prisma.complaint.findFirstOrThrow({
      where: { districtId: gkpDistrict.id, status: 'SUBMITTED' },
    });
    await prisma.complaint.update({ where: { id: openCmp.id }, data: { slaDueAt: pastDue } });
    const slaResult = await processSlaAndEmailCycle();
    expect(slaResult.escalated).toBeGreaterThanOrEqual(1);

    // Audit log recorded actions and cannot be deleted
    const auditResp = await adminAgent.get('/api/audit');
    expect(auditResp.status).toBe(200);
    expect(auditResp.body.data.length).toBeGreaterThan(0);

    const deleteAudit = await adminAgent.delete(`/api/audit/${auditResp.body.data[0].id}`);
    expect(deleteAudit.status).toBe(404);

    // Session revocation logs out Citizen A
    const sessResp = await citizenAAgent.get('/api/auth/sessions');
    expect(sessResp.status).toBe(200);
    const curSess = sessResp.body.data.find((s: any) => s.isCurrent);
    await citizenAAgent.delete(`/api/auth/sessions/${curSess.id}`);
    const afterRevoke = await citizenAAgent.get('/api/auth/me');
    expect(afterRevoke.status).toBe(401);
  });

  it('verifies Citizen Confirmation Email subject, cryptographic ?access= tracking token, Authority Verification queue + single-use activation, and directory MPs/MLAs', async () => {
    // 1. Verify exact formal email subject & trackingAccessToken created for complaint
    const cmpRecord = await prisma.complaint.findUniqueOrThrow({ where: { id: createdComplaintId } });
    expect(cmpRecord.trackingAccessToken).toBeTruthy();

    const confLog = await prisma.emailDeliveryLog.findFirst({
      where: {
        templateKey: 'COMPLAINT_CONFIRMATION',
        subject: 'NAGAR SETU — Your Complaint Has Been Successfully Registered',
      },
      orderBy: { createdAt: 'desc' },
    });
    expect(confLog).toBeTruthy();

    // Tampered ?access= rejected -> 403; Valid ?access= accepted -> 200
    const badTrack = await request(app).get(`/api/complaints/track/${createdComplaintNumber}?access=tamperedtoken`);
    expect(badTrack.status).toBe(403);
    const validTrack = await request(app).get(
      `/api/complaints/track/${createdComplaintNumber}?access=${cmpRecord.trackingAccessToken}`
    );
    expect(validTrack.status).toBe(200);

    // 2. Authority Request Access -> Admin Verification Queue -> Single-Use Activation Link (zero plaintext passwords)
    const reqEmail = `verif_auth_${Date.now()}@up.example.gov.in`;
    const reqMobile = `93${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    const reqResp = await request(app).post('/api/authority-requests').send({
      intendedEmail: reqEmail,
      fullName: 'Er. Verified Officer',
      mobile: reqMobile,
      designation: 'Sub-Divisional Officer',
      employeeCode: `SDO-LKO-${Date.now()}`,
      districtId: lkoDistrict.id,
      departmentId: lkoNagarDept.id,
      requestedRoleName: 'AUTHORITY',
      officeAddress: 'Nagar Nigam Lalbagh, Lucknow',
      captchaToken: solveLocalCaptcha(),
    });
    expect(reqResp.status).toBe(201);
    const reqId = reqResp.body.data.id;

    // Citizen/anonymous cannot view Admin verification queue
    const anonQueue = await request(app).get('/api/authority-requests');
    expect(anonQueue.status).toBe(401);

    // Admin transitions PENDING -> UNDER_REVIEW -> APPROVE
    const underRev = await adminAgent.patch(`/api/authority-requests/${reqId}/review`).send({
      action: 'UNDER_REVIEW',
      adminRemarks: 'Verifying employee code with Nagar Nigam directory.',
    });
    expect(underRev.status).toBe(200);
    expect(underRev.body.data.verificationStatus).toBe('UNDER_REVIEW');

    const approveAct = await adminAgent.patch(`/api/authority-requests/${reqId}/review`).send({
      action: 'APPROVE',
      districtId: lkoDistrict.id,
      departmentId: lkoNagarDept.id,
      roleName: 'AUTHORITY',
      adminRemarks: 'Verified and approved.',
    });
    expect(approveAct.status).toBe(200);
    const actToken = approveAct.body.data.activationToken;
    expect(actToken).toBeTruthy();

    // Validate token, reject email mismatch, activate with password, reject reuse
    const valAct = await request(app).get(`/api/authority-requests/activate/${actToken}`);
    expect(valAct.status).toBe(200);

    const wrongEmailAct = await request(app).post('/api/authority-requests/activate').send({
      token: actToken,
      intendedEmail: 'wrong@up.gov.in',
      password: testPass,
      confirmPassword: testPass,
    });
    expect(wrongEmailAct.status).toBe(403);

    const okAct = await request(app).post('/api/authority-requests/activate').send({
      token: actToken,
      intendedEmail: reqEmail,
      password: testPass,
      confirmPassword: testPass,
    });
    expect(okAct.status).toBe(200);

    const reuseAct = await request(app).post('/api/authority-requests/activate').send({
      token: actToken,
      intendedEmail: reqEmail,
      password: testPass,
      confirmPassword: testPass,
    });
    expect(reuseAct.status).toBe(410);

    // Citizen cannot use Authority Portal Login; Authority logs in cleanly via /api/auth/authority/login
    const citOnAuthority = await request(app).post('/api/auth/authority/login').send({
      identifier: citizenBEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(citOnAuthority.status).toBe(401);

    const verifiedLogin = await request(app).post('/api/auth/authority/login').send({
      identifier: reqEmail,
      password: testPass,
      captchaToken: solveLocalCaptcha(),
    });
    expect(verifiedLogin.status).toBe(200);
    expect(verifiedLogin.body.data.user.district.id).toBe(lkoDistrict.id);
    expect(verifiedLogin.body.data.user.department.id).toBe(lkoNagarDept.id);

    // Admin confirmation notice endpoints report deferred Resend status cleanly + health check verifies DB/integrations
    const healthResp = await request(app).get('/api/health');
    expect(healthResp.status).toBe(200);
    expect(healthResp.body.data.databaseConnected).toBe(true);
    expect(healthResp.body.data.integrations.email.mode).toBe('in-app-notice-pending-resend-domain');

    const resendCmpEmail = await adminAgent.post(`/api/complaints/${createdComplaintId}/resend-confirmation`);
    expect(resendCmpEmail.status).toBe(200);
    expect(resendCmpEmail.body.data.sent).toBe(false);
    expect(resendCmpEmail.body.data.notice).toContain('after a safe domain service activation — Resend');

    const retryEmailLog = await adminAgent.post(`/api/admin/email-logs/${confLog!.id}/retry`);
    expect(retryEmailLog.status).toBe(200);
    expect(retryEmailLog.body.data.sent).toBe(false);
    expect(retryEmailLog.body.data.notice).toContain('after a safe domain service activation — Resend');

    // Admin resend activation link & revoke authority access workflow
    const req2Email = `verif_rev_${Date.now()}@up.example.gov.in`;
    const req2Resp = await request(app).post('/api/authority-requests').send({
      intendedEmail: req2Email,
      fullName: 'Er. Resend & Revoke Officer',
      mobile: `92${String(Math.floor(10000000 + Math.random() * 89999999))}`,
      designation: 'Assistant Engineer',
      employeeCode: `AE-LKO-${Date.now()}`,
      districtId: lkoDistrict.id,
      departmentId: lkoNagarDept.id,
      requestedRoleName: 'AUTHORITY',
      captchaToken: solveLocalCaptcha(),
    });
    expect(req2Resp.status).toBe(201);
    const req2Id = req2Resp.body.data.id;
    const app2Resp = await adminAgent.patch(`/api/authority-requests/${req2Id}/review`).send({ action: 'APPROVE' });
    const oldToken2 = app2Resp.body.data.activationToken;
    const resendActResp = await adminAgent.post(`/api/authority-requests/${req2Id}/resend-activation`);
    expect(resendActResp.status).toBe(200);
    const newToken2 = resendActResp.body.data.activationToken;
    expect(newToken2).toBeTruthy();

    // Old superseded link must be rejected (410); revoke blocks the new one too (410)
    const oldCheck = await request(app).get(`/api/authority-requests/activate/${oldToken2}`);
    expect(oldCheck.status).toBe(410);
    const revokeResp = await adminAgent.post(`/api/authority-requests/${req2Id}/revoke`).send({ reason: 'E2E security check' });
    expect(revokeResp.status).toBe(200);
    const revokedCheck = await request(app).get(`/api/authority-requests/activate/${newToken2}`);
    expect(revokedCheck.status).toBe(410);

    // Admin dashboard password change check
    const nextAdminPwd = 'AdminNewPass99!';
    const chgPwd = await adminAgent.post('/api/auth/change-password').send({
      currentPassword: testPass,
      newPassword: nextAdminPwd,
      confirmPassword: nextAdminPwd,
    });
    expect(chgPwd.status).toBe(200);

    // 3. Know Your City / District Officials + MPs/MLAs + Tourism + Admin Roles/Permissions
    const vnsResp = await request(app).get('/api/districts/varanasi');
    expect(vnsResp.status).toBe(200);
    expect(vnsResp.body.data.officers.some((o: any) => o.recordCategory === 'ELECTED_MP')).toBe(true);
    expect(vnsResp.body.data.officers.some((o: any) => o.recordCategory === 'ELECTED_MLA')).toBe(true);
    expect(vnsResp.body.data.tourismPlaces.length).toBeGreaterThanOrEqual(3);

    const rolesResp = await adminAgent.get('/api/admin/roles-permissions');
    expect(rolesResp.status).toBe(200);
    expect(rolesResp.body.data.securityPosture.passwordHashing).toBe('Argon2id');
  }, 20000);
});
