# NAGAR SETU — Complete Developer & Administrator Platform Guide

This handbook explains how all four dashboards, theme/language systems, verification workflows, database transactions, AI fallback pipelines, and cloud deployments operate end-to-end inside **NAGAR SETU**.

---

## 1. Visual Theme System & Bilingual Typography

- **Theme Modes (`apps/web/src/contexts/ThemeContext.tsx` & `apps/web/src/index.css`):**
  - **Light Mode:** Soft lavender background (`#E6E0F0`), crisp white cards (`#FFFFFF`) and light lavender nested containers (`#F4F0FA`), deep purple/navy headings (`#2D1B69`), and primary interactive accent `#8957FF`.
  - **Night / Dark Mode:** Deep charcoal-navy canvas (`#0F0C1D`), deep plum-slate surfaces (`#18142E` & `#221D40`), high-contrast lavender ink (`#F2EFFA`), and `#A178FF` interactive highlights.
  - Clicking the theme toggle synchronizes **both** `document.documentElement[data-theme]` CSS custom properties **and** the Tailwind `.dark` class while persisting `ns_theme` in `localStorage`.
- **Semantic Accents:** `#0F766E` teal for secondary civic actions (Track Complaint, Know Your City helpers), `#15803D` green for `RESOLVED` status and approvals, `#B91C1C` urgent red for SLA overdue alerts, emergency links (`112`), and rejections.
- **Typography:** `Inter` paired with `Noto Sans Devanagari` via Google Fonts (`apps/web/index.html`) so Hindi complaint descriptions and forms stay crisp across mobile (`360px`) and desktop screens.

---

## 2. Authentication, Sessions & Security Model

- **Password Hashing:** `argon2` (**Argon2id**) in `apps/api/src/utils/crypto.ts`.
- **Separate Admin Entry Route:** `/admin/login` calls `POST /api/auth/admin/login`, which rejects `CITIZEN` and `AUTHORITY` credentials (`401`) so public citizen authentication never blends with administrator authentication.
- **HTTP-Only Cookie Sessions:** Every sign-in creates a random session token whose SHA-256 digest is persisted in PostgreSQL (`sessions`). Active sessions appear inside Citizen, Authority, and Admin settings so users or administrators can revoke tokens individually or upon suspension.
- **Rate Limiting & Validation:** Strict `express-rate-limit` throttling on `/api/auth/*` and `/api/authority-requests`, Zod payload schemas on every endpoint, HTML/XSS sanitization (`sanitizeText()`), and server-verified MIME + magic-byte checks for uploaded files (`complaint-photos`, `complaint-documents`, `resolution-evidence`).
- **Role-Based & Jurisdiction Isolation:**
  - `CITIZEN`: Only sees/interacts with own submitted complaints and own private attachments.
  - `AUTHORITY`: Strictly confined to their single `districtId` and `departmentId`. Cross-district or cross-department complaint access returns `403`.
  - `DISTRICT_ADMIN`: Administers districts, departments, verification requests, and complaints within their assigned `districtId`.
  - `SUPER_ADMIN`: Full multi-district governance controls, CMS editing, AI/system posture inspection, and read-only access to the immutable append-only `audit_logs` stream (`DELETE`/`PATCH` on `/api/audit` is deliberately unsupported).

---

## 3. Authority Verification & Password-Setup Lifecycle (`AuthorityAccessRequest`)

Instead of public authority self-signup or emailing plaintext passwords:

1. **Access Request (`/authority/request-access` -> `POST /api/authority-requests`):**
   Official selects District + Department, provides designation, employee code, official email, mobile, office address, optional supporting ID/transfer order document (`complaint-documents` private bucket), and solves CAPTCHA. Record saves as `PENDING`.
2. **Dedicated Admin Verification Queue (`/admin/dashboard` -> `Authority Verification` tab):**
   Completely separated from complaints and direct invitations. Administrators filter by `PENDING`, `UNDER_REVIEW`, `INFO_REQUESTED`, `APPROVED`, `REJECTED`, or `SUSPENDED`, preview uploaded proof via authenticated endpoint (`/api/authority-requests/:id/document`), and optionally override the assigned district, department, or role before deciding.
3. **Single-Use Activation Dispatch (`PATCH /api/authority-requests/:id/review` with `action: 'APPROVE'`):**
   - Creates a linked `User` (`status: PENDING_VERIFICATION`), `Officer` profile (`approvalStatus: APPROVED`), and a single-use expiring `AuthorityInvitation` storing only the SHA-256 hash of a cryptographic token.
   - Dispatches `AUTHORITY_ACTIVATION` email (`NAGAR SETU — Activate Your Approved Authority Account`) containing `/authority/activate?token=<rawToken>`. Zero plaintext passwords ever exist or travel by email.
