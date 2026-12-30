# Application architecture

This project is a self-contained Next.js booking application. Paths below are relative to this directory.

## Modules

The application is a modular monolith. `authentication` owns identity and credentials. `customer-management` owns customer profiles. `worker-management` owns workers, weekly hours and staff assignments. `service-management` owns services, durations and prices. `appointment-management` owns booking, availability, lifecycle and schedule access. Each module declares direct dependencies in `module.json` and publishes consumer contracts from `public.ts`. `src/core/manifest/graph.mjs` validates the graph. `src/core/manifest/registry.mjs` discovers manifests. `rails.config.json` records the requested and resolved selection, generator version and migration history. Customer profiles are keyed by identity id and stay distinct from login credentials and appointment ownership.

Authentication resolves `{ id, role, guest }`. Composition loads assignments and builds `{ id, role, workerIds, guest }`. Guests verify an email or phone with OTP and manage only their own upcoming appointments. Registered users sign in at `/sign-in` with a password. OTP on `/book` can also sign a registered identifier into that account. Successful OTP for a registered identifier signs that user into the existing account.

## A booking from request to storage

1. `app/api/appointments/route.ts` reads the Bearer token and JSON, resolves the caller, then maps results to HTTP 201, 400, 401, 403 or 409.
2. `src/modules/authentication/interface-adapters/identify-caller.controller.ts` asks the identify use case for an identity. Composition adds worker assignments. `src/modules/appointment-management/interface-adapters/book-appointment.controller.ts` validates the timestamp, service and worker with Zod, converts the start to epoch milliseconds and presents the saved appointment as UTC strings.
3. `src/modules/appointment-management/application/use-cases/book-appointment.use-case.ts` checks that the principal may book that worker, loads the service duration and worker hours through `BookingCatalog`, asks the domain for the interval, rejects a time outside those hours, rejects a start that has already passed, and calls the application's repository interface. Customer bookings store the authenticated customer as `ownerId`. Staff bookings stay ownerless. A rejected reservation becomes a slot conflict.
4. `src/modules/appointment-management/entities/appointment.ts` builds the half-open interval from the service duration and decides whether two intervals overlap. `src/modules/worker-management/entities/hours.ts` validates weekly hours. `src/modules/appointment-management/entities/calendar.ts` converts the business time zone, checks weekly hours and lists available slots. `src/modules/appointment-management/entities/lifecycle.ts` decides whether a booked appointment can still change. `src/modules/appointment-management/entities/access.ts` decides booking, ownership and schedule rights. `src/modules/authentication/entities/principal.ts` decides administration rights. `src/core/errors.ts` owns the stable error codes. `app/api/errors.ts` maps them once. See [ERRORS.md](ERRORS.md).
5. `src/modules/appointment-management/infrastructure/memory-appointments.repository.ts` checks the domain overlap predicate for one worker and inserts synchronously in one process. `src/modules/appointment-management/infrastructure/postgres-appointments.repository.ts` inserts inside a transaction and treats an exclusion-constraint conflict as a taken slot. Intervals include their start and exclude their end, so 10:00 and 10:30 can coexist. Two workers may hold the same start.
6. `src/composition/container.ts` uses the memory adapters unless `DATABASE_URL` is set. Composition binds the repositories, clock and function factories. Tests can supply replacement repositories or a frozen clock.

## Authentication

Protected routes read `Authorization: Bearer <token>`. The identify use case looks up a session token through `IdentityRepository`. Passwords use scrypt. Session and recovery tokens are stored as SHA-256 hashes. Worker Management stores staff-to-worker assignments. The principal is `{ id, role, workerIds, guest }`. Controllers and use cases receive that server-resolved principal. They never trust a client-supplied role, owner or assignment.

Anonymous callers may read `GET /api/services`, `GET /api/workers` and `GET /api/availability`, and may open `/book` to view the public catalog and slots, then verify an identifier in a modal, sign in with a password, or create an account. Those responses contain catalog fields and slots, not appointment rows. `GET /api/services` also returns the business `timeZone`. `GET /api/session` returns the server-resolved principal for a valid token.

## Availability

1. `app/api/availability/route.ts` reads `serviceId`, `workerId` and local `date`. An optional `excludeAppointmentId` is honored only when the Bearer caller is allowed to change that appointment.
2. `src/modules/appointment-management/interface-adapters/list-availability.controller.ts` validates the query.
3. `src/modules/appointment-management/application/use-cases/list-availability.use-case.ts` loads the catalog, that worker's bookings and asks the domain for slots. An authorized exclusion omits the appointment being moved from the conflict check.
4. The domain returns only intervals that fit the service duration, weekly hours and existing bookings, and that start at or after the current time.

