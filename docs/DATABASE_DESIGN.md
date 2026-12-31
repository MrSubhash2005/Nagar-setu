# Database Design — NAGAR SETU

**Engine:** PostgreSQL (Supabase PostgreSQL in production; UTF-8 local PostgreSQL via `embedded-postgres` for zero-setup development)  
**ORM:** Prisma (`apps/api/prisma/schema.prisma`) with versioned migrations in `apps/api/prisma/migrations/`

## Entity-Relationship Overview

```mermaid
erDiagram
  ADMINISTRATIVE_DIVISIONS ||--o{ DISTRICTS : contains
  DISTRICTS ||--o{ TEHSILS : has
  DISTRICTS ||--o{ BLOCKS : has
  DISTRICTS ||--o{ WARDS : has
  DISTRICTS ||--o{ GRAM_PANCHAYATS : has
  DISTRICTS ||--o{ DEPARTMENTS : operates
  DISTRICTS ||--o{ COMPLAINTS : receives
  DISTRICTS ||--|| COMPLAINT_SEQUENCES : numbers
  DEPARTMENTS ||--o{ COMPLAINTS : handles
  DEPARTMENT_CATEGORIES ||--o{ COMPLAINTS : categorizes
  USERS ||--o{ COMPLAINTS : submits
  USERS ||--o{ SESSIONS : holds
  USERS ||--o{ AUDIT_LOGS : triggers
  COMPLAINTS ||--o{ COMPLAINT_ATTACHMENTS : stores
  COMPLAINTS ||--o{ COMPLAINT_STATUS_HISTORY : tracks
  COMPLAINTS ||--o{ COMPLAINT_MESSAGES : hosts
  COMPLAINTS ||--o| FEEDBACK : receives
  COMPLAINTS ||--o{ ESCALATION_HISTORY : escalates
```

## Implemented Tables (40 Models)
- **Identity & RBAC:** `users`, `user_profiles`, `roles`, `permissions`, `user_roles`, `sessions`, `password_reset_tokens`, `email_verification_tokens`, `abuse_reports`
- **Administrative Geography:** `administrative_divisions`, `districts`, `tehsils`, `blocks`, `wards`, `gram_panchayats`
- **Departments & Authority Onboarding:** `departments`, `department_categories`, `department_jurisdictions`, `routing_rules`, `officers`, `authority_invitations`
- **Grievance Lifecycle:** `complaints`, `complaint_sequences`, `complaint_attachments`, `complaint_assignments`, `complaint_status_history`, `complaint_messages`, `sla_policies`, `escalation_history`, `feedback`
- **Notifications, AI & Governance:** `notifications`, `email_delivery_logs`, `ai_recommendations`, `ai_conversations`, `audit_logs`
- **Know Your City & CMS:** `tourism_places`, `tourism_images`, `official_information_sources`, `platform_settings`, `cms_contents`

## Concurrency-Safe Complaint ID Generation
Implemented in `apps/api/src/services/complaintId.service.ts` inside the complaint creation `prisma.$transaction`:
```sql
INSERT INTO complaint_sequences (id, district_id, year, last_value, updated_at)
VALUES ($1, $2, $3, 1, NOW())
ON CONFLICT (district_id, year)
DO UPDATE SET last_value = complaint_sequences.last_value + 1, updated_at = NOW()
RETURNING last_value;
```
PostgreSQL row-level locking on `(district_id, year)` guarantees strictly unique sequential numbers (`NS-GKP-2026-000001`, `NS-LKO-2026-000001`, etc.) even under simultaneous API bursts.