4. **Official Activation (`/authority/activate` -> `POST /api/authority-requests/activate`):**
   - Validates unused + unexpired token (`410` returned on expired/revoked/reused tokens).
   - Confirms exact intended email match (`403 EMAIL_MISMATCH` otherwise).
   - Official creates their own strong password -> atomic `$transaction` retires the invitation (`redeemedAt`) and activates the user (`UserStatus.ACTIVE`), recording `AUTHORITY_ACCOUNT_ACTIVATED` in `audit_logs`.

---

## 4. Atomic Complaint IDs, Deterministic Routing & Confirmation Email

- **Complaint ID Sequence (`generateDistrictComplaintNumber` in `apps/api/src/services/complaint.service.ts`):**
  Uses `SELECT ... FOR UPDATE` row locking on `complaint_sequences` inside PostgreSQL `$transaction` to guarantee gap-free, collision-safe district IDs (`NS-GKP-2026-000001`, `NS-LKO-2026-000002`, etc.) even under simultaneous submissions.
- **Deterministic Routing Engine:**
  Matches `(districtId, areaType, categoryId)` against `routing_rules`:
  - E.g. Urban Road Damage -> District's `NAGAR_NIGAM`; Rural Road Damage -> District's `PWD`; Drinking Water -> `WATER_SUPPLY`; Electricity -> `ELECTRICITY`.
  - If an Admin hasn't mapped a custom category for an area yet, the complaint **never gets lost**: it creates cleanly with `isUnroutedQueue = true` and alerts District/Super Admins for manual department assignment.
- **Mandatory Citizen Confirmation Email & Cryptographic Tracking Access:**
  Every saved complaint generates a unique 32-byte hex `trackingAccessToken`, builds the exact formal subject (`NAGAR SETU — Your Complaint Has Been Successfully Registered`) with Complaint ID, District, Department, Category, Timestamp, and `[TRACK YOUR COMPLAINT]` button pointing to `/track?id=<number>&access=<token>`, and dispatches/logs both citizen and verified-department emails cleanly in `email_delivery_logs`.

---

## 5. Know Your City Data Integrity Policy

- All 10 UP districts seed verified divisions, collectorate details, 51 tehsils, 129 blocks, 140 department templates, 62 directory entries (`ADMINISTRATIVE`, `ELECTED_MP`, `ELECTED_MLA`), and 35 heritage/tourism landmarks.
- **Transfer & Election Awareness:** Every directory official/representative displays whether details are `VERIFIED` or `VERIFICATION_REQUIRED`, carries a change notice (`Officials and elected representatives may change upon administrative transfer or election`), stores `sourceUrl` + `lastVerifiedDate`, and can be edited anytime by Admins via **Officials & Tourism** (`PATCH /api/officers/:id`, `POST /api/officers`).
- **Genuine Documentary Photography:** 30 landmark photos cached locally under `apps/web/public/assets/tourism/` carry exact Wikimedia Commons photographer attributions and open licenses; landmarks still awaiting verified open-licensed photos render neutral `"Verified photo pending admin upload"` placeholders rather than AI art or stock substitutions.

---

## 6. Cloud Connectivity Checklist (Vercel <-> Railway <-> Supabase)

| Connection | Production Requirement | Code Location |
| :--- | :--- | :--- |
| Vercel `apps/web` -> Railway `apps/api` | Set `VITE_API_URL` & `VITE_SOCKET_URL` to Railway HTTPS origin; configure `FRONTEND_URL` on Railway for CORS & `SameSite=None; Secure` cookies | `apps/web/src/lib/api.ts`, `apps/api/src/config/env.ts`, `apps/api/src/app.ts` |
| Railway `apps/api` -> Railway `apps/ai-service` | Set `AI_SERVICE_URL` to internal Railway private networking URL (`http://<service>.railway.internal:8000`) or public HTTPS endpoint | `apps/api/src/services/ai.service.ts` |
| Railway `apps/api` -> Supabase DB & Storage | Use `DATABASE_URL` (pooler) & `DIRECT_URL` (port 5432); keep `SUPABASE_SERVICE_ROLE_KEY` exclusively server-side | `apps/api/prisma/schema.prisma`, `apps/api/src/services/storage.service.ts` |
