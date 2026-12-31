# NAGAR SETU — Step-by-Step Deployment & Service Integration Guide

*(Written in plain, simple steps outside `README.md` so you can take NAGAR SETU live cleanly without guessing settings.)*

---

## Overview of What Connects to What

1. **Supabase** stores your **PostgreSQL database** (districts, complaints, users, email logs) and your **Private Files** (citizen complaint photos, PDF documents, official proof files).
2. **Railway** runs two backend apps 24/7:
   - **Express API** (`apps/api`) — talks to Supabase, sends emails via **Resend**, checks CAPTCHA via **Turnstile**, and sends live alerts.
   - **Python FastAPI AI** (`apps/ai-service`) — powers **NAGAR SAHAYAK AI**.
3. **Vercel** hosts the website users see in their browser (**React Frontend** `apps/web`).
4. **GitHub** safely stores your code so Vercel and Railway update automatically whenever you push changes.

```text
Browser (Vercel Frontend)
   │  HTTPS Cookies + API calls
   ▼
Express Backend (Railway) ──► Python AI Service (Railway)
   │          │
   ▼          ▼
Supabase   Resend (Emails) & Cloudflare Turnstile (CAPTCHA)
```

> **Golden Security Rule:** Keep `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `SESSION_SECRET`, and `JWT_SECRET` strictly in **Railway** (backend). Only public values starting with `VITE_` ever go into **Vercel** (frontend).

---

## Step 1: Set Up Supabase (Database + Private Storage)

1. Go to [supabase.com](https://supabase.com/), sign in, and click **New Project**.
   - Pick **Mumbai (`ap-south-1`)** as your region so Uttar Pradesh users get fast speed.
   - Save your database password safely.
2. Open **Project Settings → Database** and copy two links:
   - **`DATABASE_URL`**: Choose **Connection Pooling → Transaction Pooler (port `6543`)** (ends cleanly with `?pgbouncer=true`).
   - **`DIRECT_URL`**: Choose **Direct Connection (port `5432`)**.
3. Open **Project Settings → API** and copy two values:
   - **`SUPABASE_URL`** (e.g. `https://abcdefghijk.supabase.co`).
   - **`SUPABASE_SERVICE_ROLE_KEY`** (under Project API Keys → `service_role` secret).
4. Open **Storage → Buckets** and create these **Private** buckets (make sure **"Public bucket" is OFF** on every private bucket):
   - `complaint-photos`
   - `complaint-documents`
   - `resolution-evidence`
   - `profile-images`
   - `public-assets` (optional)

---

## Step 2: Optional Future Email Activation (Resend — Verified Domain Required)

*(Current Status: Active outbound mail sending is intentionally removed from NAGAR SETU runtime so the platform displays an in-app confirmation notice everywhere without external email errors until you configure a safe verified domain below.)*

