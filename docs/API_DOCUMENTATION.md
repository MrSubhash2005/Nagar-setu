# API Documentation — NAGAR SETU

Interactive OpenAPI / Swagger UI is served live by the Express backend at:
- Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI JSON: `http://localhost:4000/api/docs.json`

All responses follow a consistent JSON envelope:
- Success: `{ "success": true, "message"?: "...", "data": ..., "meta"?: { page, limit, total, totalPages } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ... } }`

## Endpoint Modules

| Module | Base Path | Key Endpoints | Auth / Role |
| :--- | :--- | :--- | :--- |
| Health | `/api/health` | `GET /` | Public |
| Auth | `/api/auth` | `GET /captcha-challenge`, `POST /register`, `POST /verify-email`, `POST /login`, `POST /admin/login`, `POST /forgot-password`, `POST /reset-password`, `POST /logout`, `GET /me`, `GET /sessions`, `DELETE /sessions/:id` | Mixed / Cookie `ns_session` |
| Users | `/api/users` | `PATCH /profile`, `POST /change-password`, `POST /account-request` | Authenticated |
| Divisions & Districts | `/api/divisions`, `/api/districts`, `/api/locations` | `GET /`, `GET /:slugOrId`, `POST /`, `PATCH /:id`, `POST /:id/subunits`, `GET /:id/export`, `GET /locations/:districtId` | Public read / Admin write |
| Departments & SLA | `/api/departments` | `GET /`, `GET /categories`, `POST /`, `PATCH /:id`, `POST /categories`, `GET /routing-rules`, `PUT /routing-rules`, `GET /sla-policies`, `POST /sla-policies` | Public catalog / Admin config |
| Officers | `/api/officers` | `GET /`, `POST /`, `PATCH /:id` | Public verified list / Admin manage |
| Invitations | `/api/invitations` | `GET /`, `POST /`, `POST /:id/revoke`, `GET /validate/:token`, `POST /redeem`, `POST /:id/approve` | Admin / Public token redeem |
| Complaints | `/api/complaints`, `/api/assignments`, `/api/status-history` | `GET /track/:complaintNumber`, `GET /`, `GET /:id`, `POST /`, `PATCH /:id/status`, `POST /:id/assign`, `POST /:id/transfer`, `POST /:id/escalate`, `POST /:id/archive` | Anonymized track / Scoped RBAC |
| Attachments | `/api/attachments` | `POST /upload`, `GET /:id/signed-url`, `GET /:id/download` | Role + Ownership + HMAC signed URL |
| Notifications | `/api/notifications` | `GET /`, `PATCH /:id/read`, `POST /read-all` | Authenticated |
| Messages | `/api/messages` | `GET /:complaintId`, `POST /:complaintId` | Complaint participants + Admin |
| Feedback | `/api/feedback` | `GET /tourism/:placeId`, `GET /mine`, `POST /complaint/:complaintId`, `POST /tourism/:placeId` | Public verified reviews / Authenticated write |
| Tourism | `/api/tourism` | `GET /`, `POST /` | Public read / Admin write |
| AI Assistant | `/api/ai` | `GET /health`, `POST /classify`, `POST /duplicates`, `POST /summarize`, `POST /translate-assist`, `POST /chat` | Public health / Authenticated AI |
| Admin, Reports & Audit | `/api/admin`, `/api/reports`, `/api/settings`, `/api/audit` | `GET /admin/overview`, `GET /admin/citizens`, `PATCH /admin/users/:id/status`, `GET /admin/email-logs`, `GET /reports/public`, `GET /reports/export`, `GET /settings/public`, `PUT /settings/:key`, `PUT /settings/cms/:key`, `GET /audit` | Public aggregated stats / Admin RBAC |
