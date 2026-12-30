# Working on this application

This directory is a standalone booking application. Read [ARCHITECTURE.md](ARCHITECTURE.md) before editing. Paths below are relative to this project.

## Setup and checks

Use Node.js 24 and npm. Dependencies are installed during generation. From this directory run `npm run check` to type-check, test, lint and build. Run `npm run dev` for development or `npm start` for the built application. If `node_modules` is missing, run `npm ci` first. Print a future working example with `node scripts/example-slot.mjs`. Frozen-clock tests may keep fixed January 2027 fixtures.

Before handing off changes, run `npm run check`. That script clears `DATABASE_URL` so unit and integration tests stay in memory. For UI changes also run `npm run test:browser`. Browser tests use port `3054`, build into `.next-playwright`, and use the `rails_browser` database when PostgreSQL is configured, so they do not reuse `npm run dev` or the development schedule. Set `PLAYWRIGHT_REUSE=1` only to attach to an already prepared browser-test server. When persistence, schema or migrations change, run `npm run db:migrate` and `npm run test:db`. `npm run test:db` reads `DATABASE_URL` from the environment or `.env`. After a failed browser run, check the port, database, and leftover server before retrying. If the second run fails the same way, stop and report. When the page already shows the intended behavior, say so and list any remaining checks. Follow the booking request in [README.md](README.md) when you need to exercise the API. Keep the default app runnable without Docker. This application does not run generator pack checks. After the matching checks pass, stop. Keep presentation free of business rules. Compose routes and navigation from module manifests. See [UI.md](UI.md).

## Booking flow

`POST /api/appointments`, `GET /api/availability`, `POST /api/appointments/:id/cancel` and `PATCH /api/appointments/:id` are traced in [ARCHITECTURE.md](ARCHITECTURE.md). The interval, overlap, weekly hours, available slots, change cutoff and access rules live in the owning module entities. The booking use case in `src/modules/appointment-management/application/use-cases/book-appointment.use-case.ts` must call the domain interval with the service duration instead of repeating that duration. The availability use case must call the domain slot finder instead of rebuilding the grid. Cancellation and rescheduling must call the domain cutoff with the injected clock. Protected use cases must receive the server-resolved principal and apply the domain access rules before reading or writing private records. Customer profile reads and writes live in `src/modules/customer-management` and must not import Appointment Management.

## Adding a feature

Follow the checklist in [ARCHITECTURE.md](ARCHITECTURE.md#adding-a-feature). Keep business rules in module entities, ports in module application and concrete bindings in `src/composition`. Cover domain decisions without a server, cover use-case coordination with a test repository, and cover HTTP mapping through the route.

## Mandatory frontend architecture

For a full-stack application, read [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) before any frontend change. Follow its directory layout, thin route/view/section composition, module-owned features and public interfaces, allowed dependency matrix, localization and design-system rules. Use only shared technical UI or declared public contracts across boundaries; keep server internals and business rules out of presentation. Preserve the existing manifest-driven composition and verify lint, architecture and UI checks before handoff. Backend-only apps have no frontend implementation; this section does not require adding it. Use the paths in this specification; do not copy alternate conventions.

## Dependency rules

Respect the import table in [ARCHITECTURE.md](ARCHITECTURE.md). Domain and application modules import only local domain and application files, declared dependency public contracts and core primitives. Controllers must not import Next.js, React or other framework packages. Domain and application code must not use HTTP `Request` or `Response`. Preserve the ESLint checks. Add a failing regression test before changing a rule.

Resolve identities in an adapter. Load staff assignments from Worker Management in composition. Enforce authorization in application and domain rules. Keep UI and auth framework dependencies out of core code. Browser pages call the HTTP APIs and must not import `src/composition/container.ts`. Reuse `src/core/errors.ts` and `app/api/errors.ts`; do not add a second error system or a class per failure. Localize API failures by `code` and keep raw exceptions out of the browser. Do not retry a write whose outcome is unknown. Preserve the in-memory local quick start. Add negative permission tests as well as browser tests for UI changes. A public deployment needs `DATABASE_URL`, migrations and authentication. Production requires `DATABASE_URL`. Do not expose the in-memory process. Local development accounts are not production secrets. Follow [PRODUCTION.md](PRODUCTION.md) for deploy, health, backup and restore. This generated project is an independent source snapshot of the module-extracted template. Do not rewrite the original SQL migration files. Do not add or remove modules in this snapshot. Runtime capability settings do not install modules or drop tables.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
