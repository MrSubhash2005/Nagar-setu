# System Architecture — NAGAR SETU

## High-Level Architecture

```mermaid
flowchart LR
  Citizen["Citizen / Authority / Admin Browser<br/>(React + Vite + TypeScript + Tailwind + i18next)"] -->|HTTPS / REST + Cookies| API["Express.js API Server<br/>(TypeScript + Prisma + Zod + Socket.IO)"]
  Citizen <-->|Authenticated WebSocket| API
  API -->|SQL / Transactions| PG["PostgreSQL / Supabase Database<br/>(40 Relational Tables + Sequences + Audit Logs)"]
  API -->|Private Signed Buckets| Storage["Supabase Private Storage /<br/>Local Private Storage Fallback"]
  API -->|REST JSON / 3s Timeout| AI["Python FastAPI AI Service<br/>(NAGAR SAHAYAK AI: TF-IDF + Rules)"]
  API -->|Transactional Emails| Resend["Resend Email Provider<br/>(or DB-Logged Preview Mode)"]
  API -->|CAPTCHA Verify| Turnstile["Cloudflare Turnstile<br/>(or Local Dev Challenge)"]
  API -->|Optional Queue| Redis["Redis / BullMQ<br/>(or DB Interval SLA Worker)"]
```

## Service Boundaries
1. **Frontend (`apps/web`)**: Deployed on Vercel. Communicates strictly via REST + authenticated Socket.IO with `apps/api`. Contains zero database secrets or Supabase service-role keys.
2. **Backend API (`apps/api`)**: Deployed on Railway. Owns authentication, session cookies (`ns_session`), CSRF protection, RBAC, district/department isolation, routing engine, atomic Complaint ID generation, file validation/signing, email dispatch, SLA escalations, and immutable audit logging.
3. **AI Service (`apps/ai-service`)**: Deployed independently on Railway. Stateless Python FastAPI microservice exposing `/health` and `/api/v1/*` endpoints. Failure of this service degrades gracefully to `apps/api/src/services/ai.service.ts` local rule-based fallback.
4. **Database & Storage**: Supabase PostgreSQL (or local UTF-8 PostgreSQL during local development via `scripts/database/with-local-pg.mjs`) + Supabase private storage buckets (`complaint-photos`, `complaint-documents`, `resolution-evidence`, `profile-images`, `public-assets`).

## Data Flow: Complaint Submission
1. Citizen submits form (optional Leaflet GPS coordinates with explicit consent + manual address + optional photo/PDF).
2. Express validates payload with Zod, runs `resolveComplaintRouting`, and executes an atomic PostgreSQL transaction:
   - Increments `complaint_sequences` row for `(district_id, year)` with `ON CONFLICT DO UPDATE`.
   - Inserts `complaints` and initial `complaint_status_history` rows.
3. Attachments upload via Multer memory buffer, pass magic-byte verification, and persist in private storage + `complaint_attachments`.
4. Persistent notifications are inserted into `notifications`, emitted over authenticated Socket.IO rooms (`user:<id>`, `dept:<districtId>:<departmentId>`), and bilingual emails are queued/logged in `email_delivery_logs`.
