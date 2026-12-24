# GEMINI.md

Read `memory/context.md` and `memory/progress.md` at session start.
Refer to `docs/` for architecture, API contracts, and concurrency rules, and `emergency/recovery.md` for troubleshooting.

Key rules:
- Project name: `messArea`.
- Keep `.env` untracked; only `.env.example` belongs in git.
- Maintain transactional locking (`FOR UPDATE`), `hold_expires_at`, `idempotency_key`, and `uq_active_seat_booking` on all booking/payment paths.
- Keep git commit messages all lowercase and 1-3 words.
- Update `memory/progress.md` as work progresses.