## Appointment queries and staff schedules

1. `GET /api/appointments` lists appointments visible to the caller: a customer's own rows, a worker's assigned schedules, or every row for an administrator.
2. `GET /api/appointments/:id` returns one appointment after the same access check. A customer sees 404 for another customer's row and for ownerless rows. An unassigned worker sees 403.
3. `GET /api/schedules/:workerId/appointments?from=&to=` lists that worker's appointments whose start falls on the inclusive local date range, ordered by start. Only assigned workers and administrators may call it.

## Cancellation and rescheduling

1. `app/api/appointments/[id]/cancel/route.ts` cancels by identifier. `app/api/appointments/[id]/route.ts` moves a booked appointment to a new start.
2. The controllers validate the identifier and, for a move, the timestamp.
3. The use cases load the appointment, apply the access rule, apply the domain cutoff with the injected clock, and persist the change. A move keeps the stored duration and uses the same working-hours and future-start rules as booking. The configured change cutoff applies to every role and defaults to 0 minutes. After the cutoff the browser hides cancel, reschedule and move actions and explains why. The browser asks for confirmation before every cancellation.
4. Cancellation marks the row cancelled. Rescheduling updates the interval atomically. A rejected, unauthorized or conflicting change leaves the original appointment in place. Cancelled appointments no longer occupy availability.

## Customer profiles

1. `GET /api/customers/me` and `PATCH /api/customers/me` read and update the signed-in customer's profile. `GET /api/customers` lists profiles for an administrator. `GET /api/customers/:id` and `PATCH /api/customers/:id` read or update one profile after the access check. `DELETE /api/customers/:id` removes a customer who has no appointments and then deletes that customer's identity.
2. Customer Management owns `CustomerProfile` `{ id, displayName, phone }`. The identifier matches the authenticated identity id. It does not store tokens, roles or appointment ownership.
3. A customer may read or update only their own profile. Another customer receives 404. A worker receives 403. An administrator may list, update and remove any unused profile. An invalid name or phone returns 400 and leaves the stored profile unchanged. Removing a customer who still has appointments returns 409 and leaves the profile and identity unchanged.

## Administration

1. `POST /api/services` creates a service. `PATCH /api/services/:id` updates a service name, Hebrew name, duration, price, image, description or a combination of those fields. `DELETE /api/services/:id` removes a service that has no appointments. `POST /api/workers` creates a worker with no hours. `PATCH /api/workers/:id` updates a worker name, Hebrew name, phone, profile image, bio or a combination of those fields. `PUT /api/workers/:id/hours` replaces that worker's weekly hours. `DELETE /api/workers/:id` removes a worker that has no appointments. `GET /api/settings` returns capability settings. `PATCH /api/settings` updates booking, cancellation, rescheduling, cutoff and worker mode.
2. Only an administrator may change catalog, hours or capability settings. Invalid names, durations, hours or settings return 400 and leave stored state unchanged. Removing a service or worker that still has appointments returns 409 and leaves the catalog unchanged.
3. Existing appointment intervals stay as stored. Hour edits change which future slots availability returns. They do not cancel bookings that now sit outside the new hours. Disabling a capability hides the corresponding UI actions and rejects those writes.

## Persistence

Modules own their logical tables and adapters. Composition owns the shared connection and the business row. Apply the original `drizzle/0000_appointments.sql` through `drizzle/0003_access.sql` history and the appended `drizzle/0004_settings.sql`, `drizzle/0005_customers.sql`, `drizzle/0006_service_names.sql`, `drizzle/0007_worker_names.sql`, `drizzle/0008_cutoff_default.sql`, `drizzle/0009_accounts.sql`, `drizzle/0010_guest.sql`, `drizzle/0011_session_only.sql`, `drizzle/0012_worker_profile.sql` and `drizzle/0013_service_details.sql` with `npm run db:migrate`. Do not rewrite the original files. Selective generated apps may use a separate fresh history; do not apply that history to a legacy database.

## Allowed dependencies

| Source | May import |
| --- | --- |
| app | app, composition, core |
| composition | composition, core, module public contracts, module DI and adapters |
| core | core |
| module controllers | same-module use cases and entities, declared public contracts, validation libraries |
| module use cases | same-module ports and entities, declared public contracts, core |
| module ports | same-module ports and entities, declared public contracts, core |
| module entities | same-module entities, declared public contracts, core |
| module infrastructure | same-module infrastructure, ports and entities, core |

ESLint Boundaries and the module-import rule check local imports during `npm run build`. Domain and application modules import `@/src/...` and stay independent of frameworks. Controllers must not import Next.js or React. Domain and application code must not mention HTTP `Request` or `Response`, including through `globalThis`. Literal dynamic imports of those frameworks are rejected. The tests include valid and forbidden cases.

