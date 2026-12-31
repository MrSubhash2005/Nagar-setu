# AI Architecture — NAGAR SAHAYAK AI

**Service:** Independent Python FastAPI microservice (`apps/ai-service/`)  
**Role:** Bilingual (Hindi + English) decision-support assistant — never makes binding administrative decisions or rejects complaints independently.

## Implemented Capabilities
1. **Complaint Classification (`POST /api/v1/classify`)**: Hybrid TF-IDF (word 1–2 grams + `char_wb` 3–5 grams for Devanagari & Hinglish robustness) + `LogisticRegression` model (`civic_classifier.joblib`) boosted by transparent civic keyword rules. Outputs `predicted_category`, `recommended_department_code`, `recommended_priority`, `confidence`, `detected_language`, and `missing_information_hints`.
2. **Duplicate Detection (`POST /api/v1/duplicates`)**: Compares new complaint text and locality against open complaints in the same district via TF-IDF cosine similarity + locality weighting.
3. **Summarisation & Priority Signals (`POST /api/v1/summarize`)**: Extractive summary and urgency keyword extraction (`URGENT` / `HIGH` / `MEDIUM` / `LOW`).
4. **Hindi ↔ English Translation Assist (`POST /api/v1/translate-assist`)**: Offline civic glossary and phrase translation assistant without leaking private citizen text to third-party paid LLMs.
5. **Role-Aware Assistant Chat (`POST /api/v1/chat`)**:
   - **Citizen AI**: Guides submission, converts descriptions into structured category/department suggestions, explains status tracking.
   - **Authority AI**: Summarizes department queue backlog/overdue counts, suggests triage priority, provides official response templates.
   - **Admin AI**: Summarizes district-level KPIs, overdue risks, unrouted queue alerts, and actionable recommendations.
6. **Analytics & Insights (`POST /api/v1/analytics-insights`)**: Evaluates overdue/unrouted/escalation ratios over real aggregated counts.

## Graceful Offline Fallback
If the Python AI service (`AI_SERVICE_URL`) is unreachable or times out (`3000ms`), `apps/api/src/services/ai.service.ts` automatically executes a deterministic TypeScript bilingual rule-based fallback (`ts-local-fallback-v1`) so complaint filing, tracking, and dashboards continue uninterrupted.

## Evaluation Discipline
Model training and evaluation are executed strictly via `apps/ai-service/tests/evaluate.py` using a stratified 75%/25% train/test split (`eval_report.json`), exposed transparently at `GET /api/v1/metrics` and in the Admin Dashboard.
