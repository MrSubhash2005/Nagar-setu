# Production Cleanup & Pre-Deployment Audit Report — NAGAR SETU

- **Generated At:** 2026-12-30T16:54:26.029Z
- **Execution Mode:** `DRY-RUN AUDIT ONLY` (**Zero records or files were deleted.**)
- **Verified Database Backup Snapshots Present:** 1 (nagar-setu-backup-2026-12-30T16-54-03-972Z.json)

---

## 1. Protected Data (MUST NEVER Be Deleted)
- Primary Super Admin account (`admin@nagarsetu.in`) and active Administrators.
- Genuine citizen accounts outside test patterns (**4** user record(s) outside dev/E2E patterns).
- Genuine citizen complaints & full status history (**2** record(s)).
- Approved official directory, MPs/MLAs, 10 UP districts, 140 departments & tourism items (**76** official directory entries).
- Immutable append-only security audit trail (**181** `audit_logs` rows).

## 2. Database Development / E2E Test Records Proposed for Cleanup (After Your Explicit Confirmation)
- **Test / E2E Users Found (27):**
  - `verif_auth_1798644282611@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:24:42.885Z)
  - `auth_gkp_1798644279200@test.local` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:24:41.512Z)
  - `cit_b_1798644279200@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T15:24:40.492Z)
  - `cit_a_1798644279200@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T15:24:39.830Z)
  - `test_superadmin_1798644279200@test.local` (`SUPER_ADMIN`, status: `ACTIVE`, created: 2026-12-30T15:24:39.476Z)
  - `verif_auth_1798644239063@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:23:59.373Z)
  - `auth_gkp_1798644233826@test.local` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:23:57.244Z)
  - `cit_b_1798644233826@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T15:23:56.110Z)
  - `cit_a_1798644233826@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T15:23:55.007Z)
  - `test_superadmin_1798644233826@test.local` (`SUPER_ADMIN`, status: `ACTIVE`, created: 2026-12-30T15:23:54.377Z)
  - `e2e_verif_1798642804556@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:00:29.970Z)
  - `e2e_citizen_1798642804556@example.com` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T15:00:14.639Z)
  - `e2e_officer_1798642804556@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T15:00:09.040Z)
  - `verif_auth_1798642774230@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:59:34.561Z)
  - `auth_gkp_1798642769593@test.local` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:59:32.589Z)
  - `cit_b_1798642769593@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T14:59:31.475Z)
  - `cit_a_1798642769593@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T14:59:30.604Z)
  - `test_superadmin_1798642769593@test.local` (`SUPER_ADMIN`, status: `ACTIVE`, created: 2026-12-30T14:59:30.074Z)
  - `e2e_verif_1798642619369@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:57:09.603Z)
  - `e2e_citizen_1798642619369@example.com` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T14:57:03.356Z)
  - `e2e_officer_1798642619369@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:57:01.071Z)
  - `verif_auth_1798642595180@up.example.gov.in` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:56:35.506Z)
  - `auth_gkp_1798642590355@test.local` (`AUTHORITY`, status: `ACTIVE`, created: 2026-12-30T14:56:33.690Z)
  - `cit_b_1798642590355@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T14:56:32.529Z)
  - `cit_a_1798642590355@test.local` (`CITIZEN`, status: `ACTIVE`, created: 2026-12-30T14:56:31.656Z)
  - ...and 2 additional test user rows.

- **Sample / E2E Complaints Found (38):**
  - `NS-LKO-2026-000004` — "Urban road crater in Gomti Nagar" (`SUBMITTED`)
  - `NS-GKP-2026-000035` — "Concurrent road pothole test #7 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000034` — "Concurrent road pothole test #4 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000033` — "Concurrent road pothole test #6 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000032` — "Concurrent road pothole test #5 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000031` — "Concurrent road pothole test #2 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000030` — "Concurrent road pothole test #1 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000029` — "Concurrent road pothole test #3 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000028` — "Concurrent road pothole test #0 &lt;script&gt;alert(1)&lt;/script&gt;" (`CLOSED`)
  - `NS-LKO-2026-000003` — "Urban road crater in Gomti Nagar" (`SUBMITTED`)
  - `NS-GKP-2026-000027` — "Concurrent road pothole test #5 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000026` — "Concurrent road pothole test #4 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000025` — "Concurrent road pothole test #7 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000024` — "Concurrent road pothole test #1 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000023` — "Concurrent road pothole test #2 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000022` — "Concurrent road pothole test #3 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000021` — "Concurrent road pothole test #6 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000020` — "Concurrent road pothole test #0 &lt;script&gt;alert(1)&lt;/script&gt;" (`CLOSED`)
  - `NS-GKP-2026-000019` — "E2E Rural Road Culvert Collapse" (`CLOSED`)
  - `NS-LKO-2026-000002` — "Urban road crater in Gomti Nagar" (`SUBMITTED`)
  - `NS-GKP-2026-000018` — "Concurrent road pothole test #7 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000017` — "Concurrent road pothole test #2 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000016` — "Concurrent road pothole test #4 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000015` — "Concurrent road pothole test #5 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - `NS-GKP-2026-000014` — "Concurrent road pothole test #3 &lt;script&gt;alert(1)&lt;/script&gt;" (`SUBMITTED`)
  - ...and 13 additional sample complaint rows.

- **Test Authority Verification Requests Found (6):**
  - `verif_auth_1798642595180@up.example.gov.in` (status: `APPROVED`)
  - `e2e_verif_1798642619369@up.example.gov.in` (status: `APPROVED`)
  - `verif_auth_1798642774230@up.example.gov.in` (status: `APPROVED`)
  - `e2e_verif_1798642804556@up.example.gov.in` (status: `APPROVED`)
  - `verif_auth_1798644239063@up.example.gov.in` (status: `APPROVED`)
  - `verif_auth_1798644282611@up.example.gov.in` (status: `APPROVED`)

## 3. Filesystem Temporary / Development Artifacts Proposed for Cleanup
- `scripts/setup-admin/.bootstrap-credentials.txt` — One-time plaintext local bootstrap file (remove before cloud deploy)
- `apps/api/scripts/setup-admin/.bootstrap-credentials.txt` — Alternate bootstrap file if present
- `legacy-backup` — Original pre-React static HTML backup directory (optional archival)
- `test-results` — Playwright temporary failure/trace output directory
- `apps/api/storage` — Local disk upload test files (when moving to Supabase Private Storage buckets)

## 4. Environment & Security Hygiene Check
- Keep `.env` files strictly local/server-side; push ONLY `.env.example` templates with blank/placeholder keys.
- Ensure `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `JWT_SECRET`, and `FILE_SIGNING_SECRET` are set exclusively inside Railway/server settings before launch.
- Clear `scripts/setup-admin/.bootstrap-credentials.txt` before deployment; confirm Super Admin (`admin@nagarsetu.in`) password can be rotated inside **Admin Dashboard → AI, Security & Settings**.

## 5. Confirmation Required
No destructive deletions have been executed. Review the lists above and explicitly confirm which test records/files should be cleaned before production cutover.
