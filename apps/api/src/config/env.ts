import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

const rootEnvPath = path.resolve(__dirname, '../../../..', '.env');
const apiEnvPath = path.resolve(__dirname, '../..', '.env');
if (fs.existsSync(rootEnvPath)) dotenv.config({ path: rootEnvPath });
if (fs.existsSync(apiEnvPath)) dotenv.config({ path: apiEnvPath });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),
  SESSION_SECRET: z.string().default('dev-session-secret-change-in-production-min-32-chars'),
  JWT_SECRET: z.string().default('dev-jwt-secret-change-in-production-min-32-chars'),
  FILE_SIGNING_SECRET: z.string().default('dev-file-signing-secret-change-in-production'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  BACKEND_URL: z.string().default('http://localhost:4000'),
  AI_SERVICE_URL: z.string().default('http://127.0.0.1:8000'),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().optional().default('complaint-photos'),
  TURNSTILE_SITE_KEY: z.string().optional().default(''),
  TURNSTILE_SECRET_KEY: z.string().optional().default(''),
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default('Nagar Setu <noreply@nagarsetu.example>'),
  REDIS_URL: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('[config] Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function getIntegrationStatus() {
  return {
    database: {
      configured: Boolean(env.DATABASE_URL),
      provider: env.DATABASE_URL.includes('supabase') ? 'supabase-postgres' : 'postgresql',
    },
    storage: {
      configured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
      mode: env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? 'supabase-private-buckets' : 'local-private-storage',
    },
    captcha: {
      configured: Boolean(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY),
      mode: env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? 'cloudflare-turnstile' : 'local-dev-challenge',
    },
    email: {
      configured: false,
      mode: 'in-app-notice-pending-resend-domain',
      note: 'Confirmation message shown in-platform (after a safe domain service activation — Resend).',
    },
    queue: {
      configured: Boolean(env.REDIS_URL),
      mode: env.REDIS_URL ? 'bullmq-redis' : 'db-interval-worker',
    },
    aiService: {
      url: env.AI_SERVICE_URL,
    },
  };
}
