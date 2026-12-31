# Deployment Guide — NAGAR SETU

NAGAR SETU deploys across four independent managed services:
1. **Supabase**: Managed PostgreSQL database + Private Storage buckets
2. **Vercel**: React + Vite Frontend (`apps/web`)
3. **Railway (Service 1)**: Node.js Express + Prisma + Socket.IO API (`apps/api`)
4. **Railway (Service 2)**: Python FastAPI AI Service (`apps/ai-service`)

## 1. Supabase Setup
1. Create a project at https://supabase.com and choose the Mumbai (`ap-south-1`) region for Uttar Pradesh latency.
2. Copy Connection Pooler URI (`DATABASE_URL`, port `6543`, `?pgbouncer=true`) and Direct Connection URI (`DIRECT_URL`, port `5432`).
3. Create 5 **Private** storage buckets: `complaint-photos`, `complaint-documents`, `resolution-evidence`, `profile-images`, `public-assets`.
4. Never expose `SUPABASE_SERVICE_ROLE_KEY` in `apps/web` or any `VITE_*` variable.

## 2. Railway — Express API (`apps/api`)
1. Connect GitHub repository to Railway -> Create Service -> Root Directory: `apps/api` (or monorepo root with build command `npm --workspace=packages/shared run build && npm --workspace=apps/api run build`).
2. Start Command: `npm --workspace=apps/api run db:migrate:deploy && npm --workspace=apps/api run start`
3. Configure `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `JWT_SECRET`, `FILE_SIGNING_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `AI_SERVICE_URL`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, and optional `REDIS_URL`.
4. Run `npm --workspace=apps/api run db:seed` and `npm --workspace=apps/api run setup:admin` once via Railway CLI or one-off shell.

## 3. Railway — Python AI Service (`apps/ai-service`)
1. Root Directory: `apps/ai-service`
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Verify `/health` returns `{"status":"ok"}`. Point `AI_SERVICE_URL` on Express API to the Railway private or public URL of this service.

## 4. Vercel — React Frontend (`apps/web`)
1. Import repository in Vercel.
2. Root Directory: `.` (monorepo root) or `apps/web` with Build Command `npm --workspace=packages/shared run build && npm --workspace=apps/web run build`, Output Directory `apps/web/dist`.
3. Add **only public** env vars: `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_TURNSTILE_SITE_KEY`, `VITE_APP_NAME=NAGAR SETU`.
4. Add `apps/web/vercel.json` SPA rewrite so `/admin/login`, `/districts/lucknow`, etc. resolve to `index.html`.
