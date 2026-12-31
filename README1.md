# NAGAR SETU — Multi-District Civic Governance & Smart Complaint Management Platform

**Tagline:** *Connecting Citizens. Empowering Authorities. Improving Governance.*  
**Identity:** Smart • Transparent • People-Centric  
**Coverage:** Ten Districts of Uttar Pradesh (`Gorakhpur`, `Lucknow`, `Varanasi`, `Prayagraj`, `Meerut`, `Kanpur Nagar`, `Ayodhya`, `Agra`, `Moradabad`, `Bareilly`)

> **Important Independence Notice:** NAGAR SETU is an **independent civic-technology platform** built to demonstrate transparent, database-connected multi-district complaint management and public utility workflows. It is **not** an officially authorised Government of Uttar Pradesh portal and does not impersonate official government ownership. All public links, emergency helplines (`112`), and UP official directories cite publicly published sources cleanly.

---

## Table of Contents

1. [Project Introduction & Objectives](#1-project-introduction--objectives)
2. [Screenshots & Visual Overview](#2-screenshots--visual-overview)
3. [System Architecture & Deployment Connectivity](#3-system-architecture--deployment-connectivity)
4. [Complete Folder Structure](#4-complete-folder-structure)
5. [Software Prerequisites](#5-software-prerequisites)
6. [Supabase PostgreSQL & Private Storage Setup](#6-supabase-postgresql--private-storage-setup)
7. [Local Installation & Running All Services](#7-local-installation--running-all-services)
8. [Super Admin Credential Generation & Recovery](#8-super-admin-credential-generation--recovery)
9. [CAPTCHA Verification (Cloudflare Turnstile & Local Fallback)](#9-captcha-verification-cloudflare-turnstile--local-fallback)
10. [Email Notifications (Resend & Database Delivery Logs)](#10-email-notifications-resend--database-delivery-logs)
11. [NAGAR SAHAYAK AI Service (Python FastAPI)](#11-nagar-sahayak-ai-service-python-fastapi)
12. [Authority Verification & Single-Use Onboarding Workflow](#12-authority-verification--single-use-onboarding-workflow)
13. [Citizen & Super Admin Workflows](#13-citizen--super-admin-workflows)
14. [API Reference & OpenAPI Documentation](#14-api-reference--openapi-documentation)
15. [Database Design & ER Diagram](#15-database-design--er-diagram)
16. [Purpose of GitHub & PowerShell Push Workflow](#16-purpose-of-github--powershell-push-workflow)
17. [Vercel Deployment (Frontend)](#17-vercel-deployment-frontend)
18. [Railway Deployment (Express API & Python AI Service)](#18-railway-deployment-express-api--python-ai-service)
19. [Running Automated & End-to-End Tests](#19-running-automated--end-to-end-tests)
20. [Troubleshooting Guide](#20-troubleshooting-guide)
21. [Platform Maintenance & Data Stewardship](#21-platform-maintenance--data-stewardship)
22. [Limitations, Attribution & Developer](#22-limitations-attribution--developer)

---

## 1. Project Introduction & Objectives

Public civic grievances span urban municipal corporations (*Nagar Nigam*), rural Gram Panchayats, Public Works Departments (PWD), drinking water agencies (*Jal Nigam* / *Jal Kal*), electricity DISCOMs, public health clinics, schools, and revenue offices. Citizens frequently face uncertainty over which office owns their issue, receive no permanent tracking identifier, and lack transparent feedback loops.

**NAGAR SETU** solves this inside **one centralised, database-isolated platform** across 10 districts of Uttar Pradesh:

- **One Database, 10 District Jurisdictions:** Gorakhpur (`GKP`), Lucknow (`LKO`), Varanasi (`VNS`), Prayagraj (`PRY`), Meerut (`MRT`), Kanpur Nagar (`KNP`), Ayodhya (`AYO`), Agra (`AGR`), Moradabad (`MBD`), and Bareilly (`BLY`), organized under verified UP Administrative Divisions (*Mandals*), Tehsils, and 129 Development Blocks.
- **Four Connected, Permission-Separated Modules:**
  1. **Citizen Dashboard (`/citizen/dashboard`):** Guided urban/rural complaint wizard, optional OpenStreetMap Leaflet pin with user consent, file upload (`complaint-photos` / `complaint-documents`), atomic database Complaint ID (`NS-GKP-2026-000001`), real-time Socket.IO timeline, notifications, feedback & reopen workflow.
  2. **Authority Dashboard (`/authority/dashboard`):** Strict district + department isolation, queue management, AI complaint summary & response drafting, status transitions, resolution evidence uploads (`resolution-evidence`), citizen chat, district transfer, and Admin escalation.
  3. **Super Admin Control Centre (`/admin/login`, `/admin/dashboard`):** Isolated admin login, KPI analytics, dedicated **Authority Verification Queue** (`Pending -> Under Review -> Approved/Rejected`), **Officials & Tourism Manager**, single-use Authority Invitations, Districts/Blocks/Departments/Routing/SLA configuration, Citizen suspension, Global complaint reassignment, Bilingual CMS, Roles/Permissions posture, Email logs, and immutable append-only Audit Logs.
  4. **NAGAR SAHAYAK AI (`apps/ai-service`):** Bilingual Hindi + English assistant (`scikit-learn` TF-IDF classifier, cosine duplicate detection, extractive complaint summarizer, glossary translator, FAQ/guidance chat, district analytics insights) with seamless TypeScript rule fallback inside Express if Python is offline.
- **Full Bilingual Experience:** Full Devanagari Hindi (`Noto Sans Devanagari`) and English (`Inter`) across public pages, forms, dashboards, chatbot, notifications, and email templates, paired with persistent **Light Mode (`#E6E0F0` lavender canvas / `#8957FF` primary)** and **Night Mode (`#0F0C1D`)**.

---

## 2. Screenshots & Visual Overview

Every screenshot below is captured live by Playwright (`tests/e2e/nagar-setu.spec.ts`) from the compiled application running against PostgreSQL:

| Homepage (Light Lavender Theme) | Homepage (Night / Dark Theme) |
| :---: | :---: |
| ![Homepage Light](docs/screenshots/homepage-desktop.png) | ![Homepage Dark](docs/screenshots/homepage-dark.png) |

| Bilingual Hindi Homepage | Mobile Responsive View (`360px`) |
| :---: | :---: |
| ![Homepage Hindi](docs/screenshots/homepage-hindi.png) | ![Mobile 360px](docs/screenshots/homepage-mobile-360px.png) |

| Know Your City (Real Photos + Officials + MPs/MLAs) | Ten-District Directory |
| :---: | :---: |
| ![Know Your City](docs/screenshots/know-your-city.png) | ![District Selection](docs/screenshots/districts-selection.png) |

| Citizen Dashboard | Authority Dashboard |
| :---: | :---: |
| ![Citizen Dashboard](docs/screenshots/citizen-dashboard.png) | ![Authority Dashboard](docs/screenshots/authority-dashboard.png) |

| Super Admin Overview | Admin Authority Verification Queue |
| :---: | :---: |
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Authority Verification](docs/screenshots/admin-verification.png) |

| Public Complaint Tracking | NAGAR SAHAYAK AI Assistant |
| :---: | :---: |
| ![Complaint Tracking](docs/screenshots/track-complaint.png) | ![AI Assistant](docs/screenshots/ai-assistant.png) |

---

## 3. System Architecture & Deployment Connectivity

NAGAR SETU keeps business logic, sessions, file authorization, routing, and notifications inside the Express TypeScript API while connecting the React SPA, FastAPI AI service, Supabase PostgreSQL database, Supabase Private Storage, Turnstile CAPTCHA, and Resend email provider cleanly.

```mermaid
flowchart LR
    Citizen["Citizen / Authority / Super Admin Browser"]
    Vercel["Vercel React + Vite + Tailwind Frontend (apps/web)"]
    RailwayAPI["Railway Express TypeScript API + Socket.IO (apps/api)"]
    RailwayAI["Railway Python FastAPI + scikit-learn AI (apps/ai-service)"]
    SupabaseDB["Supabase Managed PostgreSQL (Prisma ORM)"]
    SupabaseStorage["Supabase Private Storage Buckets (Signed URLs)"]
    Turnstile["Cloudflare Turnstile (CAPTCHA Siteverify)"]
    Resend["Resend Transactional Email API"]

    Citizen -->|HTTPS + Credentials Cookies + WebSocket| Vercel
    Vercel -->|/api/* & /socket.io/*| RailwayAPI
    RailwayAPI -->|SQL / Transactions| SupabaseDB
    RailwayAPI -->|Signed Upload / Download| SupabaseStorage
    RailwayAPI -->|REST JSON + Timeout Fallback| RailwayAI
    RailwayAPI -->|Server Verification| Turnstile
    RailwayAPI -->|HTTPS Email Dispatch & Logs| Resend
```

### Real-Time & Fallback Flow
- **HTTP-only Cookie Sessions:** Sessions are stored as SHA-256 hashes in PostgreSQL (`sessions`), never JWTs in `localStorage`. On desktop local preview, Vite proxies `/api` and `/socket.io` same-origin (`SameSite=Lax`); across Vercel and Railway custom domains over HTTPS, production cookies automatically switch to `SameSite=None; Secure` with explicit CORS allowlisting (`FRONTEND_URL`).
- **AI Resilience:** Every AI call uses an `AbortController` timeout (`AI_TIMEOUT_MS=8000`). If the Python AI service is unreachable or scaled down, the Express API automatically switches to a deterministic Hindi-English civic rule engine so complaint submission and dashboards never fail.
- **Email & Storage Resilience:** Complaints commit transactionally to PostgreSQL first; email notifications queue into `email_delivery_logs` and retry automatically on a background cycle.

---

## 4. Complete Folder Structure

```text
nagar-setu/
├── apps/
│   ├── web/                          # React 19 + Vite + TypeScript + Tailwind CSS v4 frontend
│   │   ├── public/assets/            # Deployment-safe brand logo, favicon, hero visual, 30 Wikimedia photos
│   │   ├── src/
│   │   │   ├── components/           # Navbar, Footer, DeveloperProfileSection, MapPicker, StatusBadge, CaptchaWidget
│   │   │   ├── contexts/             # AuthContext, ThemeContext (Light/Dark), ToastContext
│   │   │   ├── dashboards/
│   │   │   │   ├── admin/            # AdminDashboard, AdminVerificationPanel, AdminDirectoryPanel
│   │   │   │   ├── authority/        # AuthorityDashboard (queue, assign, transfer, evidence, chat)
│   │   │   │   └── citizen/          # CitizenDashboard (wizard, map pin, my complaints, feedback, AI)
│   │   │   ├── i18n/                 # Complete English & Devanagari Hindi translation dictionary
│   │   │   ├── lib/                  # Axios client (withCredentials) & WebSocket hook
│   │   │   ├── pages/                # Home, About/How, Services, Districts, KnowYourCity, Track, Contact, Auth, AuthorityAuthPages
│   │   │   └── __tests__/            # Vitest + React Testing Library UI verification suite
│   ├── api/                          # Node.js + Express + Prisma + Socket.IO backend API
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Relational schema (35+ models, sequences, verification queue, audit logs)
│   │   │   ├── migrations/           # SQL migrations cleanly versioned for deploy
│   │   │   └── seed/                 # Real data seeders for 10 UP districts, divisions, 129 blocks, 62 officials/MPs/MLAs, tourism
│   │   ├── src/
│   │   │   ├── config/               # env validation, Prisma singleton, Swagger OpenAPI specification
│   │   │   ├── jobs/                 # SLA monitoring & email retry background worker
│   │   │   ├── middleware/           # Auth session verification, RBAC guards, helmet security headers, rate limiters
│   │   │   ├── routes/               # Modular Express routers (/auth, /complaints, /authority-requests, /districts, /officers, /tourism, /admin...)
│   │   │   ├── services/             # Atomic Complaint ID generator, Routing Engine, Email templates, Storage, CAPTCHA, AI proxy
│   │   │   └── utils/                # Argon2id crypto, SHA-256 tokens, XSS sanitization, standard response helpers
│   │   └── tests/                    # Supertest + Vitest PostgreSQL integration & concurrency security tests
│   └── ai-service/                   # Independent Python FastAPI NLP microservice (NAGAR SAHAYAK AI)
│       ├── app/
│       │   ├── api/                  # Versioned /api/v1/{classify,duplicates,summarize,chat,translate,analytics-insights}
│       │   ├── classifiers/          # TF-IDF Logistic/Linear classifier with local rule-based booster
│       │   ├── duplicate_detection/  # Cosine similarity checker scoped within candidate district complaints
│       │   ├── nlp/                  # 224-sample labeled bilingual corpus + Hindi-English civic glossary
│       │   └── services/             # Summarizer, bilingual chatbot, analytics insight generator
│       ├── tests/                    # Pytest unit tests + held-out split accuracy evaluator (test_ai_service.py, evaluate.py)
│       └── main.py                   # FastAPI application entrypoint
├── packages/shared/                  # Shared constants, validation schemas & 10-district codes
├── docs/                             # Comprehensive architecture, API, DB, security, verification & deployment guides
│   └── screenshots/                  # Verified headless Playwright UI screenshots
├── scripts/
│   ├── database/                     # Local UTF-8 PostgreSQL runner & JSON backup exporter
│   ├── setup-admin/                  # Cryptographic first-Super-Admin CLI bootstrapper
│   └── verification/                 # Frontend bundle secret scanner & full-stack Playwright E2E runner
├── tests/e2e/                        # Browser Playwright E2E specification
├── .env.example                      # Root reference environment template
├── README1.md                        # Primary beginner-friendly project documentation (this file)
└── package.json                      # NPM workspace orchestration
```

---

## 5. Software Prerequisites

Install and prepare these tools before local setup or cloud deployment:

| Tool / Service | Recommended Version | Purpose | Official Link |
| :--- | :--- | :--- | :--- |
| **Node.js & npm** | `v20.x` or `v22.x` LTS | Frontend, Express API, Prisma CLI, E2E scripts | https://nodejs.org/ |
| **Python & pip** | `3.11+` (`3.14` tested) | FastAPI AI microservice & pytest suite | https://www.python.org/downloads/ |
| **Git** | Latest | Version control & pushing to GitHub | https://git-scm.com/downloads |
| **VS Code** | Latest | Code editor & integrated terminal | https://code.visualstudio.com/ |
| **Supabase** | Free / Pro Tier | Cloud Managed PostgreSQL + Private Storage Buckets | https://supabase.com/ |
| **GitHub Account** | Free | Source control repository | https://github.com/ |
| **Vercel Account** | Hobby / Pro | Frontend hosting (`apps/web`) | https://vercel.com/ |
| **Railway Account** | Starter / Pro | Express API (`apps/api`) & FastAPI AI (`apps/ai-service`) hosting | https://railway.app/ |
| **Cloudflare Turnstile** | Free Tier | Anti-bot verification on login, registration, authority requests | https://dash.cloudflare.com/ |
| **Resend** | Free / Pro | Transactional emails for complaint registration & authority links | https://resend.com/ |

---

## 6. Supabase PostgreSQL & Private Storage Setup

Use these steps when moving from local embedded PostgreSQL to production **Supabase**:

1. **Create a Supabase Project:** Sign in to [Supabase](https://supabase.com/), create a new project in **Mumbai (`ap-south-1`)** for low latency across Uttar Pradesh, and record your database password safely.
2. **Collect Database Connection URLs (`Settings -> Database`):**
   - `DATABASE_URL` (Connection Pooler — Transaction / Session URI with `?pgbouncer=true&sslmode=require`)
   - `DIRECT_URL` (Direct Connection URI on port `5432`, required by `prisma migrate deploy`)
3. **Collect Server-Only Storage Credentials (`Settings -> API`):**
   - `SUPABASE_URL` (Project URL, e.g. `https://<project-ref>.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY` (**NEVER** expose in `apps/web` or any `VITE_*` variable!)
4. **Create Private Storage Buckets (`Storage -> New Bucket`):**
   Create these buckets and keep **Public bucket = OFF** for private citizen/authority evidence:
   - `complaint-photos` (Private — citizen photos)
   - `complaint-documents` (Private — PDFs & authority proof orders)
   - `resolution-evidence` (Private — authority resolution photos)
   - `profile-images` (Private)
   - `public-assets` (Optional for admin-uploaded public civic banners)
5. **Apply Migrations, Generate Client & Seed Data:**
   ```powershell
   cd nagar-setu
   npm --workspace=apps/api run db:generate
   npm --workspace=apps/api run db:migrate:deploy
   npm --workspace=apps/api run db:seed
   ```
6. **Verify Persistence:** Sign in to Supabase Table Editor and confirm `districts` (`10`), `departments` (`140`), `officers` (`62`), `tourism_places` (`35`), and `complaint_categories` (`16`) exist.

---

## 7. Local Installation & Running All Services

### Windows PowerShell (Zero External Cloud Account Required Locally)

NAGAR SETU ships with a local **PostgreSQL 18 embedded runner** (`embedded-postgres`), local signed private file storage (`apps/api/storage/`), a math CAPTCHA fallback, and PostgreSQL-logged email previews so you can test the entire platform offline right away.

```powershell
# 1. Clone and enter project directory
git clone https://github.com/<your-username>/nagar-setu.git
cd nagar-setu

# 2. Install Node workspace dependencies (packages/shared, apps/api, apps/web, root tooling)
npm install

# 3. Install Python dependencies (recommended virtual environment)
python -m venv apps\ai-service\.venv
.\apps\ai-service\.venv\Scripts\Activate.ps1
pip install -r apps\ai-service\requirements.txt

# 4. Copy environment examples
Copy-Item .env.example .env
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\web\.env.example apps\web\.env
Copy-Item apps\ai-service\.env.example apps\ai-service\.env

# 5. Start local UTF-8 PostgreSQL + apply Prisma schema + seed 10 UP districts + create Admin
# Terminal 1 (keeps PostgreSQL alive on 127.0.0.1:54329):
npm run dev:db

# Terminal 2:
npm --workspace=apps/api run db:generate
npm --workspace=apps/api run db:migrate:deploy
npm --workspace=apps/api run db:seed
npm run setup:admin

# 6. Build shared types and run all 3 application servers across terminals:
npm --workspace=packages/shared run build
npm run dev:ai      # Starts Python FastAPI on http://127.0.0.1:8000
npm run dev:api     # Starts Express + Socket.IO on http://127.0.0.1:4000
npm run dev:web     # Starts React Vite UI on http://127.0.0.1:5173
```

### macOS / Linux Commands

```bash
git clone https://github.com/<your-username>/nagar-setu.git
cd nagar-setu
npm install
python3 -m venv apps/ai-service/.venv && source apps/ai-service/.venv/bin/activate
pip install -r apps/ai-service/requirements.txt
cp .env.example .env && cp apps/api/.env.example apps/api/.env && cp apps/web/.env.example apps/web/.env
npm --workspace=packages/shared run build
npm --workspace=apps/api run db:generate
npm --workspace=apps/api run db:migrate:deploy
npm --workspace=apps/api run db:seed
npm run setup:admin
# Start services in separate shells:
npm run dev:ai
npm run dev:api
npm run dev:web
```

> **Local Cookie Tip:** Keep `VITE_API_URL=` and `VITE_SOCKET_URL=` **blank** inside `apps/web/.env` when developing locally. Vite proxies `/api` and `/socket.io` same-origin so browser cookies remain `SameSite=Lax` across `127.0.0.1:5173` and `localhost:5173`.

---

## 8. Super Admin Credential Generation & Recovery

NAGAR SETU **never** hardcodes any Admin password in source code or frontend bundles.

- **First Super Admin Bootstrap (`scripts/setup-admin/bootstrap.ts`):**
  Run `npm run setup:admin`. The script checks if a `SUPER_ADMIN` user already exists. On first creation, it generates a **cryptographically random strong password** via `crypto.randomBytes`, hashes it with **Argon2id**, inserts the Super Admin record into PostgreSQL, and prints + saves one-time setup credentials locally to `scripts/setup-admin/.bootstrap-credentials.txt` (gitignored).
- **Rotate or Recover Admin Password:**
  ```powershell
  npm --workspace=apps/api run setup:admin -- --reset-password
  ```
- **Delete Temporary File After First Login:** Sign in at `/admin/login`, change your password from profile/security settings or rotate, revoke any stray sessions, and delete `.bootstrap-credentials.txt`.

---

## 9. CAPTCHA Verification (Cloudflare Turnstile & Local Fallback)

| Environment | Variables Required | Behavior |
| :--- | :--- | :--- |
| **Local Development** | Leave `TURNSTILE_SITE_KEY=` and `TURNSTILE_SECRET_KEY=` blank | `GET /api/auth/captcha` issues an HMAC-signed math challenge verified securely by `verifyCaptchaToken()` in Express. |
| **Production** | `VITE_TURNSTILE_SITE_KEY` (frontend) + `TURNSTILE_SECRET_KEY` (backend) | Frontend mounts Cloudflare Turnstile widget; backend calls `https://challenges.cloudflare.com/turnstile/v0/siteverify` before accepting registration, login, password reset, or authority requests. |

---

## 10. Email Notifications (Resend & Database Delivery Logs)

When `RESEND_API_KEY` and a domain-verified `EMAIL_FROM` are set in `apps/api/.env`:

- **Citizen Complaint Registration Confirmation:** Dispatches immediately on complaint creation with exact formal subject:
  `NAGAR SETU — Your Complaint Has Been Successfully Registered`  
  Includes Complaint ID, District, Department, Category, Submission Timestamp, and a clickable **`[TRACK YOUR COMPLAINT]`** CTA linking cleanly to `/track?id=<ComplaintID>&access=<CryptographicToken>`.
- **Tamper-Proof Tracking Link:** If a tampered `?access=` token is supplied to `/api/complaints/track/:id`, Express returns `403 INVALID_TRACKING_TOKEN` while leaving anonymous non-PII status tracking available directly when searching by Complaint ID without a URL token.
- **Department Alerts & Delivery Logs:** Every email (confirmation, department notice, email verification, password reset, single-use authority activation link) logs into `email_delivery_logs` with `PENDING`, `SENT`, `PREVIEW_ONLY`, or `FAILED` status and retries transient failures in `slaWorker.ts`.
- **Unconfigured Fallback:** Without `RESEND_API_KEY`, emails record transparently as `PREVIEW_ONLY` in PostgreSQL so complaints are never dropped.

---

## 11. NAGAR SAHAYAK AI Service (Python FastAPI)

| Aspect | Detail |
| :--- | :--- |
| **Framework & ML** | Python FastAPI + Pydantic v2 + `scikit-learn` TF-IDF Logistic/Linear classifier (`apps/ai-service`) |
| **Held-Out Evaluation** | Measured via `python -m apps.ai_service.tests.evaluate` across 224 balanced bilingual examples (16 civic categories, 25% stratified test split): **87.5% accuracy (`0.875`) / `0.8688` macro-F1** on 56 unseen test samples. No unmeasured claims. |
| **Endpoints** | `GET /health`, `POST /api/v1/classify`, `POST /api/v1/duplicates`, `POST /api/v1/summarize`, `POST /api/v1/chat`, `POST /api/v1/translate`, `POST /api/v1/analytics-insights` |
| **Offline Behavior** | Express wraps every call with an abort timeout (`8000ms`) and degrades to deterministic Hindi-English regex/keyword recommendations while preserving full platform uptime. |
| **Optional Heavy Packages** | `pandas`, `spacy`, and `sentence-transformers` are documented as commented optional upgrades in `apps/ai-service/requirements.txt` so local and constrained Railway builds stay fast. |

---

## 12. Authority Verification & Single-Use Onboarding Workflow

Officials **cannot** self-register into a district/department queue:

```mermaid
sequenceDiagram
    participant Officer as District / Dept Official
    participant Web as Web Portal (/authority/request-access)
    participant API as Express Backend (/api/authority-requests)
    participant Admin as Super / District Admin (/admin/dashboard)
    participant Email as Resend / Email Log

    Officer->>Web: Submit details, designation, district, dept, optional proof doc + CAPTCHA
    Web->>API: POST /api/authority-requests
    API-->>Officer: Recorded as PENDING (no login privileges granted yet)
    Admin->>API: Review request in "Authority Verification" tab (UNDER_REVIEW / INFO_REQUESTED / REJECT)
    Admin->>API: Click "Approve & Send Activation Link" (assign district, dept, role)
    API->>Email: Send single-use expiring /authority/activate?token=... link (NO plaintext password)
    Officer->>Web: Open activation link, confirm email & set own strong password
    Web->>API: POST /api/authority-requests/activate (Argon2id hash, token permanently retired)
    Officer->>Web: Log in cleanly at /login scoped strictly to approved District & Department
```

Admins can also generate **Single-Use Direct Invitations** (`Invitations & Officers` tab), revoke unused tokens (`410 INVITATION_REVOKED`), approve registrations, or immediately suspend/revoke active authorities (`SESSION` tokens revoked in PostgreSQL).

---

## 13. Citizen & Super Admin Workflows

### Citizen Workflow
1. Register at `/register` with full name, email, 10-digit Indian mobile, strong password, district, preferred language (`en`/`hi`), and CAPTCHA.
2. Verify email ownership (`/verify-email?token=...`) and log in at `/login`.
3. Open **Raise Complaint**: select District -> Urban/Rural -> Ward/Gram Panchayat & Block -> Category -> Title & Description -> Optional Photo/PDF upload -> Optional Browser GPS & adjustable Leaflet map pin -> Submit.
4. Receive atomic permanent Complaint ID (`NS-<DIST>-<YYYY>-000001`), confirmation email (`NAGAR SETU — Your Complaint Has Been Successfully Registered`), and track real-time Socket.IO updates, authority remarks, resolution evidence, rating feedback, or reopen request.

### Super Admin Control Centre (`/admin/login` -> `/admin/dashboard`)
- **Global Overview:** KPI cards, District volume Recharts histogram, live integration status badges.
- **Authority Verification:** Separate queue (`PENDING -> UNDER_REVIEW -> APPROVED / REJECTED / INFO_REQUESTED / SUSPENDED`) with jurisdiction overrides, proof download, and one-time activation link dispatch.
- **Officials & Tourism (`AdminDirectoryPanel`):** Add/verify Administrative Officials (`DM`, `CDO`, `SDM`, `Nagar Ayukt`) and Elected Representatives (`MP`, `MLA` with constituencies & terms) + Manage Know Your City places and Wikimedia photo attributions.
- **Districts & Sub-units:** Add districts, tehsils, blocks, wards, export district JSON.
- **Departments, Routing & SLA:** Configure urban/rural routing rules, department verified emails, add complaint categories, edit SLA response/resolution targets.
- **Global Complaints, Citizens, Website CMS, Security Posture & Audit Logs:** Inspect all districts, filter unrouted complaints, reassign departments, toggle citizen status, edit bilingual CMS copy, inspect Argon2id/session security posture, and search immutable append-only audit logs.

---

## 14. API Reference & OpenAPI Documentation

Interactive Swagger/OpenAPI UI runs live on the Express server at: **`http://127.0.0.1:4000/api/docs`** (or `/api/docs.json`).

| Module | Endpoint Base | Key Operations | Auth / Role |
| :--- | :--- | :--- | :--- |
| **Health** | `/api/health` | DB connectivity, AI service status, config flags | Public |
| **Auth** | `/api/auth` | `/captcha`, `/register`, `/verify-email`, `/login`, `/admin/login`, `/logout`, `/sessions`, `/me`, `/forgot-password`, `/reset-password` | Public / Auth |
| **Complaints** | `/api/complaints` | `POST /`, `GET /`, `GET /track/:number`, `GET /:id`, `PATCH /:id/status`, `POST /:id/accept`, `POST /:id/transfer`, `POST /:id/escalate`, `POST /:id/reopen` | Public (`track`), Role-Scoped |
| **Attachments** | `/api/attachments` | `POST /upload`, `GET /:id/signed-url`, `GET /download/:bucket/*` | Owner / Dept / Admin / HMAC Signed |
| **Authority Verification** | `/api/authority-requests` | `POST /`, `GET /`, `GET /:id/document`, `PATCH /:id/review`, `GET /activate/:token`, `POST /activate` | Public (`POST`, `activate`) / Admin (`review`) |
| **Invitations** | `/api/invitations` | `POST /`, `GET /`, `GET /validate/:token`, `POST /redeem`, `POST /:id/approve`, `POST /:id/revoke` | Public (`validate`, `redeem`) / Admin |
| **Districts & Subunits** | `/api/districts`, `/api/locations` | `GET /`, `GET /:slugOrId`, `POST /`, `PATCH /:id`, `GET /:id/export`, subunits management | Public (`GET`) / Super Admin |
| **Officers & Tourism** | `/api/officers`, `/api/tourism` | CRUD for officials (DM/CDO/SDM/MP/MLA) & heritage sites + images with license metadata | Public (`GET`) / Admin |
| **Messages & Feedback** | `/api/messages`, `/api/feedback` | Citizen-authority complaint chat, star rating & review creation | Scoped Participants |
| **AI Proxy** | `/api/ai` | `/classify`, `/duplicates`, `/summarize`, `/chat`, `/translate`, `/admin-insights` | Auth (Role-Checked) |
| **Admin, Settings, Audit** | `/api/admin`, `/api/settings`, `/api/audit`, `/api/reports` | Global stats, `/roles-permissions`, citizen management, `/cms/:key`, `/public`, `/export`, append-only `/audit` | Admin (`export`, `audit`) / Public (`reports/public`) |

See [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) for request/response JSON payloads and status codes.

---

## 15. Database Design & ER Diagram

Core schema defined in `apps/api/prisma/schema.prisma`: **35+ tables** enforcing district isolation, foreign keys, indexed queries, and atomic Complaint ID generation via `complaint_sequences`.

```mermaid
erDiagram
    DIVISIONS ||--o{ DISTRICTS : contains
    DISTRICTS ||--o{ TEHSILS : contains
    DISTRICTS ||--o{ BLOCKS : contains
    DISTRICTS ||--o{ WARDS : contains
    DISTRICTS ||--o{ GRAM_PANCHAYATS : contains
    DISTRICTS ||--o{ DEPARTMENTS : hosts
    DISTRICTS ||--o{ OFFICERS : has
    DISTRICTS ||--o{ TOURISM_PLACES : features
    DISTRICTS ||--o{ COMPLAINTS : receives
    USERS ||--o{ SESSIONS : holds
    USERS ||--o{ COMPLAINTS : submits
    DEPARTMENTS ||--o{ COMPLAINTS : assigned_to
    COMPLAINTS ||--o{ COMPLAINT_ATTACHMENTS : includes
    COMPLAINTS ||--o{ COMPLAINT_STATUS_HISTORY : tracks
    COMPLAINTS ||--o{ COMPLAINT_MESSAGES : contains
    COMPLAINTS ||--o{ FEEDBACK : collects
    AUTHORITY_ACCESS_REQUESTS }o--|| DISTRICTS : targets
    AUTHORITY_ACCESS_REQUESTS }o--|| DEPARTMENTS : targets
    AUTHORITY_ACCESS_REQUESTS }o--o| AUTHORITY_INVITATIONS : issues_activation
    TOURISM_PLACES ||--o{ TOURISM_IMAGES : displays
```

See [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) and [`docs/BACKUP_AND_RECOVERY.md`](docs/BACKUP_AND_RECOVERY.md).

---

## 16. Purpose of GitHub & PowerShell Push Workflow

### Why We Use GitHub
- **Source Code Storage & Off-Site Backup:** Safeguards every workspace (`apps/web`, `apps/api`, `apps/ai-service`, `packages/shared`, `docs/`).
- **Version Control & Release History:** Tracks every change cleanly with reversible commits and tags.
- **Branch Management & Pull Requests:** Isolates feature development from `main`, enabling code review and CI verification before merging.
- **Issue Tracking & Automated Deployment Triggers:** Vercel and Railway watch `main` automatically when connected to GitHub.

### Safe Push Procedure (Windows PowerShell)

**Always verify `.env` and secret credential files are ignored before committing!**

```powershell
# 1. Verify .gitignore excludes .env files, local Postgres data, private storage & admin bootstrap secrets
Get-Content .gitignore

# 2. Initialize Git (if not already initialized) and check clean status
git init
git status --short

# Verify NO .env or .bootstrap-credentials.txt appears in git status!
git add .
git commit -m "feat: upgrade NAGAR SETU multi-district civic platform"

# 3. Connect remote repository and push main branch
git branch -M main
git remote add origin https://github.com/<your-username>/nagar-setu.git
git push -u origin main

# 4. Recommended branching workflow for future updates:
git checkout -b feat/new-district-support
# ... make edits & test ...
git push -u origin feat/new-district-support
```

Enable **Branch Protection** on `main` in GitHub (`Settings -> Branches -> Add rule -> Require pull request reviews`).

---

## 17. Vercel Deployment (Frontend)

1. Sign in to [Vercel](https://vercel.com/) -> **Add New Project** -> Import your `nagar-setu` GitHub repository.
2. **Root Directory:** Set to `apps/web` *(or leave at root and override build settings with monorepo workspace)* — using root + monorepo install/build commands works seamlessly with `packages/shared`:
   - **Install Command:** `npm install`
   - **Build Command:** `npm --workspace=packages/shared run build && npm --workspace=apps/web run build`
   - **Output Directory:** `apps/web/dist`
3. **Configure Environment Variables (Public `VITE_*` ONLY):**
   - `VITE_API_URL=https://<your-api-service>.up.railway.app`
   - `VITE_SOCKET_URL=https://<your-api-service>.up.railway.app`
   - `VITE_TURNSTILE_SITE_KEY=<your-turnstile-site-key>`
4. **SPA Routing (`apps/web/vercel.json`):** Configured so client routes (`/admin/login`, `/authority/activate`, `/know-your-city`) rewrite cleanly to `index.html`.
5. Deploy and verify `https://<your-app>.vercel.app`.

---

## 18. Railway Deployment (Express API & Python AI Service)

Create **one Railway Project** containing **two services** pointing to your GitHub repo:

### Service 1: Express Backend (`apps/api`)
- **Build Command:** `npm install && npm --workspace=packages/shared run build && npm --workspace=apps/api run db:generate && npm --workspace=apps/api run build`
- **Pre-Deploy / Migrate Command:** `npm --workspace=apps/api run db:migrate:deploy` *(and run `npm --workspace=apps/api run db:seed` & `npm run setup:admin` once cleanly via Railway shell)*
- **Start Command:** `npm --workspace=apps/api run start`
- **Required Variables:**
  `NODE_ENV=production`, `PORT=4000`, `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `JWT_SECRET`, `FRONTEND_URL=https://<your-app>.vercel.app`, `AI_SERVICE_URL=http://<ai-service>.railway.internal:8000` (or HTTPS Railway domain), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `TURNSTILE_SECRET_KEY`.

### Service 2: Python AI Service (`apps/ai-service`)
- **Root Directory:** `apps/ai-service`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Verify `https://<ai-domain>.up.railway.app/health` returns `{"status": "ok"}`.

---

## 19. Running Automated & End-to-End Tests

Run these verification commands locally (PowerShell):

```powershell
# 1. Compile TypeScript packages and Vite production bundle + Secret Audit
npm run build
node scripts/verification/check-secrets.mjs

# 2. Frontend component & bilingual/theme tests (Vitest + React Testing Library)
npm run test:web

# 3. Python FastAPI AI service unit tests + held-out dataset evaluation
npm run test:ai
python -m apps.ai_service.tests.evaluate

# 4. PostgreSQL-connected Express Backend Integration & Security Suite
node scripts/database/with-local-pg.mjs "npm --workspace=apps/api run test"

# 5. Full Live Multi-Service Playwright E2E Suite + Backend Restart Persistence + AI Offline Fallback
node scripts/verification/run-live-e2e.mjs
```

See the full, honest pass/fail matrix and blocked external dependency list in [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) and [`docs/PLATFORM_GUIDE.md`](docs/PLATFORM_GUIDE.md).

---

## 20. Troubleshooting Guide

| Issue | Probable Cause | Fix |
| :--- | :--- | :--- |
| **Cookies fail to persist login locally** | `VITE_API_URL` set to different host/port than Vite (`127.0.0.1:5173` vs `localhost:4000`) | Keep `VITE_API_URL=` and `VITE_SOCKET_URL=` empty locally so Vite proxies same-origin `/api` and `/socket.io`. |
| **CORS / Cookie rejection in production** | `FRONTEND_URL` mismatch or HTTP instead of HTTPS | Set exact `https://...vercel.app` URL in Railway `FRONTEND_URL` and deploy both over HTTPS (`SameSite=None; Secure`). |
| **Prisma `migrate deploy` fails** | Missing `DIRECT_URL` or pooled PgBouncer URI assigned to `DIRECT_URL` | Point `DIRECT_URL` directly to Supabase port `5432` URI (non-pooler). |
| **Hindi text fails in local Windows PG** | Postgres cluster initialized with `WIN1252` locale | Our local runners pass `--encoding=UTF8`; if `.local-pg` existed previously under wrong encoding, delete `.local-pg` and rerun `npm run dev:db`. |
| **Email shows `PREVIEW_ONLY` instead of arriving** | `RESEND_API_KEY` not set or sender unverified | Configure verified domain in Resend + `RESEND_API_KEY` + `EMAIL_FROM` in `apps/api/.env`. |
| **AI service shows `typescript-rule-fallback`** | Python FastAPI not running on port `8000` | Start `npm run dev:ai` locally or verify `AI_SERVICE_URL` in Railway. Platform remains usable in fallback mode. |
| **Private image preview/download returns `403`** | Cross-district/user attempt or expired signed URL | Verify ownership/role (`CITIZEN` owner, department `AUTHORITY`, or `ADMIN`) and request fresh signed URL from `/api/attachments/:id/signed-url`. |
| **Playwright fails in locked headless sandbox** | Chromium/Edge Crashpad named-pipe restriction | Run `node scripts/verification/run-live-e2e.mjs` directly in standard host terminal with Edge/Chromium installed. |

---

## 21. Platform Maintenance & Data Stewardship

- **Updating Officials & MPs/MLAs:** Transfers and elections change public officeholders. Use `/admin/dashboard` -> **Officials & Tourism** to update incumbent names, constituencies, terms, verification dates, and source links (`official_directory`). Mark unconfirmed details as `VERIFICATION_REQUIRED`.
- **Database Backups:** Export logical backups cleanly with `node scripts/database/backup.mjs`, and enable Supabase Point-in-Time Recovery (PITR) for production workloads.
- **No Uncontrolled Complaint Deletion:** Normal user/authority dashboards preserve full complaint & status history; data archival respects retention & privacy workflows.

---

## 22. Limitations, Attribution & Developer

- **Platform Classification:** Independent civic-technology platform (`Smart • Transparent • People-Centric`). Not affiliated with or authorised by the Government of Uttar Pradesh.
- **External Dependencies Requiring User Keys:** Live Cloudflare Turnstile checks, live Resend inbox emails, cloud Supabase PostgreSQL/Storage buckets, Redis/BullMQ queueing, and cloud Vercel/Railway hosting await your credentials/accounts.
- **Imagery & Data Sources:** Monument photography is sourced locally from genuine Wikimedia Commons open-licensed works with per-image photographer attribution and license badges (`CC BY-SA 4.0`, `CC BY 4.0`, `GFDL 1.2`, `CC0`, `Public Domain`), and unverified slots explicitly show neutral `"Verified photo pending admin upload"` cards. See [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).
- **License:** Open-source MIT License ([`LICENSE`](LICENSE)).

### Meet the Developer
- **Name:** **Subhash Mourya**
- **LinkedIn:** https://www.linkedin.com/in/subhashm2005/
- **Email:** subhashmourya0973@gmail.com
- **Architecture Philosophy:** Clean, bilingual, verifiable public-service engineering connecting citizens, departments, and administrators transparently.
