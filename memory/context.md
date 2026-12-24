# Shared Context Window (Claude / Gemini / Codex / Cursor)

- **Project Name:** `messArea`
- **Topic:** Multi-tenant hostel and mess seat booking platform
- **Repository:** `https://github.com/TanjilHasan-Himel/mess-area`
- **Folders:**
  - `server/` — Express + `pg` backend (port `5000`)
  - `client/` — Next.js App Router frontend (port `3000`)
  - `supabase/` — Linked Supabase CLI config (`project_ref: bmsxypjykipxgxpqauhb`)
  - `docs/` — Architecture, API contract, concurrency & idempotency, teaching notes
  - `memory/` — `context.md`, `progress.md`, `decisions.md`
  - `emergency/` — Recovery runbooks
- **Payment Gateway:** SSLCommerz Sandbox (`BDT`, v4 API + Validation API). Stripe is not used.
- **Database:** Supabase PostgreSQL (`db.bmsxypjykipxgxpqauhb.supabase.co`). Credentials live only in untracked `.env` files.

## Rules for All AI & Contributors
1. **Never commit secrets:** Keep `.env`, `.env.local`, database URLs, and SSLCommerz passwords out of git.
2. **No AI slop:** Keep code clean, readable, and natural. Avoid verbose boilerplate or unnecessary abstractions.
3. **Commit style:** All lowercase, 1-3 words, natural human commits (e.g., `init setup`, `db schema`, `auth routes`, `seat listing`).
4. **Concurrency & Idempotency:** Never bypass `withTransaction`, `FOR UPDATE` row locking, `hold_expires_at`, or `uq_active_seat_booking`.
5. **Sync progress:** Update `memory/progress.md` whenever completing or modifying a module so all tools stay aligned.
