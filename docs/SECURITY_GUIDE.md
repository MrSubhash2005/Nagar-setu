# Security & Privacy Guide — NAGAR SETU

## Implemented Security Controls
- **Password Hashing:** `argon2id` (`memoryCost: 65536`, `timeCost: 3`) with `bcryptjs` verification compatibility (`apps/api/src/utils/crypto.ts`).
- **HTTP-Only Sessions:** Cryptographically random 32-byte tokens stored strictly as SHA-256 hashes in PostgreSQL `sessions` table; transmitted in `HttpOnly`, `SameSite=Lax` cookies (`ns_session`). Users can inspect and revoke individual active sessions at any time.
- **CSRF Protection:** `csrfOriginGuard` validates `Origin` headers on state-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Rate Limiting & Account Lockout:** `express-rate-limit` on `/api/auth/*` and stricter limits on `/api/auth/admin/login`, plus temporary lockout after 5 consecutive failed logins.
- **CAPTCHA Verification:** Backend verification supporting Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`) and explicit HMAC-signed local challenge tokens in development (`apps/api/src/services/captcha.service.ts`). Production requires Turnstile keys and rejects missing config.
- **Authority Onboarding Lock:** No public authority registration exists. Authorities can register only through a single-use, expiring, revocable, email-bound invitation token (`tokenHash` stored as SHA-256) and receive dashboard access only after Admin approval.
- **District, Department & Ownership Isolation:** Every query and mutation verifies `req.user.primaryRole`, `districtId`, `departmentId`, and `citizenId`. Socket.IO rooms verify session handshake and complaint ownership before subscribing.
- **Private Storage & Signed URLs:** Uploaded attachments undergo MIME allow-listing, size enforcement, and magic-byte header inspection (`JPEG`, `PNG`, `WEBP`, `PDF`). Downloads require short-lived signed URLs (`supabase-signed-url` or HMAC-SHA256 local signed URL with `X-Content-Type-Options: nosniff`).
- **XSS, SQLi & Error Safety:** Input sanitization strips HTML angle brackets; Prisma parameterized queries prevent SQL injection; Helmet sets security headers; production error handler suppresses stack traces.
- **Immutable Audit Logs:** Security and administrative events append to `audit_logs` with no update/delete endpoints exposed.
- **Privacy Discipline:** No Aadhaar collection; public complaint tracking and transparency dashboards expose only anonymised aggregated records.