Unsupported cases that still need review: a dynamic import whose module name is computed at runtime, access through `eval`, and HTTP types copied into local aliases before use.

## Replace storage

Implement `AppointmentsRepository`, `ServiceRepository`, `WorkerRepository`, `AssignmentRepository` and `IdentityRepository` from the owning modules. Keep `reserve` as a single check-and-save operation that returns `null` on conflict and leaves the schedule unchanged. Keep `cancel` and `reschedule` atomic: a failed write leaves the stored appointment unchanged. Register the adapters in `src/composition/container.ts`. Do not change the route, controller or use case to talk to a database. Keep Drizzle and other ORM imports in module infrastructure or composition. The PostgreSQL write boundary is one transaction: take a per-worker advisory lock, then insert. The exclusion constraint rejects overlapping intervals for the same worker. A deadlock is retried. Unexpected database errors must surface unchanged. The in-memory adapters coordinate only within one process.

To persist bookings, copy `env.example` to `.env`, start PostgreSQL with `docker compose up -d --wait`, run `npm run db:migrate`, then start the app with `DATABASE_URL` set. Compose publishes PostgreSQL on port 5433. Stop Compose with `docker compose down`. The named volume keeps rows across a normal Compose restart. Leave `DATABASE_URL` unset to keep the in-memory quick start.

The seeded catalog uses `Asia/Jerusalem`, services `cut` (30 minutes) and `style` (45 minutes), and workers `noa` (Tuesday–Saturday 09:00–17:00) and `omar` (Tuesday–Saturday 11:00–19:00). Stored appointment intervals stay unchanged if a service duration later changes. Existing ownerless rows stay staff-managed until deliberately assigned.

## Rules that require human review

Automation catches forbidden imports, private cross-module imports, framework packages in controllers, literal dynamic imports of those packages, HTTP `Request` and `Response` in domain and application code, and a use case that ignores a substituted interval rule. Reviewers still need to check that a new business decision lives in the domain, that a use case does not copy that decision, that tests would fail if the rule moved, and that HTTP status mapping stays in the route.

## Adding a feature

Use the booking flow as the template.

1. Name the operation after the business action, matching the existing `book-appointment` files.
2. Put the new rule in the owning module's `entities`. Reuse `Interval`, `overlaps` and the existing errors when they already express the decision. Add a new domain function or error only when the current ones cannot.
3. Keep persistence behind the smallest repository interface the use case needs. Extend a repository only when the current contract cannot express the write.
4. Write a use case that calls the domain and the repository. Do not recompute intervals, overlap, hours or other domain results in the use case, controller or route.
5. Validate and present in a controller. Map outcomes to HTTP in the route. Register the repository, use case and controller in composition.
6. If the decision depends on the current time, pass a clock into the use case from composition and into the domain as an explicit `now` value. Do not call `Date.now()` inside domain rules.
7. Add a domain unit test, a use-case test with a test repository and no HTTP server, and a route integration test. The use-case test must fail if the domain result is replaced with a copied calculation.

Reuse the existing container, error classes and route mapping when they already fit. Inject a replacement repository in tests the same way `compose` already accepts one.

Pass the server-resolved principal into every protected use case. Enforce access before any mutation. Keep token hashing and identity lookup in Authentication infrastructure. Keep assignments in Worker Management.

## Web application

Browser routes live in `app/` and stay thin. They delegate to `src/frontend` and call the HTTP APIs. They do not import `src/composition/container.ts`, because that container loads Node and PostgreSQL adapters. API routes import composition as `@/src/...` and local helpers as `@/api/...`. Shared presentation lives in `src/frontend/components` and is imported as `@/frontend/components/...`. Branding and validated site configuration live in `src/frontend/config`. Public pages live in `src/frontend/website`. Each installed module owns `src/frontend/features/<id>` and exports a `public.ts` interface. Frontend composition in `src/frontend/composition` binds those public interfaces from resolved manifests. Public pages are `/`, `/about`, `/services`, `/contact`, `/privacy-policy`, `/accessibility-statement` and `/terms-of-use`. Sign-in is `/sign-in` and stores the token in `sessionStorage`. Customers use `/book`, `/appointments` and `/profile`. Workers and administrators use `/schedule`. Administrators also use `/customers` and `/admin`. Navigation is composed from resolved module manifests. Times are formatted in the business time zone. UI checks hide controls; every read and mutation still goes through the authorized routes. Follow [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) and [UI.md](UI.md).

A public deployment needs persistent storage, host secrets and verified authentication. The in-memory process stays local.
