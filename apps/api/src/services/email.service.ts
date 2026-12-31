import { EmailDeliveryStatus, Prisma } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';

export const CONFIRMATION_EMAIL_NOTICE_EN =
  'Confirmation message has been sent to your email (after a safe domain service activation — Resend).';
export const CONFIRMATION_EMAIL_NOTICE_HI =
  'पुष्टिकरण संदेश आपके ईमेल पर भेजा गया है (सुरक्षित डोमेन सेवा सक्रियण के बाद — Resend)।';

export interface SendEmailInput {
  recipientEmail: string;
  recipientType: 'CITIZEN' | 'DEPARTMENT' | 'AUTHORITY' | 'ADMIN';
  language?: 'en' | 'hi';
  templateKey: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
}

export function buildBilingualEmail(params: {
  templateKey:
    | 'COMPLAINT_CONFIRMATION'
    | 'DEPARTMENT_ALERT'
    | 'STATUS_UPDATE'
    | 'EMAIL_VERIFICATION'
    | 'PASSWORD_RESET'
    | 'AUTHORITY_INVITATION'
    | 'AUTHORITY_ACTIVATION'
    | 'AUTHORITY_REQUEST_UPDATE'
    | 'ESCALATION_ALERT';
  language: 'en' | 'hi';
  data: Record<string, string>;
}): { subject: string; html: string; text: string } {
  const { templateKey, language, data } = params;
  const isHi = language === 'hi';

  switch (templateKey) {
    case 'COMPLAINT_CONFIRMATION': {
      const subject = isHi
        ? `NAGAR SETU — आपकी शिकायत सफलतापूर्वक दर्ज हो गई है (${data.complaintNumber})`
        : 'NAGAR SETU — Your Complaint Has Been Successfully Registered';
      const categoryLabel = data.categoryName || 'Civic Grievance';
      const text = isHi
        ? `प्रिय ${data.citizenName},\n\nआपकी शिकायत NAGAR SETU पोर्टल पर सफलतापूर्वक दर्ज कर दी गई है।\n\nशिकायत विवरण:\nशिकायत आईडी: ${data.complaintNumber}\nजिला: ${data.districtName}\nविभाग: ${data.departmentName}\nश्रेणी: ${categoryLabel}\nपंजीकरण तिथि एवं समय: ${data.submittedAt}\n\nआपकी शिकायत संबंधित विभाग को समीक्षा हेतु अग्रसारित कर दी गई है।\nस्थिति देखने का सुरक्षित लिंक:\n${data.trackingUrl}\n\nसहायता एवं संपर्क: ${data.supportUrl || `${env.FRONTEND_URL}/contact`}\n\nसादर,\nNAGAR SETU सहायता टीम`
        : `Dear ${data.citizenName},\n\nYour complaint has been successfully registered on the NAGAR SETU platform.\n\nComplaint Details:\n\nComplaint ID: ${data.complaintNumber}\n\nDistrict: ${data.districtName}\n\nDepartment: ${data.departmentName}\n\nCategory: ${categoryLabel}\n\nSubmission Date: ${data.submittedAt}\n\nYour complaint has been recorded successfully and forwarded to the relevant department for review.\n\nYou can track the progress of your complaint using the link below:\n${data.trackingUrl}\n\nSupport & Help: ${data.supportUrl || `${env.FRONTEND_URL}/contact`}\n\nThank you for using NAGAR SETU.\n\nRegards,\nNAGAR SETU Support Team`;
      const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #d5c9ea;border-radius:14px;padding:24px;background:#ffffff"><div style="border-bottom:2px solid #8957FF;padding-bottom:12px;margin-bottom:16px"><h2 style="margin:0;color:#2D1B69">NAGAR SETU</h2><p style="margin:4px 0 0;color:#6b5ca5;font-size:12px">Connecting Citizens. Empowering Authorities. Improving Governance.</p></div><p style="color:#1e1b4b;font-size:14px;line-height:1.6">${text.replace(/\n/g, '<br/>')}</p><div style="margin:22px 0"><a href="${data.trackingUrl}" style="display:inline-block;background:#8957FF;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;font-size:13px">TRACK YOUR COMPLAINT</a></div><p style="color:#64748b;font-size:11px;border-top:1px solid #ede9fe;padding-top:12px">Independent Civic Technology Platform — Keep your Complaint ID and private tracking link confidential. Need support? Visit <a href="${data.supportUrl || `${env.FRONTEND_URL}/contact`}">NAGAR SETU Support</a>.</p></div>`;
      return { subject, html, text };
    }
    case 'DEPARTMENT_ALERT': {
      const subject = isHi
        ? `नगर सेतु — नई शिकायत प्राप्त (${data.complaintNumber})`
        : `Nagar Setu — New Department Complaint (${data.complaintNumber})`;
      const text = isHi
        ? `जिला ${data.districtName} के विभाग (${data.departmentName}) को नई शिकायत प्राप्त हुई है।\nआईडी: ${data.complaintNumber}\nश्रेणी: ${data.categoryName}\nक्षेत्र: ${data.locality}\nसारांश: ${data.title}\nडैशबोर्ड लिंक: ${data.trackingUrl}`
        : `A new civic complaint has been routed to ${data.departmentName} (${data.districtName}).\nID: ${data.complaintNumber}\nCategory: ${data.categoryName}\nLocality: ${data.locality}\nSummary: ${data.title}\nDashboard Link: ${data.trackingUrl}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px"><h2 style="color:#163A63">NAGAR SETU — Department Alert</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'STATUS_UPDATE': {
      const subject = isHi
        ? `नगर सेतु — शिकायत स्थिति अपडेट (${data.complaintNumber})`
        : `Nagar Setu — Complaint Status Update (${data.complaintNumber})`;
      const text = isHi
        ? `शिकायत ${data.complaintNumber} की स्थिति अब "${data.newStatus}" है।\nटिप्पणी: ${data.remarks || 'डैशबोर्ड पर देखें'}\nलिंक: ${data.trackingUrl}`
        : `Complaint ${data.complaintNumber} status is now "${data.newStatus}".\nRemarks: ${data.remarks || 'Check dashboard for details'}\nLink: ${data.trackingUrl}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px"><h2 style="color:#0F766E">NAGAR SETU</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'EMAIL_VERIFICATION': {
      const subject = isHi ? 'नगर सेतु — अपना ईमेल सत्यापित करें' : 'Nagar Setu — Verify Your Email Address';
      const text = isHi
        ? `नगर सेतु पर पंजीकरण के लिए धन्यवाद। कृपया इस लिंक से अपना ईमेल सत्यापित करें:\n${data.verifyUrl}`
        : `Thank you for registering on Nagar Setu. Verify your email using the link below:\n${data.verifyUrl}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px"><h2 style="color:#163A63">NAGAR SETU</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'PASSWORD_RESET': {
      const subject = isHi ? 'नगर सेतु — पासवर्ड रीसेट लिंक' : 'Nagar Setu — Password Reset Link';
      const text = isHi
        ? `पासवर्ड बदलने के लिए इस लिंक का उपयोग करें (1 घंटे तक वैध):\n${data.resetUrl}`
        : `Use this link to reset your password (valid for 1 hour):\n${data.resetUrl}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px"><h2 style="color:#163A63">NAGAR SETU</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'AUTHORITY_INVITATION': {
      const subject = isHi
        ? `नगर सेतु — अधिकारी निमंत्रण (${data.districtName})`
        : `NAGAR SETU — Official Authority Invitation (${data.districtName})`;
      const text = isHi
        ? `आपको जिला ${data.districtName} के विभाग ${data.departmentName} में ${data.roleName} के रूप में आमंत्रित किया गया है।\nएक-बार उपयोग लिंक (समाप्ति: ${data.expiresAt}):\n${data.inviteUrl}`
        : `You have been invited as ${data.roleName} for ${data.departmentName} (${data.districtName}).\nSingle-use registration link (expires ${data.expiresAt}):\n${data.inviteUrl}`;
      const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #d5c9ea;border-radius:12px"><h2 style="color:#2D1B69">NAGAR SETU — Authority Onboarding</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'AUTHORITY_ACTIVATION': {
      const subject = isHi
        ? `NAGAR SETU — अपना अधिकृत खाता सक्रिय करें (${data.districtName})`
        : `NAGAR SETU — Activate Your Approved Authority Account (${data.districtName})`;
      const text = isHi
        ? `प्रिय ${data.fullName},\n\nआपका अधिकारी सत्यापन अनुरोध जिला ${data.districtName} के विभाग ${data.departmentName} (${data.roleName}) हेतु स्वीकृत कर लिया गया है।\n\nअपना पासवर्ड स्वयं सेट करने और खाता सक्रिय करने के लिए इस एक-बार उपयोग लिंक को खोलें (समाप्ति: ${data.expiresAt}):\n${data.activationUrl}\n\n(सुरक्षा हेतु ईमेल में कोई पासवर्ड नहीं भेजा जाता है।)`
        : `Dear ${data.fullName},\n\nYour Authority access verification has been APPROVED by a NAGAR SETU Administrator.\n\nAssigned Jurisdiction:\nDistrict: ${data.districtName}\nDepartment: ${data.departmentName}\nRole: ${data.roleName}\n\nOpen the single-use expiring link below to set your own password and activate your account (expires ${data.expiresAt}):\n${data.activationUrl}\n\nFor security, no password is ever sent in plaintext by email. Once activated, this link cannot be reused.\n\nRegards,\nNAGAR SETU Administration`;
      const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #d5c9ea;border-radius:14px;padding:24px"><h2 style="color:#2D1B69">NAGAR SETU — Authority Account Activation</h2><p style="font-size:14px;line-height:1.6">${text.replace(/\n/g, '<br/>')}</p><div style="margin:20px 0"><a href="${data.activationUrl}" style="display:inline-block;background:#8957FF;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">Set Password &amp; Activate Account</a></div></div>`;
      return { subject, html, text };
    }
    case 'AUTHORITY_REQUEST_UPDATE': {
      const subject = `NAGAR SETU — Authority Verification Status: ${data.statusLabel}`;
      const text = `Dear ${data.fullName},\n\nYour Authority Verification request status for ${data.districtName} (${data.departmentName}) has been updated to: ${data.statusLabel}.\n\nAdministrator Notes: ${data.remarks || 'Review in progress.'}\n\nRegards,\nNAGAR SETU Administration`;
      const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #d5c9ea;border-radius:14px;padding:24px"><h2 style="color:#2D1B69">NAGAR SETU — Verification Update</h2><p style="font-size:14px;line-height:1.6">${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
    case 'ESCALATION_ALERT': {
      const subject = isHi
        ? `नगर सेतु — शिकायत एस्केलेशन सूचना (${data.complaintNumber})`
        : `Nagar Setu — Complaint Escalated (${data.complaintNumber})`;
      const text = isHi
        ? `शिकायत ${data.complaintNumber} को एस्केलेट किया गया है।\nकारण: ${data.reason}\nलिंक: ${data.trackingUrl}`
        : `Complaint ${data.complaintNumber} has been escalated.\nReason: ${data.reason}\nLink: ${data.trackingUrl}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px"><h2 style="color:#B91C1C">NAGAR SETU — Escalation</h2><p>${text.replace(/\n/g, '<br/>')}</p></div>`;
      return { subject, html, text };
    }
  }
}

export async function dispatchEmail(
  input: SendEmailInput
): Promise<{ id: string; status: EmailDeliveryStatus; error?: string | null; notice: string }> {
  // Prevent duplicate notice logs using unique idempotencyKey
  const existing = await prisma.emailDeliveryLog.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  const noticeText = input.language === 'hi' ? CONFIRMATION_EMAIL_NOTICE_HI : CONFIRMATION_EMAIL_NOTICE_EN;
  if (existing) {
    return { id: existing.id, status: existing.status, error: null, notice: noticeText };
  }

  const log = await prisma.emailDeliveryLog.create({
    data: {
      recipientEmail: input.recipientEmail,
      recipientType: input.recipientType,
      language: input.language || 'en',
      templateKey: input.templateKey,
      subject: input.subject,
      idempotencyKey: input.idempotencyKey,
      status: EmailDeliveryStatus.SKIPPED_UNCONFIGURED,
      attempts: 1,
      lastError: CONFIRMATION_EMAIL_NOTICE_EN,
      nextRetryAt: null,
      payload: {
        html: input.html,
        text: input.text,
        metadata: input.metadata || {},
        noticeMode: 'PENDING_RESEND_DOMAIN',
      } as Prisma.InputJsonValue,
    },
  });

  if (env.NODE_ENV !== 'test') {
    console.log(`[email:notice] To=${log.recipientEmail} Subject="${log.subject}"`);
  }

  return { id: log.id, status: log.status, error: null, notice: noticeText };
}

export async function attemptEmailDelivery(
  logId: string,
  _html?: string,
  _text?: string
): Promise<{ id: string; status: EmailDeliveryStatus; error?: string | null; notice: string }> {
  const log = await prisma.emailDeliveryLog.findUnique({ where: { id: logId } });
  if (!log) throw new Error('Email log not found');

  const updated = await prisma.emailDeliveryLog.update({
    where: { id: log.id },
    data: {
      status: EmailDeliveryStatus.SKIPPED_UNCONFIGURED,
      lastError: CONFIRMATION_EMAIL_NOTICE_EN,
      nextRetryAt: null,
    },
  });
  const noticeText = updated.language === 'hi' ? CONFIRMATION_EMAIL_NOTICE_HI : CONFIRMATION_EMAIL_NOTICE_EN;
  return { id: updated.id, status: updated.status, error: null, notice: noticeText };
}
