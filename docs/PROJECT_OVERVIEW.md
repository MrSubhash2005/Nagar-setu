# Project Overview — NAGAR SETU

**Full Name:** NAGAR SETU — Multi-District Smart Civic Governance and Public Complaint Management Platform  
**Nature:** Independent academic final-year B.Tech civic-technology engineering project (not an officially authorised Government of Uttar Pradesh portal unless formal government authorisation is obtained).

## 1. Problem Statement
Public civic grievances (damaged roads, streetlights, water supply disruption, blocked drains, waste collection, electricity faults, public facility maintenance, and local administrative delays) are often fragmented across urban municipal bodies and rural development blocks. Citizens struggle to identify the correct department, track real progress, or verify resolution, while department staff face unorganized complaint queues and unclear SLA prioritization.

## 2. Proposed Solution
NAGAR SETU provides one centralized, multi-district, database-backed civic governance platform covering **10 districts of Uttar Pradesh**:
1. Gorakhpur (`GKP`)
2. Lucknow (`LKO`)
3. Varanasi (`VNS`)
4. Prayagraj (`PRY`)
5. Meerut (`MRT`)
6. Kanpur Nagar (`KNP`)
7. Ayodhya (`AYO`)
8. Agra (`AGR`)
9. Moradabad (`MBD`)
10. Bareilly (`BLY`)

## 3. Core Capabilities
- **Four Role-Separated Portals:** Public Portal, Citizen Dashboard, Authority Dashboard (restricted to single-use Admin invitations + Admin approval), and dedicated Super Admin Control Centre (`/admin/login` & `/admin/dashboard`).
- **District & Urban/Rural Jurisdiction Routing:** Routes grievances automatically using database-backed `routing_rules` and `department_jurisdictions`, placing unmapped cases into an authorised supervisor review queue instead of discarding them.
- **Permanent Database-Generated Complaint IDs:** Concurrency-safe atomic PostgreSQL `complaint_sequences` generator (`NS-<DISTRICT_CODE>-<YEAR>-<6-DIGIT-SEQ>`, e.g., `NS-GKP-2026-000001`).
- **Complete Bilingual (Hindi & English) UX:** `i18next` translations across authentication, dashboards, guided forms, notifications, and email templates, paired with `Noto Sans Devanagari`.
- **NAGAR SAHAYAK AI:** Independent Python FastAPI service offering bilingual classification, duplicate candidate detection, extractive summarization, priority suggestions, role-aware assistant chat, and analytics insights—with an automatic TypeScript rule-based fallback if the AI service is offline.
- **Know Your City & Public Transparency:** Verified `.nic.in`/`.gov.in` district profiles, official directories (with explicit `VERIFIED` vs `VERIFICATION_REQUIRED` flags), tourism highlights, and anonymised aggregated analytics.