1. Create an account at [resend.com](https://resend.com/).
2. Go to **Domains → Add Domain** (e.g. `mail.yourdomain.com`) and add the DNS records (DKIM/SPF) Resend shows until status turns **Verified**.
   *(Important: Without domain verification, `EMAIL_FROM` using `@nagarsetu.example` or `@gmail.com` will fail!)*
3. Go to **API Keys → Create API Key** and copy **`RESEND_API_KEY`**.
4. Decide your **`EMAIL_FROM`**, for example:
   `NAGAR SETU <noreply@mail.yourdomain.com>`

---

## Step 3: Set Up Cloudflare Turnstile (CAPTCHA)

1. Sign in to [dash.cloudflare.com](https://dash.cloudflare.com/) → **Turnstile** → **Add Widget**.
2. Add your domain names:
   - Your upcoming Vercel site domain (e.g. `nagar-setu.vercel.app`)
   - `localhost` (optional for staging tests)
3. Copy:
   - **`VITE_TURNSTILE_SITE_KEY`** (and `TURNSTILE_SITE_KEY`)
   - **`TURNSTILE_SECRET_KEY`**

---

## Step 4: Push Code Safely to GitHub

Open **Windows PowerShell** inside `C:\Users\acer\Desktop\NAGAR-SETU`:

```powershell
# 1. Verify secret audit passes before committing anything
npm run build
node scripts/verification/check-secrets.mjs

# 2. Check git status — confirm .env and .bootstrap-credentials.txt DO NOT appear
git init
git status

# 3. Commit and push to your private or public GitHub repo
git add .
git commit -m "chore: prepare NAGAR SETU production deployment"
git branch -M main
git remote add origin https://github.com/<your-username>/nagar-setu.git
git push -u origin main
```

---

## Step 5: Deploy Backend & AI Service on Railway

Sign in to [railway.app](https://railway.app/) → **New Project → Deploy from GitHub Repo** and add **two services**:

### Service A — Express Backend (`apps/api`)
- **Root Directory:** leave empty (repository root, so `packages/shared` builds cleanly)
- **Build Command:**
  `npm install && npm --workspace=packages/shared run build && npm --workspace=apps/api run db:generate && npm --workspace=apps/api run build`
- **Start Command:**
  `npm --workspace=apps/api run db:migrate:deploy && npm --workspace=apps/api run start`
- **Environment Variables to Add in Railway:**
  ```text
  NODE_ENV=production
  PORT=4000
  DATABASE_URL=<your-supabase-pooler-uri>
  DIRECT_URL=<your-supabase-direct-uri>
  SESSION_SECRET=<generate-64-char-random-hex>
  JWT_SECRET=<generate-different-64-char-random-hex>
  FILE_SIGNING_SECRET=<generate-another-64-char-random-hex>
  SUPABASE_URL=<your-supabase-url>
  SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>
  SUPABASE_STORAGE_BUCKET=complaint-photos
  RESEND_API_KEY=<your-resend-api-key>
  EMAIL_FROM=NAGAR SETU <noreply@mail.yourdomain.com>
  TURNSTILE_SITE_KEY=<your-turnstile-site-key>
  TURNSTILE_SECRET_KEY=<your-turnstile-secret-key>
  FRONTEND_URL=https://<your-vercel-domain>.vercel.app
  BACKEND_URL=https://<your-railway-api-domain>.up.railway.app
  AI_SERVICE_URL=http://<ai-service-private-hostname>:8000
  ```
- Generate a public domain for Service A under **Settings → Networking → Generate Domain**.

### Service B — Python AI Service (`apps/ai-service`)
- **Root Directory:** `apps/ai-service`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  ```text
  ALLOWED_ORIGINS=https://<your-railway-api-domain>.up.railway.app,https://<your-vercel-domain>.vercel.app
  AI_MODEL_NAME=tfidf-bilingual-civic-v1
  ```
- Copy Service B's Railway internal URL (e.g. `http://ai-service.railway.internal:8000` or its public `.up.railway.app` URL) into Service A's `AI_SERVICE_URL`.

### One-Time Production Seed & Admin Check on Supabase
From your PC PowerShell (temporarily setting production `DATABASE_URL` and `DIRECT_URL`) or Railway CLI shell:
```powershell
npm --workspace=apps/api run db:seed
# Optionally set permanent Super Admin in Supabase cleanly (replace email & strong password via runtime prompt/env, NEVER in git):
# npx tsx scripts/setup-admin/bootstrap.ts --email=admin@nagarsetu.in
```

---

## Step 6: Deploy Frontend on Vercel

1. Sign in to [vercel.com](https://vercel.app/) → **Add New Project** → Import your GitHub repository.
2. **Framework Preset:** Vite
3. **Root Directory:** leave `/` (repository root) and set:
   - **Install Command:** `npm install`
   - **Build Command:** `npm --workspace=packages/shared run build && npm --workspace=apps/web run build`
   - **Output Directory:** `apps/web/dist`
4. **Environment Variables (Public ONLY):**
   ```text
   VITE_API_URL=https://<your-railway-api-domain>.up.railway.app
   VITE_SOCKET_URL=https://<your-railway-api-domain>.up.railway.app
   VITE_TURNSTILE_SITE_KEY=<your-turnstile-site-key>
   VITE_APP_NAME=NAGAR SETU
   ```
5. Click **Deploy**, copy your live `https://<your-app>.vercel.app` URL, and double check that **`FRONTEND_URL`** in Railway Service A matches it **character-for-character** (no trailing `/`!).

---

## Step 7: Post-Deployment Live Verification Checklist

1. Open `https://<your-railway-api-domain>.up.railway.app/api/health` — confirm:
   - `databaseConnected: true`
   - `ai.online: true` (`python-fastapi`)
   - `integrations.email.configured: true`
   - `integrations.storage.mode: "supabase-private-buckets"`
2. Sign in to **`/admin/login`**, check **AI, Security & Settings**, and confirm AI status shows connected.
3. Submit a Citizen registration & verify you receive the verification email in your inbox.
4. Submit a test complaint with a PNG photo, confirm confirmation email **`NAGAR SETU — Your Complaint Has Been Successfully Registered`** arrives with working **`[TRACK YOUR COMPLAINT]`** link, then verify Authority review at **`/authority/login`**.
5. Refresh `/track?id=...&access=...` — confirm permanent PostgreSQL persistence and downloaded signed image preview work cleanly!
