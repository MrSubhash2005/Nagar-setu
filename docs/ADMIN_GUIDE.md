# Administrator Guide — Super Admin Control Centre

## 1. Initial Bootstrap & Sign-In
- Super Admin accounts cannot be created publicly. Run `npm run setup:admin` once on the target database to generate an Argon2id-hashed Super Admin account and receive a one-time password.
- Navigate to `/admin/login` (separate from citizen/authority login), complete CAPTCHA, and sign in.
- Immediately change your initial password under security/profile or run `npm --workspace=apps/api run setup:admin -- --reset-password`.

## 2. Authority Invitation & Approval Workflow
1. Open **Invitations & Officers** tab in `/admin/dashboard`.
2. Bind the invitation to a specific **District**, **Department**, **Role** (`AUTHORITY` or `DISTRICT_ADMIN`), and **Intended Official Email**.
3. Copy the single-use invitation link (or dispatch via Resend when configured).
4. Once the official opens `/authority/accept-invite`, confirms the intended email, and submits verification details, the registration enters `PENDING_APPROVAL`.
5. Click **Approve** (or **Reject**) after verifying official credentials. Access can be suspended or revoked at any time.

## 3. District, Routing & SLA Management
- **Districts & Sub-units:** Activate/deactivate districts, add verified Tehsils, Development Blocks, Urban Wards, or Gram Panchayats, and export district JSON snapshots.
- **Departments & Routing Rules:** Verify official department emails, create new complaint categories, and adjust urban/rural routing targets.
- **Unrouted Review Queue:** Filter `Unrouted Review Queue` inside **Global Complaints** to manually assign grievances that lacked an exact routing rule.
- **Audit Logs & CMS:** View immutable append-only audit logs and edit bilingual banners/FAQs/contact information.
