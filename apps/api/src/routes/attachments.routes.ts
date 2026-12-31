import { Router } from 'express';
import { UserRoleType } from '@prisma/client';
import multer from 'multer';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import {
  ALLOWED_BUCKETS,
  StorageBucket,
  createSignedFileUrl,
  readPrivateLocalFile,
  uploadPrivateFile,
  verifyLocalFileToken,
} from '../services/storage.service';
import { created, fail, ok } from '../utils/response';

export const attachmentsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function canAccessComplaintAttachment(
  user: Express.Request['user'],
  complaint: { citizenId: string; districtId: string; departmentId: string | null }
): boolean {
  if (!user) return false;
  if (user.primaryRole === UserRoleType.SUPER_ADMIN) return true;
  if (user.primaryRole === UserRoleType.DISTRICT_ADMIN) return complaint.districtId === user.districtId;
  if (user.primaryRole === UserRoleType.AUTHORITY) {
    return complaint.districtId === user.districtId && complaint.departmentId === user.departmentId;
  }
  return complaint.citizenId === user.id;
}

attachmentsRouter.post('/upload', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      return fail(res, 400, 'FILE_REQUIRED', 'Please attach a file.');
    }

    const complaintId = String(req.body?.complaintId || '');
    const kind = String(req.body?.kind || 'EVIDENCE').toUpperCase();
    const bucketInput = String(req.body?.bucket || (file.mimetype === 'application/pdf' ? 'complaint-documents' : 'complaint-photos'));

    if (!ALLOWED_BUCKETS.includes(bucketInput as StorageBucket)) {
      return fail(res, 400, 'INVALID_BUCKET', 'Invalid storage bucket.');
    }

    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) {
      return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Target complaint not found.');
    }
    if (!canAccessComplaintAttachment(req.user, complaint)) {
      return fail(res, 403, 'FORBIDDEN', 'You cannot upload files to this complaint.');
    }

    if (kind === 'RESOLUTION_EVIDENCE' && req.user!.primaryRole === UserRoleType.CITIZEN) {
      return fail(res, 403, 'FORBIDDEN', 'Only authorities or administrators can upload resolution evidence.');
    }

    const bucket: StorageBucket =
      kind === 'RESOLUTION_EVIDENCE' ? 'resolution-evidence' : (bucketInput as StorageBucket);

    const uploaded = await uploadPrivateFile({
      bucket,
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
      folderPrefix: `${complaint.districtId}/${complaint.complaintNumber}`,
    });

    const attachment = await prisma.complaintAttachment.create({
      data: {
        complaintId: complaint.id,
        uploadedById: req.user!.id,
        bucket: uploaded.bucket,
        storagePath: uploaded.storagePath,
        originalName: file.originalname,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        kind,
        checksum: uploaded.checksum,
      },
    });

    return created(res, attachment, 'File uploaded securely.');
  } catch (err) {
    next(err);
  }
});

attachmentsRouter.get('/:id/signed-url', requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const attachment = await prisma.complaintAttachment.findUnique({
      where: { id },
      include: { complaint: true },
    });
    if (!attachment) return fail(res, 404, 'NOT_FOUND', 'Attachment not found.');
    if (!canAccessComplaintAttachment(req.user, attachment.complaint)) {
      return fail(res, 403, 'FORBIDDEN', 'You do not have permission to view this attachment.');
    }

    const signed = await createSignedFileUrl({
      attachmentId: attachment.id,
      bucket: attachment.bucket,
      storagePath: attachment.storagePath,
      userId: req.user!.id,
    });

    return ok(res, {
      ...signed,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
    });
  } catch (err) {
    next(err);
  }
});

attachmentsRouter.get('/:id/download', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const uid = String(req.query.uid || '');
    const exp = Number(req.query.exp || 0);
    const sig = String(req.query.sig || '');

    if (!uid || !sig || !verifyLocalFileToken(id, uid, exp, sig)) {
      return fail(res, 403, 'INVALID_OR_EXPIRED_LINK', 'Signed download link is invalid or expired.');
    }

    const attachment = await prisma.complaintAttachment.findUnique({
      where: { id },
      include: { complaint: true },
    });
    if (!attachment) return fail(res, 404, 'NOT_FOUND', 'Attachment not found.');

    const buffer = await readPrivateLocalFile(attachment.bucket, attachment.storagePath);
    const disposition = req.query.disposition === 'attachment' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(attachment.originalName)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
});
