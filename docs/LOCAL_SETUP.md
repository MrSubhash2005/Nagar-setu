# Local Setup Guide — NAGAR SETU

## Prerequisites
- **Node.js** `>= 20.x` (verified with Node v25.8.0) and **npm**
- **Python** `>= 3.11` (verified with Python 3.14.3)
- **Git**

> **Zero External Database Setup Option:** You do NOT need to install system-wide PostgreSQL or Docker for local development. This repository includes `scripts/database/start-local-pg.mjs` and `scripts/database/with-local-pg.mjs` backed by `embedded-postgres` (UTF-8 cluster on `127.0.0.1:54329`).

## Step-by-Step Windows PowerShell Setup
1. **Install dependencies:**
   ```powershell
   npm install
   python -m pip install -r apps/ai-service/requirements.txt
   ```
2. **Generate Prisma client & create local `.env` files:**
   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   Copy-Item apps/web/.env.example apps/web/.env
   Copy-Item apps/ai-service/.env.example apps/ai-service/.env
   npm --workspace=apps/api run db:generate
   ```
3. **Start local UTF-8 PostgreSQL, run migrations, seed 10 UP districts, and bootstrap Super Admin:**
   ```powershell
   node scripts/database/with-local-pg.mjs "npm --workspace=apps/api exec prisma migrate deploy && npm --workspace=apps/api run db:seed && npm --workspace=apps/api run setup:admin"
   ```
   Copy the generated one-time Super Admin email & password printed to the terminal (also saved locally in gitignored `scripts/setup-admin/.bootstrap-credentials.txt`).
4. **Run all services in separate terminals (or via external PostgreSQL / Supabase):**
   - Terminal 1 (Local PostgreSQL if not using Supabase): `npm run dev:db`
   - Terminal 2 (Python AI Service on `:8000`): `npm run dev:ai`
   - Terminal 3 (Express API on `:4000`): `npm run dev:api`
   - Terminal 4 (React Web on `:5173`): `npm run dev:web`
5. **Open in browser:**
   - Web App: `http://localhost:5173`
   - API Swagger Docs: `http://localhost:4000/api/docs`
   - AI Service Health: `http://127.0.0.1:8000/health`
