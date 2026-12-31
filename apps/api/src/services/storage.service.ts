import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { signPayload, verifySignedPayload } from '../utils/crypto';
import { AppError } from '../utils/response';

export const ALLOWED_BUCKETS = [
  'complaint-photos',
  'complaint-documents',
  'resolution-evidence',
  'profile-images',
  'public-assets',
] as const;

export type StorageBucket = (typeof ALLOWED_BUCKETS)[number];

const ALLOWED_MIME_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  'image/jpeg': { ext: 'jpg', maxBytes: 5 * 1024 * 1024 },
  'image/png': { ext: 'png', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: 'webp', maxBytes: 5 * 1024 * 1024 },
  'application/pdf': { ext: 'pdf', maxBytes: 10 * 1024 * 1024 },
};

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), 'storage');

const supabase =
  env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
      })
    : null;

function verifyMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  return false;
}

export async function uploadPrivateFile(params: {
  bucket: StorageBucket;
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  folderPrefix?: string;
}): Promise<{ bucket: StorageBucket; storagePath: string; checksum: string; sizeBytes: number; mimeType: string }> {
  const rule = ALLOWED_MIME_TYPES[params.mimeType];
  if (!rule) {
    throw new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WEBP images and PDF documents are permitted.');
  }
  if (params.buffer.length === 0 || params.buffer.length > rule.maxBytes) {
    throw new AppError(400, 'INVALID_FILE_SIZE', `File size must be between 1 byte and ${Math.round(rule.maxBytes / (1024 * 1024))}MB.`);
  }
  if (!verifyMagicBytes(params.buffer, params.mimeType)) {
    throw new AppError(400, 'UNSAFE_FILE_CONTENT', 'File header bytes do not match the declared MIME type.');
  }

  const safePrefix = (params.folderPrefix || 'uploads').replace(/[^a-zA-Z0-9/_-]/g, '');
  const objectName = `${safePrefix}/${uuidv4()}.${rule.ext}`;
  const checksum = crypto.createHash('sha256').update(params.buffer).digest('hex');

  if (supabase) {
    const { error } = await supabase.storage.from(params.bucket).upload(objectName, params.buffer, {
      contentType: params.mimeType,
      upsert: false,
    });
    if (error) {
      throw new AppError(502, 'STORAGE_UPLOAD_FAILED', `Supabase storage error: ${error.message}`);
    }
  } else {
    const targetPath = path.join(LOCAL_STORAGE_ROOT, params.bucket, objectName);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, params.buffer);
  }

  return {
    bucket: params.bucket,
    storagePath: objectName,
    checksum,
    sizeBytes: params.buffer.length,
    mimeType: params.mimeType,
  };
}

export async function createSignedFileUrl(params: {
  attachmentId: string;
  bucket: string;
  storagePath: string;
  userId: string;
  ttlSeconds?: number;
}): Promise<{ url: string; expiresAt: string; mode: string }> {
  const ttl = params.ttlSeconds ?? 300;
  const expiresAtEpoch = Math.floor(Date.now() / 1000) + ttl;
  const expiresAtIso = new Date(expiresAtEpoch * 1000).toISOString();

  if (supabase) {
    const { data, error } = await supabase.storage.from(params.bucket).createSignedUrl(params.storagePath, ttl);
    if (error || !data?.signedUrl) {
      throw new AppError(502, 'SIGNED_URL_ERROR', error?.message || 'Unable to generate signed URL');
    }
    return { url: data.signedUrl, expiresAt: expiresAtIso, mode: 'supabase-signed-url' };
  }

  const payload = `${params.attachmentId}:${params.userId}:${expiresAtEpoch}`;
  const sig = signPayload(payload);
  const url = `/api/attachments/${params.attachmentId}/download?uid=${encodeURIComponent(params.userId)}&exp=${expiresAtEpoch}&sig=${sig}`;
  return { url, expiresAt: expiresAtIso, mode: 'local-signed-url' };
}

export function verifyLocalFileToken(attachmentId: string, userId: string, exp: number, sig: string): boolean {
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) {
    return false;
  }
  const payload = `${attachmentId}:${userId}:${exp}`;
  return verifySignedPayload(payload, sig);
}

export async function readPrivateLocalFile(bucket: string, storagePath: string): Promise<Buffer> {
  const resolved = path.resolve(LOCAL_STORAGE_ROOT, bucket, storagePath);
  if (!resolved.startsWith(LOCAL_STORAGE_ROOT)) {
    throw new AppError(403, 'FORBIDDEN_PATH', 'Invalid storage path');
  }
  try {
    return await fs.readFile(resolved);
  } catch {
    throw new AppError(404, 'FILE_NOT_FOUND', 'Stored file could not be located');
  }
}
