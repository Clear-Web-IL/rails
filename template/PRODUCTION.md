# Production operations

This runbook covers a single-business deployment. Use synthetic data until a verified published release has passed staging. Do not put secrets in git, logs or issue comments.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Required when `NODE_ENV=production` and demo credentials are disabled. |
| `DEMO_AUTH` | Set to `1` only for local or CI production-mode demos. Production must leave this unset. |
| `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` | Optional first administrator created during migrate when no matching email exists. |
| `NEXT_PUBLIC_SITE_URL` | Public origin used by sitemap metadata. |
| `CONTACT_DELIVERY` | `memory` or `log` enables the contact form. Leave unset to hide the form and return 404 from `POST /api/contact`. |
| `OTP_DELIVERY` | `memory` or `log` enables SMS/email OTP for guest booking, verified registration and identifier changes. `memory` returns the code in the API response for local use. Production should use `log` or a real provider. Leave unset to return 404 from OTP routes. |

Copy `env.example` and keep host secrets in the platform secret store. Rotate `BOOTSTRAP_ADMIN_PASSWORD` after the first sign-in. Demo tokens such as `local-dana` work only when demo authentication is enabled: outside production, or when `DEMO_AUTH=1`.

## Deploy, redeploy and rollback

1. Provision PostgreSQL and set `DATABASE_URL`. On Vercel, set the framework preset to Next.js if the project is created as Other.
2. Run `npm run db:migrate` twice. The second run must succeed and leave existing rows in place.
3. Build and start the app. Confirm `GET /api/health` returns 200 and `GET /api/ready` returns 200.
4. Smoke the public home page, customer sign-in or registration, and the staff or administrator area.
5. Redeploy the same artifact with the same `DATABASE_URL`. Confirm a previously created booking or account remains.
6. To roll back, start the previous artifact against the same database. Do not reverse migrations. If a migration must be abandoned, restore the last backup into a new database and point `DATABASE_URL` at it.

## Backups and restore drill

```bash
node scripts/backup.mjs backups/rails.sql
node scripts/restore-drill.mjs backups/rails.sql
```

The restore drill creates a separate database, restores the dump, compares identity and appointment counts, then drops the drill database. Record the start time, end time and row counts.

## Logs and incidents

Application logs are JSON lines with `level`, `event` and `time`. Passwords, tokens and authorization headers are redacted. If sign-in fails closed, check `GET /api/ready`, recent `sign_in_rejected` events and database connectivity. If a secret leaked, rotate it, invalidate sessions by truncating `sessions`, and redeploy.

## Health

- `GET /api/health` is liveness and does not query the database.
- `GET /api/ready` validates production configuration and pings PostgreSQL when `DATABASE_URL` is set.

## Public content before launch

Replace synthetic contact details, placeholder legal copy and example logos in `src/frontend/config/site.ts` with business-approved English and Hebrew text before a live launch. Confirm `/privacy-policy`, `/accessibility-statement` and `/terms-of-use` match the reviewed documents. Keep private routes `noindex`. Do not treat the generated placeholder pages as legal advice or approved policy. Sprint 15 pilots require this review.
