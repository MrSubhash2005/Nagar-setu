# NAGAR SETU — Multi-District Smart Civic Governance & Public Complaint Management Platform

> **Important Independence Notice**: NAGAR SETU is an **independent civic technology platform**. It is **not** an officially authorised Government of Uttar Pradesh or municipal corporation portal unless formally adopted by a public body. All district portals, administrative counts, and official contacts reference public `.nic.in`, `.gov.in`, and municipal sources; unverified items are explicitly flagged `Verification Required`.

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Screenshots & Project Overview](#2-screenshots--project-overview)
3. [System Architecture](#3-system-architecture)
4. [Complete Folder Structure](#4-complete-folder-structure)
5. [Software Prerequisites](#5-software-prerequisites)
6. [Cloud Integration & Deployment Guide](#6-cloud-integration--deployment-guide)
7. [Local Installation (Step-by-Step)](#7-local-installation-step-by-step)
8. [Admin Credential Generation & Recovery](#8-admin-credential-generation--recovery)
9. [CAPTCHA Configuration (Cloudflare Turnstile)](#9-captcha-configuration-cloudflare-turnstile)
10. [Email Configuration (Resend & Bilingual Templates)](#10-email-configuration-resend--bilingual-templates)
11. [AI Service Setup — NAGAR SAHAYAK AI](#11-ai-service-setup--nagar-sahayak-ai)
12. [Authority Onboarding Workflow](#12-authority-onboarding-workflow)
13. [Citizen Workflow](#13-citizen-workflow)
14. [Super Admin Control Centre Workflow](#14-super-admin-control-centre-workflow)
15. [API Documentation & OpenAPI Swagger](#15-api-documentation--openapi-swagger)
16. [Database Documentation & ER Diagram](#16-database-documentation--er-diagram)
17. [Architecture Documentation & User Guides](#17-architecture-documentation--user-guides)
18. [Troubleshooting Guide](#18-troubleshooting-guide)
19. [Automated & Manual Testing](#19-automated--manual-testing)
20. [Platform Maintenance](#20-platform-maintenance)
21. [Limitations & Future Scope](#21-limitations--future-scope)

---

## 1. Project Introduction

- **Project Name**: **NAGAR SETU** — *Connecting Citizens & Authorities*
- **Full Name**: Multi-District Smart Civic Governance and Public Complaint Management Platform
- **Problem Statement**: Citizens in urban municipal wards and rural Gram Panchayats frequently face uncertainty regarding which department (Nagar Nigam, PWD, Jal Nigam/Jal Kal, UPPCL Electricity, Gram Panchayat, BDO, District Collectorate) handles a local civic grievance, leading to misrouted complaints, zero auditability, and lack of bilingual accessibility.
- **Proposed Solution**: A single centralized, multi-district web platform with strict PostgreSQL data permanence, district-specific department routing rules, atomic backend Complaint ID generation (`NS-GKP-2026-000001`), role-separated portals (`Citizen`, `Authority`, `Super/District Admin`), real-time notifications, bilingual English/Hindi support (`Noto Sans Devanagari`), and a local Python FastAPI AI assistant (**NAGAR SAHAYAK AI**) with full TypeScript fallback.
- **Supported Uttar Pradesh Districts (10 Districts in 1 Unified Database)**:
  1. **Gorakhpur (`GKP`)** — Gorakhpur Division
  2. **Lucknow (`LKO`)** — Lucknow Division
  3. **Varanasi (`VNS`)** — Varanasi Division
  4. **Prayagraj (`PRY`)** — Prayagraj Division
  5. **Meerut (`MRT`)** — Meerut Division
  6. **Kanpur Nagar (`KNP`)** — Kanpur Division
  7. **Ayodhya (`AYO`)** — Ayodhya Division
  8. **Agra (`AGR`)** — Agra Division
  9. **Moradabad (`MBD`)** — Moradabad Division
  10. **Bareilly (`BLY`)** — Bareilly Division
- **Core Technology Stack**:
  - **Frontend (`apps/web`)**: React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router, TanStack Query, Axios, Recharts, Leaflet + OpenStreetMap, Socket.IO Client, `i18next`, Lucide React.
  - **Backend API (`apps/api`)**: Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL, Socket.IO, Zod, Argon2id (`argon2`), Helmet, Express Rate Limit, Swagger (`swagger-jsdoc` / `swagger-ui-express`), Multer.
  - **AI Microservice (`apps/ai-service`)**: Python 3, FastAPI, Uvicorn, scikit-learn (word + character n-gram TF-IDF + Logistic Regression), TF-IDF cosine duplicate detection, extractive complaint summarizer, bilingual EN/HI civic glossary & chatbot.
  - **Shared Package (`packages/shared`)**: Cross-stack Zod validation schemas and constants (`STATUS_LIFECYCLE`, `CATEGORIES`).

---

## 2. Screenshots & Project Overview

All screenshots below were captured from the live running platform during end-to-end verification (`tests/e2e/nagar-setu.spec.ts`):

| Desktop Homepage (English) | Bilingual Hindi View (`Noto Sans Devanagari`) |
| :---: | :---: |
| ![Homepage Desktop](docs/screenshots/homepage-desktop.png) | ![Homepage Hindi](docs/screenshots/homepage-hindi.png) |

| 360px Mobile Responsive Layout | District Directory (`10 UP Districts`) |
| :---: | :---: |
| ![Mobile 360px](docs/screenshots/homepage-mobile-360px.png) | ![District Selection](docs/screenshots/districts-selection.png) |

| Know Your City & Verified Official Sources | Citizen Dashboard Overview |
| :---: | :---: |
| ![Know Your City](docs/screenshots/know-your-city.png) | ![Citizen Dashboard](docs/screenshots/citizen-dashboard.png) |

| Authority Department Workbench | Super Admin Control Centre |
| :---: | :---: |
| ![Authority Dashboard](docs/screenshots/authority-dashboard.png) | ![Admin Dashboard](docs/screenshots/admin-dashboard.png) |

| NAGAR SAHAYAK AI (Hindi Complaint Triage) | Public Anonymised Complaint Tracking |
| :---: | :---: |
| ![AI Assistant](docs/screenshots/ai-assistant.png) | ![Track Complaint](docs/screenshots/track-complaint.png) |

---

## 3. System Architecture

NAGAR SETU follows a decoupled three-tier architecture sharing a single central PostgreSQL database and optional private Supabase Storage:

```mermaid
flowchart LR
    U["Citizen / Authority / Admin Browser<br/>React + Vite + Tailwind + i18next"] -->|HTTPS / REST + Cookies<br/>Socket.IO| API["Express API Server<br/>Node.js + TypeScript + Prisma<br/>Port 4000"]
    API -->|SQL / Transactions<br/>Row Isolation| DB[("PostgreSQL / Supabase<br/>40 Relational Tables")]
    API -->|Upload / Signed URLs| ST["Private Storage<br/>Supabase Buckets or<br/>Local Disk Storage"]
    API -->|HTTP JSON + 3s Timeout<br/>Graceful Fallback| AI["NAGAR SAHAYAK AI<br/>Python FastAPI + scikit-learn<br/>Port 8000"]
    API -->|REST / DB Preview Log| MAIL["Resend Email Provider<br/>Bilingual EN/HI Emails"]
    U -.->|Site Key Widget| CAP["Cloudflare Turnstile<br/>or Local Dev Challenge"]
    API -.->|Siteverify API| CAP
```

### Data Flow Summary

1. **Citizen Submission Flow**: Citizen signs in using HTTP-only session cookie -> submits complaint on `/citizen/dashboard` -> Express validates Zod schema & file magic bytes (`PNG`/`JPEG`/`WebP`/`PDF`) -> runs deterministic routing engine (`District` + `AreaType URBAN/RURAL` + `Category` -> District Department + SLA Policy) -> executes PostgreSQL transaction incrementing `ComplaintSequence` (`NS-<CODE>-<YEAR>-<6-DIGIT>`) -> writes `Complaint`, `ComplaintStatusHistory`, `ComplaintAssignment`, `Notification`, and `EmailDeliveryLog` -> emits Socket.IO event to district department room.
2. **Authority Resolution Flow**: Invited officer registers via single-use SHA-256 hashed invitation token -> awaits Super/District Admin approval -> inspects only their `districtId` + `departmentId` queue -> posts official remark, optional resolution evidence file, or transfers department -> transitions status (`SUBMITTED -> RECEIVED -> ASSIGNED -> IN_PROGRESS -> AWAITING_INFO -> RESOLVED -> CLOSED`).
3. **AI Resilience Guarantee**: Calls from Express `/api/ai/*` time out cleanly at `3000ms` and fall back to TypeScript keyword classification (`localClassifyFallback`) if `apps/ai-service` is unavailable. Citizens never lose the ability to submit or track complaints.

---

## 4. Complete Folder Structure

```text
nagar-setu/
├── apps/
│   ├── web/                          # React + Vite + TypeScript frontend
│   │   ├── public/assets/nagar-setu-logo.jpg
│   │   ├── src/
│   │   │   ├── __tests__/            # Frontend Vitest suite (App.test.tsx)
│   │   │   ├── components/           # Navbar, Footer (with Meet the Developer modal), CaptchaWidget, MapPicker, StatusBadge, ComplaintTimeline, NagarSahayakWidget
│   │   │   ├── contexts/             # AuthContext, ThemeContext, ToastContext
│   │   │   ├── dashboards/
│   │   │   │   ├── citizen/CitizenDashboard.tsx
│   │   │   │   ├── authority/AuthorityDashboard.tsx
│   │   │   │   └── admin/AdminDashboard.tsx
│   │   │   ├── i18n/index.ts         # Complete English & simple Hindi translations
│   │   │   ├── lib/api.ts            # Axios client (withCredentials: true)
│   │   │   └── pages/                # HomePage, AboutHowPage, ServicesPage, DistrictsPage, KnowYourCityPage, TrackPage, AuthPages, StaticLegalPages
│   │   ├── .env.example
│   │   ├── vercel.json               # SPA fallback rewrites for Vercel
│   │   └── vite.config.ts            # Dev & Preview proxy (/api & /socket.io -> 127.0.0.1:4000)
│   │
│   ├── api/                          # Express + TypeScript backend API
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # 40 relational models & enums
│   │   │   ├── migrations/           # SQL migrations (20261210135302_init)
│   │   │   └── seed/                 # Modular 10-district authentic UP seeders
│   │   ├── src/
│   │   │   ├── config/               # env.ts, prisma.ts, swagger.ts
│   │   │   ├── jobs/slaWorker.ts     # SLA breach escalation & email retry background cycle
│   │   │   ├── middleware/auth.ts    # Session cookie extraction, RBAC, CSRF Origin check, Rate Limiters
│   │   │   ├── routes/               # 15 route modules mounted under /api/*
│   │   │   ├── services/             # ai, audit, captcha, complaintId, email, notification, routing, storage
│   │   │   ├── sockets/index.ts      # Authenticated Socket.IO district/user rooms
│   │   │   ├── utils/                # Argon2id crypto, SHA-256 tokens, standardized JSON responses
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   └── tests/platform.integration.test.ts
│   │
│   └── ai-service/                   # Python FastAPI microservice (NAGAR SAHAYAK AI)
│       ├── app/
│       │   ├── api/routes.py         # /api/v1/{classify,duplicates,summarize,chat,translate-assist,analytics-insights}
│       │   ├── classifiers/complaint_classifier.py
│       │   ├── duplicate_detection/detector.py
│       │   ├── models/               # Pydantic schemas, trained joblib artifact, eval_report.json
│       │   ├── nlp/bilingual_corpus.py
│       │   └── services/             # summarizer.py, chatbot.py
│       ├── tests/                    # pytest test_ai_service.py & evaluate.py
│       ├── main.py
│       └── requirements.txt
│
├── packages/shared/                  # Shared TypeScript Zod schemas & constants
├── scripts/
│   ├── database/                     # Local UTF-8 PostgreSQL runner & JSON backup tool
│   ├── setup-admin/bootstrap.ts      # Secure one-time Super Admin CLI generator
│   └── verification/                 # check-secrets.mjs & run-live-e2e.mjs
├── tests/e2e/nagar-setu.spec.ts      # Full-stack Playwright end-to-end test suite
├── docs/                             # 15 architecture, DB, API, setup, user guides, & TESTING_REPORT.md
├── legacy-backup/                    # Preserved original HTML source & logo backup
├── .env.example
├── .gitignore
├── package.json
└── playwright.config.ts
```

---

## 5. Software Prerequisites

Install the following tools on your development machine:

1. **Node.js (v20+ LTS recommended) & npm**: <https://nodejs.org/>
2. **Python (3.11 – 3.14) & pip**: <https://www.python.org/downloads/>
3. **Git**: <https://git-scm.com/downloads>
4. **VS Code**: <https://code.visualstudio.com/>
5. **Cloud Accounts (for cloud deployment)**:
   - Supabase (PostgreSQL + Private Storage): <https://supabase.com/>
   - Cloudflare Turnstile (CAPTCHA): <https://www.cloudflare.com/products/turnstile/>
   - Resend (Transactional Emails): <https://resend.com/>
   - Railway (Backend & AI hosting): <https://railway.app/>
   - Vercel (Frontend hosting): <https://vercel.com/>
   - GitHub (Source Control): <https://github.com/>

Verify local versions in **Windows PowerShell**:

```powershell
node -v
npm -v
python --version
git --version
```

---

## 6. Cloud Integration & Deployment Guide

For local development, NAGAR SETU runs self-contained with embedded local PostgreSQL (`npm run dev:db`), local server-side private storage, and built-in fallbacks.

**Complete step-by-step cloud integration and deployment instructions (GitHub, Supabase PostgreSQL & Storage, Resend Email, Cloudflare Turnstile, Railway Backend & Python AI, and Vercel Frontend) are intentionally maintained separately outside `README.md`:**

👉 See **[`docs/DEPLOYMENT_AND_INTEGRATION_GUIDE.md`](docs/DEPLOYMENT_AND_INTEGRATION_GUIDE.md)** for the full, plain-language setup tutorial.

---

## 7. Local Installation (Step-by-Step)

### Windows PowerShell Instructions

1. **Clone / open repository in VS Code**:

```powershell
cd C:\Users\<your-user>\Desktop\NAGAR-SETU
```

2. **Install Node.js workspace dependencies**:

```powershell
npm install
npm --workspace=packages/shared run build
```

3. **Set up Python AI environment & install dependencies**:

```powershell
python -m venv apps/ai-service/.venv
.\apps\ai-service\.venv\Scripts\Activate.ps1
pip install -r apps/ai-service/requirements.txt
python -m tests.evaluate  # optional: trains civic_classifier.joblib
```

*(Or run directly with global Python 3.11+ if FastAPI/scikit-learn are already installed globally.)*

4. **Create environment files**:

```powershell
Copy-Item .env.example .env -ErrorAction SilentlyContinue
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
Copy-Item apps/ai-service/.env.example apps/ai-service/.env
```

> Keep `VITE_API_URL=` and `VITE_SOCKET_URL=` **blank** in `apps/web/.env` during local development so Vite proxies `/api` and `/socket.io` same-origin and browser cookies work cleanly on both `localhost:5173` and `127.0.0.1:5173`.

5. **Start Local UTF-8 PostgreSQL, Migrate, Seed & Bootstrap Admin**:

Open **Terminal 1** (keep running):

```powershell
npm run dev:db
```

Wait until you see `[local-pg] Ready! Connection URL: postgresql://...`. Then in **Terminal 2**:

```powershell
npm run db:migrate
npm run db:seed
npm run setup:admin
```

6. **Start AI Service, Express API & Frontend**:

- **Terminal 2 (Python AI Service — port `8000`)**:

```powershell
npm run dev:ai
```

- **Terminal 3 (Express API — port `4000`)**:

```powershell
npm run dev:api
```

- **Terminal 4 (React Frontend — port `5173`)**:

```powershell
npm run dev:web
```

7. **Open in browser**:
   - Main Platform: <http://127.0.0.1:5173>
   - Admin Control Centre Login: <http://127.0.0.1:5173/admin/login>
   - Interactive OpenAPI Swagger Docs: <http://127.0.0.1:4000/api/docs>

---

## 8. Admin Credential Generation & Recovery

No default admin password is ever hardcoded in frontend or backend source code.

1. Run the bootstrap CLI once after seeding:

```powershell
npm run setup:admin
```

2. The script generates a cryptographically random password, hashes it with **Argon2id**, inserts the `SUPER_ADMIN` user (`superadmin@nagarsetu.local`), and writes one-time login details strictly to:
   - `apps/api/scripts/setup-admin/.bootstrap-credentials.txt` (gitignored!)
3. **Log in immediately at `/admin/login`**, copy credentials to your password manager, and delete the local `.bootstrap-credentials.txt` file.
4. **Resetting lost admin access / rotating password**:

```powershell
npm --workspace=apps/api run setup:admin -- --reset-password
```

5. **Revoking compromised sessions**: From **Admin Dashboard -> Profile / Audit** or `DELETE /api/auth/sessions/:id`, sessions are revoked immediately in PostgreSQL (`Session.revokedAt`).

---

## 9. CAPTCHA Configuration (Cloudflare Turnstile)

- **Local Development Mode (No Keys Set)**: When `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are blank in `.env`, the API serves HMAC-SHA256 signed math verification challenges (`local-dev-challenge`) expiring after 5 minutes. Failed/missing tokens return HTTP `400`/`403`.
- **Production Mode (Cloudflare Turnstile)**:
  1. Log in to Cloudflare -> **Turnstile -> Add Widget** -> enter your domains (e.g., `nagar-setu.vercel.app`, `localhost`).
  2. Copy **Site Key** into `apps/web/.env` (`VITE_TURNSTILE_SITE_KEY`) and `apps/api/.env` (`TURNSTILE_SITE_KEY`).
  3. Copy **Secret Key** into `apps/api/.env` (`TURNSTILE_SECRET_KEY`).
  4. Express `/api/auth/captcha-challenge` automatically informs the frontend to render the Turnstile widget and validates tokens server-side against `https://challenges.cloudflare.com/turnstile/v0/siteverify`.

---

## 10. Email Configuration (Resend & Bilingual Templates)

- **Development Preview Mode (No API Key Set)**: Email dispatches (`EMAIL_VERIFICATION`, `PASSWORD_RESET`, `AUTHORITY_INVITATION`, `COMPLAINT_REGISTERED`, `NEW_DEPARTMENT_COMPLAINT`, `STATUS_UPDATED`) are rendered in both Hindi and English, written permanently to `email_delivery_logs` with status `SKIPPED_UNCONFIGURED`, and surfaced safely in dev UI links (for example, local email verification link on `/register`) without losing complaints or failing requests.
- **Production Mode (Resend)**:
  1. Sign up at <https://resend.com/> -> verify your custom sending domain (SPF/DKIM DNS records).
  2. Create an API key -> set `RESEND_API_KEY` and `EMAIL_FROM="Nagar Setu <noreply@yourdomain.com>"` in `apps/api/.env`.
  3. Transient HTTP failures retry automatically via `apps/api/src/jobs/slaWorker.ts` using `retryCount` and `idempotencyKey` to avoid duplicate dispatches.

---

## 11. AI Service Setup — NAGAR SAHAYAK AI

- **Purpose**: Assists Citizens (category suggestions, Hindi↔English translation assist, step-by-step guidance), Authorities (complaint summaries, duplicate detection, official draft replies, overdue insights), and Admins (district/department trend & SLA risk alerts). **AI never auto-rejects complaints or overrides official routing.**
- **Endpoints (`apps/ai-service`)**:
  - `GET /health` — Health & model evaluation metadata
  - `POST /api/v1/classify` — Bilingual TF-IDF category, suggested department & priority
  - `POST /api/v1/duplicates` — Cosine similarity duplicate complaint detection
  - `POST /api/v1/summarize` — Concise extractive summary
  - `POST /api/v1/chat` — Role-aware (`CITIZEN`, `AUTHORITY`, `ADMIN`) assistant
  - `POST /api/v1/translate-assist` — Local Hindi ↔ English civic glossary/phrase translation
  - `POST /api/v1/analytics-insights` — Structured governance insights from live counts
- **Measured Evaluation (`apps/ai-service/app/models/eval_report.json`)**:
  - Trained & evaluated using scikit-learn Logistic Regression over word `(1,2)` + character `(3,5)` TF-IDF features on `224` curated Hindi/English/Hinglish civic examples (`168` train / `56` held-out 25% stratified test split across `16` categories): **`0.875` held-out accuracy**, **`0.8688` macro-F1**.
- **Railway Resource Sizing**: Light CPU-only Python deployment (< 256 MB RAM). No external paid LLM API key required.

---

## 12. Authority Onboarding Workflow

Public self-registration for Authority officials is strictly disabled (`403`/`INVALID_ROLE` enforced in API).

```mermaid
sequenceDiagram
    actor Admin as Super / District Admin
    participant API as Express API + DB
    actor Officer as Department Official

    Admin->>API: POST /api/invitations (District, Dept, Intended Email)
    API-->>Admin: Single-use token URL (only SHA-256 hash stored)
    Admin->>Officer: Sends invite link (/authority/accept-invite?token=...)
    Officer->>API: GET /api/invitations/validate + POST /redeem (Official details + Password)
    API-->>Officer: Account Pending Admin Approval (Cannot log in yet)
    Admin->>API: POST /api/invitations/:id/approve
    API-->>Officer: Role Activated & Email/Notification Ready
    Officer->>API: POST /api/auth/login -> Authority Workbench Access
```

---

## 13. Citizen Workflow

1. **Register** (`/register`): Select District, preferred language (`en`/`hi`), pass CAPTCHA, verify email ownership.
2. **Sign In** (`/login`): Email or mobile + password + CAPTCHA (optional Remember Me extends session cookie up to 14 days).
3. **Raise Complaint**: Choose District -> `URBAN` (Ward + Locality) or `RURAL` (Tehsil + Block + Gram Panchayat) -> Category -> Title & Description -> Optional Leaflet/GPS pin + Manual Address -> Optional Photo (`PNG`/`JPEG`/`WebP`) & PDF document -> Submit -> Receive atomic DB Complaint ID (`NS-<CODE>-2026-XXXXXX`).
4. **Track, Message & Feedback**: Track live timeline (`Submitted -> Received -> Assigned -> In Progress -> Resolved -> Feedback -> Closed`), exchange messages with assigned department officers, download resolution evidence, rate resolution (`1-5` stars), or submit a **Reopen Request**.

---

## 14. Super Admin Control Centre Workflow

Access `/admin/login` (regular Citizen/Authority users are rejected at `/api/auth/admin/login`, and Admins cannot bypass via `/login`):
- **Global Overview**: KPIs across all 10 districts + 140 departments, District complaint distribution chart, Python AI & integration readiness monitor.
- **Districts & Sub-units**: Inspect official collectorate details, add Wards/Tehsils/Blocks/Gram Panchayats dynamically, toggle district status.
- **Departments & Routing**: Configure categories, district-wise urban/rural routing rules (`RoutingRule`), and platform SLA target windows (`SlaPolicy`).
- **Invitations & Officers**: Generate/revoke single-use invitations, approve pending registrations, suspend accounts.
- **Global Complaints, CMS, AI Settings & Immutable Audit Logs**: Search across all 10 districts, reassign unrouted complaints, manage banners/FAQs, review append-only security/governance audit history.

---

## 15. API Documentation & OpenAPI Swagger

Interactive documentation is served automatically at:
- **`GET http://127.0.0.1:4000/api/docs`**

Mounted REST modules under `/api`:
`/api/health`, `/api/auth`, `/api/users`, `/api/divisions`, `/api/districts`, `/api/locations`, `/api/departments`, `/api/officers`, `/api/invitations`, `/api/complaints`, `/api/assignments`, `/api/status-history`, `/api/attachments`, `/api/notifications`, `/api/messages`, `/api/feedback`, `/api/tourism`, `/api/ai`, `/api/admin`, `/api/reports`, `/api/settings`, `/api/audit`.

For full request/response schemas and role requirements, see [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## 16. Database Documentation & ER Diagram

PostgreSQL schema (`apps/api/prisma/schema.prisma`) defines **40 relational models** with foreign keys, cascading deletes where appropriate, audit trails, and row-safe unique constraints.

```mermaid
erDiagram
    AdministrativeDivision ||--o{ District : "contains"
    District ||--o{ Department : "operates"
    District ||--o{ Tehsil : "subdivides"
    District ||--o{ Ward : "urban"
    District ||--o{ ComplaintSequence : "atomic counter"
    Department ||--o{ Officer : "staffs"
    Department ||--o{ AuthorityInvitation : "onboards"
    User ||--o{ Session : "authenticates"
    User ||--o{ Complaint : "files"
    District ||--o{ Complaint : "isolates"
    Department ||--o{ Complaint : "handles"
    DepartmentCategory ||--o{ Complaint : "classifies"
    Complaint ||--o{ ComplaintAttachment : "stores evidence"
    Complaint ||--o{ ComplaintStatusHistory : "audits transitions"
    Complaint ||--o{ ComplaintMessage : "threads"
    Complaint ||--o| Feedback : "collects rating"
    User ||--o{ AuditLog : "records actions"
```

For table definitions, indexes, complaint ID sequence SQL transaction design, and backup procedures, see [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) and [docs/BACKUP_AND_RECOVERY.md](docs/BACKUP_AND_RECOVERY.md).

---

## 17. Architecture Documentation & User Guides

Deployment instructions for Vercel, Railway, Supabase, Resend, Turnstile, and GitHub live separately inside **[`docs/DEPLOYMENT_AND_INTEGRATION_GUIDE.md`](docs/DEPLOYMENT_AND_INTEGRATION_GUIDE.md)**. Additional reference guides live under [`docs/`](docs/):
- [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) | [`docs/SYSTEM_ARCHITECTURE.md`](docs/SYSTEM_ARCHITECTURE.md) | [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) | [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- [`docs/AI_ARCHITECTURE.md`](docs/AI_ARCHITECTURE.md) | [`docs/SECURITY_GUIDE.md`](docs/SECURITY_GUIDE.md) | [`docs/PLATFORM_GUIDE.md`](docs/PLATFORM_GUIDE.md) | [`docs/PRODUCTION_CLEANUP_REPORT.md`](docs/PRODUCTION_CLEANUP_REPORT.md)
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) | [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) | [`docs/BACKUP_AND_RECOVERY.md`](docs/BACKUP_AND_RECOVERY.md) | [`docs/ENVIRONMENT_VARIABLES.md`](docs/ENVIRONMENT_VARIABLES.md)

---

## 20. Troubleshooting Guide

| Issue | Probable Cause | Solution |
| :--- | :--- | :--- |
| **`POST /login` returns 200 but bounces back to `/login`** | `VITE_API_URL` points to `localhost` while browser is on `127.0.0.1` (`SameSite=Lax` cookie dropped across hosts) | Set `VITE_API_URL=` empty in local `apps/web/.env` and restart Vite so `/api` proxy runs same-origin |
| **PostgreSQL UTF-8 / Hindi insert error (`WIN1252`)** | Windows `initdb` initialized cluster with `WIN1252` encoding | Run via `npm run dev:db` (passes `--encoding=UTF8`) or recreate local cluster with `UTF8` |
| **`403 CSRF_ORIGIN_BLOCKED`** | Browser Origin doesn't match `FRONTEND_URL` in `apps/api/.env` | Update `FRONTEND_URL` in Express `.env` to exact scheme+host+port |
| **AI Assistant says offline / fallback** | Python FastAPI server on port `8000` not started | Start `npm run dev:ai`; core platform continues functioning via TypeScript rule fallback |
| **Email not reaching external inbox** | `RESEND_API_KEY` empty or domain unverified | Check `email_delivery_logs` in Admin dashboard; add live Resend credentials in production |

---

## 21. Automated & Manual Testing

Run every verification suite locally from repository root:

```powershell
# 1. Production builds + frontend secret scan
npm run build
node scripts/verification/check-secrets.mjs

# 2. Frontend React component tests (Vitest)
npm run test:web

# 3. Python AI unit tests & corpus evaluation (Pytest)
npm run test:ai
python -m apps.ai-service.tests.evaluate  # or from apps/ai-service: python -m tests.evaluate

# 4. Backend API, DB, concurrency, security & SLA integration tests
node scripts/database/with-local-pg.mjs "npm run test:api"

# 5. Live Full-Stack Browser Playwright E2E + Restart Persistence + AI Offline Fallback
node scripts/verification/run-live-e2e.mjs
```

See [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) for full test cases, initial bugs discovered/fixed, exact retest results, and blocked external-credential items.

---

## 22. Platform Maintenance

- **Verify/Update Official Contacts**: In Admin Control Centre -> `Districts & Sub-units` / `Officers`, review `VERIFICATION_REQUIRED` records, update officer details alongside public official `.nic.in` source URLs.
- **Add New Districts**: Create a district code & division mapping in Admin Control Centre (`POST /api/districts`) without code or schema changes; `ComplaintSequence` automatically creates `NS-<CODE>-<YEAR>-000001`.
- **Database Backup Snapshot**:

```powershell
node scripts/database/with-local-pg.mjs "node scripts/database/backup.mjs"
```

---

## 21. Limitations & Future Scope

- **Implemented & Verified Locally**: All 10 UP districts seed data, relational PostgreSQL persistence, atomic district Complaint IDs, Authority verification + single-use activation + dedicated `/authority/login`, Citizen/Authority/Admin dashboards, Hindi & English UI, TF-IDF + KB NAGAR SAHAYAK AI + fallback, signed private attachments, and Playwright E2E persistence across backend restart.
- **Requires External Credentials**: Live Cloudflare Turnstile verification, live Resend inbox emails, cloud Supabase PostgreSQL + Storage buckets, Redis BullMQ workers, and live cloud deployment URLs.
- **Future Enhancements**: Government single-sign-on (when authorized), SMS/WhatsApp citizen status alerts, Hindi voice-to-text grievance dictation, GIS hotspot heatmaps across ward polygons, and statewide expansion across all 75 districts of Uttar Pradesh.

---

*Built & verified end-to-end by **Subhash Mourya**. Check **Meet the Developer** in the footer or About page for contact links.*
