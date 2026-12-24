# Emergency & Recovery Runbook

Quick steps if something breaks during development, demo, or deployment.

## 1. Database Connection Fails (`ECONNREFUSED` or password auth failed)
- Check `server/.env` `DATABASE_URL`. Special characters in the Postgres password (`%`, `$`, `#`, `@`, `+`, `*`, `/`) MUST be URL-encoded when placed inside a URI (`encodeURIComponent(password)`), or set `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` separately.
- Supabase Postgres requires `ssl: { rejectUnauthorized: false }` when connecting outside localhost.
- Re-apply schema & seed safely:
  ```bash
  cd server
  npm run db:push
  npm run db:seed
  ```

## 2. SSLCommerz Sandbox Callback Fails on Localhost
- `success_url`, `fail_url`, `cancel_url` point to `${SERVER_URL}/api/payments/ssl/success` (Express), NOT directly to Next.js, because SSLCommerz sends `POST` form-urlencoded data.
- Ensure `app.use(express.urlencoded({ extended: true }))` is enabled before payment routes.
- Verify `SERVER_URL=http://localhost:5000` and `CLIENT_URL=http://localhost:3000` locally, and update both to live Render/Vercel URLs in production.
- Note: `ipn_url` only reaches your server when deployed publicly (or via tunnel), while `success_url` works on localhost via browser redirect.

## 3. Private Route Reloads Break or Redirect to Login
- Client `RoleGuard` must wait until `AuthContext` finishes `GET /api/auth/me` (`loading === false`) before redirecting unauthenticated users.
- In production (Vercel + Render), keep `next.config.mjs` `rewrites()` active so `/api/*` stays first-party and `httpOnly` cookies are sent on reload.

## 4. Stuck Pending Hold on a Seat
- Pending holds automatically expire after 10 minutes (`hold_expires_at <= NOW()`), or the student can click **Cancel** on their unpaid booking in `/dashboard/student`.

## 5. Git Secret Check Before Pushing
Run before every `git push`:
```bash
git status
git diff --cached --name-only
```
Confirm no `.env` or `.env.local` file is staged.
