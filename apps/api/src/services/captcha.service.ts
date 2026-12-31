import crypto from 'node:crypto';
import { env } from '../config/env';
import { signPayload, verifySignedPayload } from '../utils/crypto';

export interface CaptchaChallenge {
  mode: 'cloudflare-turnstile' | 'local-dev-challenge';
  siteKey?: string;
  challengeId?: string;
  prompt?: string;
  answerHint?: string;
  signature?: string;
  expiresAt?: number;
}

export function createCaptchaChallenge(): CaptchaChallenge {
  if (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) {
    return {
      mode: 'cloudflare-turnstile',
      siteKey: env.TURNSTILE_SITE_KEY,
    };
  }

  const a = crypto.randomInt(2, 12);
  const b = crypto.randomInt(2, 12);
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const challengeId = crypto.randomUUID();
  const payload = `${challengeId}:${a + b}:${expiresAt}`;
  const signature = signPayload(payload, env.SESSION_SECRET);

  return {
    mode: 'local-dev-challenge',
    challengeId,
    prompt: `${a} + ${b}`,
    signature,
    expiresAt,
  };
}

export async function verifyCaptchaToken(
  token: string | undefined,
  remoteIp?: string
): Promise<{ valid: boolean; reason?: string; mode: string }> {
  if (!token || !token.trim()) {
    return { valid: false, reason: 'CAPTCHA_MISSING', mode: 'unknown' };
  }

  // Production guard: do not silently fall back in production without explicit keys
  if (env.NODE_ENV === 'production' && (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY)) {
    return { valid: false, reason: 'CAPTCHA_NOT_CONFIGURED', mode: 'unconfigured' };
  }

  if (env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY) {
    try {
      const form = new URLSearchParams();
      form.append('secret', env.TURNSTILE_SECRET_KEY);
      form.append('response', token);
      if (remoteIp) form.append('remoteip', remoteIp);

      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: form,
      });
      const json = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
      if (!json.success) {
        return {
          valid: false,
          reason: `CAPTCHA_FAILED:${(json['error-codes'] || []).join(',')}`,
          mode: 'cloudflare-turnstile',
        };
      }
      return { valid: true, mode: 'cloudflare-turnstile' };
    } catch {
      return { valid: false, reason: 'CAPTCHA_VERIFICATION_ERROR', mode: 'cloudflare-turnstile' };
    }
  }

  // Local development verification challenge: token format "challengeId:answer:expiresAt:signature"
  const parts = token.split(':');
  if (parts.length !== 4) {
    return { valid: false, reason: 'CAPTCHA_FAILED', mode: 'local-dev-challenge' };
  }
  const [challengeId, answer, expiresAtStr, signature] = parts;
  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return { valid: false, reason: 'CAPTCHA_EXPIRED', mode: 'local-dev-challenge' };
  }

  const payload = `${challengeId}:${answer}:${expiresAtStr}`;
  if (!verifySignedPayload(payload, signature, env.SESSION_SECRET)) {
    return { valid: false, reason: 'CAPTCHA_FAILED', mode: 'local-dev-challenge' };
  }

  return { valid: true, mode: 'local-dev-challenge' };
}
