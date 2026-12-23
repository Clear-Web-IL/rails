# Sprint 12 run log

Date: 2026-12-23. Agent: Cursor Grok 4.7. Checkout branch `sprint-12-website` from `8d87bd2`.

## What was added

The full-stack template is a public business website with home, about, services and contact pages, separate customer and staff/admin layouts, SEO files, English/Hebrew localization and RTL. Module manifests declare UI routes and navigation. `composeUi` in `src/core/manifest/graph.mjs` composes those contributions from the resolved graph. Shared presentation lives in `app/_ui` and branding in `app/_content`. The contact page has a local demo form. Layouts use a viewport-height shell so the footer sits at the bottom of short pages and below taller content.

## Checks

- Template `npm ci` failed with EPERM while Cursor held a Next.js native binary; `npm install` succeeded.
- Template `npm run check` passed 131 tests.
- Template browser tests passed 15 tests against `npx next start -p 3473`, including the contact form, footer placement, keyboard, Hebrew RTL and axe checks.
- Generated outside the checkout under `C:\Users\imriw\Documents\GitHub\s12-verify`:
  - default `studio`: `npm run check` 131 tests; `npm run test:browser` 13 tests
  - `--modules customer-management`: `npm run check` passed; routes omitted booking, services and schedule
  - `--modules appointment-management`: `npm run check` passed; routes omitted profile and customers
  - `--profile backend`: `npm run check` passed; website shell absent
  - `--language he`: `npm run check` passed; default language `he`
- A second `create.mjs studio` refused the existing path and left files unchanged.
- `npm run pack:check` passed, including minimal, authentication-only, appointment, customer and backend variants.
- After the folder rename, contact form and footer work: generated `C:\Users\imriw\Documents\GitHub\s12-ui-notes` with `app/_ui` and `app/_content`; `npm run check` passed 131 tests; browser tests passed 15; a second `create.mjs s12-ui-notes` refused the existing path and left files unchanged.

## Browser journey

On the template app at `http://localhost:3000`: home, about, services, contact and sign-in rendered; the about and profile pages kept the footer at the viewport bottom; the contact page was taller than the viewport and the footer sat below the form; empty contact submit showed a required-field error; a completed submit showed the demo confirmation and cleared the fields; Hebrew switched contact labels and used RTL; Dana signed in and reached `/book`, whose footer sat below the slot list.

## Close-out checks (2026-12-23)

- Template `npm run check` passed 151 tests.
- Template `npm run db:migrate` and `npm run test:db` passed 24 tests against local PostgreSQL on port 5433.
- Template browser tests passed 24 tests against `npx next start -p 3485` at `http://localhost:3485`, including legal pages, Hebrew footer alignment, keyboard and axe checks.
- `node scripts/verify-pack.mjs --smoke` passed.

## Unverified

This checkout is not a published npm release. Do not treat Sprint 12 as a registry install of a new `@clearweb/create-rails` version. Generated variant re-checks after the alias and legal-page changes were not re-run at close-out.
