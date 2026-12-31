# Environment Variables Reference — NAGAR SETU

## 1. Express Backend (`apps/api/.env`)

| Variable | Required? | Purpose & Behavior When Omitted |
| :--- | :--- | :--- |
| `DATABASE_URL` | **Mandatory** | PostgreSQL / Supabase Pooler URI (`postgresql://...`) |
| `DIRECT_URL` | **Mandatory (Supabase)** | Direct PostgreSQL URI (`5432`) for Prisma migrations |
| `SESSION_SECRET` | **Mandatory (Prod)** | HMAC signing secret for local challenges & session security |
| `JWT_SECRET` | **Mandatory (Prod)** | Cryptographic token signing secret |
| `FILE_SIGNING_SECRET` | **Mandatory (Prod)** | HMAC signing secret for private attachment download URLs |
| `FRONTEND_URL` | **Mandatory** | Allowed CORS & email link origin (e.g. `http://localhost:5173`) |
| `BACKEND_URL` | **Mandatory** | Public backend URL (e.g. `http://localhost:4000`) |
| `AI_SERVICE_URL` | **Recommended** | Python FastAPI AI URL (`http://127.0.0.1:8000`); falls back to TS rules if offline |
| `SUPABASE_URL` | **Optional (Local) / Prod Storage** | Supabase project URL; uses private `apps/api/storage/` locally if empty |
| `SUPABASE_SERVICE_ROLE_KEY` | **Optional (Local) / Prod Storage** | Server-only Supabase secret key (**never expose in `apps/web`**) |
| `SUPABASE_STORAGE_BUCKET` | Optional | Default private storage bucket (`complaint-photos`) |
| `TURNSTILE_SITE_KEY` | **Optional (Local) / Mandatory (Prod)** | Cloudflare Turnstile site key; local dev uses HMAC verification challenge if omitted |
| `TURNSTILE_SECRET_KEY` | **Optional (Local) / Mandatory (Prod)** | Cloudflare Turnstile secret key |
| `RESEND_API_KEY` | **Optional (Local) / Live Email** | Resend API key; when omitted, emails are logged in `email_delivery_logs` as `SKIPPED_UNCONFIGURED` |
| `EMAIL_FROM` | Optional | Verified sender address (e.g. `Nagar Setu <noreply@yourdomain.com>`) |
| `REDIS_URL` | Optional | Redis URI for BullMQ queues; falls back to DB-backed interval worker if omitted |

## 2. React Frontend (`apps/web/.env`)
| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `VITE_API_URL` | Optional (uses Vite proxy locally) | Deployed Railway Express API base URL |
| `VITE_SOCKET_URL` | Optional | Deployed Railway Socket.IO base URL |
| `VITE_TURNSTILE_SITE_KEY` | Optional | Public Turnstile site key |
| `VITE_APP_NAME` | Optional | Display title (`NAGAR SETU`) |

## 3. Python AI Service (`apps/ai-service/.env`)
| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `AI_HOST` / `AI_PORT` | Optional | FastAPI bind host/port (`127.0.0.1` / `8000`) |
| `AI_MODEL_NAME` | Optional | Model identifier (`tfidf-bilingual-civic-v1`) |
| `AI_MODEL_PATH` | Optional | Path to serialized classifier (`./app/models/civic_classifier.joblib`) |
| `ALLOWED_ORIGINS` | Optional | Allowed CORS origins |
