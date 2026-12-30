# Application architecture

**Current implementation (Sprint 14.7 checkout).** The template is a modular monolith with a website shell. Paths below are relative to the generated project or `template/`. Generated applications also receive their own `ARCHITECTURE.md` and `AGENTS.md`. The published `0.1.0-alpha.14` generator includes Customer Management, the website foundation, production identity, branded site profiles, the frontend architecture, guest booking and verified identifiers. This checkout adds the shared error contract; it is not a new published release.

The generator resolves a module graph, then materializes only the resolved modules. The default command still produces the full-stack application. The generator has no runtime role.

## Modules

| Module | Owns | Direct dependencies |
| --- | --- | --- |
| authentication | Identity, credential verification, role and principal contract | Core only |
| customer-management | Customer profiles, authorized profile reads and writes | authentication |
| worker-management | Workers, weekly hours and staff-to-worker assignments | authentication |
| service-management | Services, durations, prices and authorized catalog edits | authentication |
| appointment-management | Booking, availability, lifecycle, ownership and schedule queries | authentication, worker-management, service-management |

Each module declares those dependencies in `src/modules/<id>/module.json` and exposes consumer contracts from `public.ts`. Manifests may also declare UI routes and navigation. `src/core/manifest/graph.mjs` is the single reusable validator for manifests, cycles, missing references, declared conflicts and UI collisions. `composeUi` builds the website contribution set from the resolved manifests. `src/core/manifest/registry.mjs` discovers manifests and reuses that validator. ESLint derives the module list from the same manifests. `rails.config.json` records requested and resolved modules, profile, generator version, source commit, `published: false` and the migration history.

Authentication resolves `{ id, role, guest }`. Composition loads staff assignments from Worker Management and builds the server-side principal `{ id, role, workerIds, guest }`. Appointment Management uses a consumer-owned `BookingCatalog` port for service duration, worker hours and the business time zone. Customer Management stores profiles keyed by identity id and does not duplicate credentials or appointment ownership.

## A booking from request to storage

1. `app/api/appointments/route.ts` reads the Bearer token and JSON, resolves the controller and maps results to HTTP 201, 400, 401, 403 or 409.
2. The identity controller resolves the caller. The booking controller validates the timestamp, service and worker with Zod, converts the start to epoch milliseconds and presents the saved appointment as UTC strings.
3. The use case checks that the server-resolved principal may book that worker, loads the service and worker through `BookingCatalog`, asks the domain for an interval of that service duration, rejects a time outside the worker's weekly hours, rejects a start that is already past according to the injected clock, and calls the application's repository interface. A customer booking stores that customer's identifier as owner. A rejected reservation becomes a slot conflict.
4. The memory adapter checks the domain overlap predicate for that worker and inserts synchronously in one process. The PostgreSQL adapter serializes writes per worker in a transaction and relies on an exclusion constraint for the same half-open rule. Intervals include their start and exclude their end, so 10:00 and 10:30 can coexist. Two workers may hold the same start.
5. `src/composition/container.ts` selects the memory adapters unless `DATABASE_URL` is set. Composition binds the repositories, clock and function factories. Tests can supply replacement repositories or a frozen clock.

## Authentication and authorization

Protected routes require `Authorization: Bearer <token>`. Passwords are hashed with scrypt. Session tokens are random, stored hashed and expire after 12 hours according to the injected clock. Recovery tokens expire after 1 hour and do not reveal whether an email exists. Identity lookup and token hashing stay in Authentication infrastructure. Worker Management owns staff assignments. Customer Management owns profiles. The principal, ownership, schedule and profile rules live in domain and application code. Every protected use case receives the server-resolved principal. Customers manage only their own bookings and profile. Workers manage only assigned schedules. Administrators manage all schedules, catalog settings and customer profiles. They can add services and workers, edit a service price, optional image and description, edit a worker phone, optional profile image and bio, search customers, open a customer profile in a modal, review a customer's appointments and past charges, remove a customer who has no appointments, and they can remove a catalog item that has no appointments. Missing ownership does not grant a customer access. The configured change cutoff applies to every role and defaults to 0 minutes.

Guests open `/book`, verify an email or phone with OTP in a modal when `OTP_DELIVERY` is `memory` or `log`. The verification view also offers password sign-in and account creation. Registered accounts sign in with a verified identifier and password, or with OTP. Successful OTP for a registered identifier creates a session for that existing account. Guest sessions may manage only their own upcoming booked appointments. Historical guest appointments stay on the guest identity. A registered customer may transfer eligible upcoming guest appointments only after verifying that identifier. Customer Management remains optional.

Callers sign in at `/sign-in` with a verified identifier and password. OTP remains available on the booking page. Production requires `DATABASE_URL`. Public catalog and availability routes reveal no appointment rows. `GET /api/session` returns the server-resolved `{ id, role, workerIds, guest }` for a valid token. `GET /api/health` is liveness. `GET /api/ready` checks production configuration and PostgreSQL when `DATABASE_URL` is set.

## Availability

1. `app/api/availability/route.ts` reads `serviceId`, `workerId` and local `date`, then maps invalid queries to HTTP 400. An optional `excludeAppointmentId` is honored only when the Bearer caller is allowed to change that appointment.
2. The use case loads the service duration, worker hours, business time zone and that worker's booked appointments. When the exclusion is authorized, that appointment is omitted from the conflict check.
3. The domain converts the business time zone, walks a 15-minute grid and keeps slots that fit the duration, weekly hours and existing bookings, and that have not already started. Adjacent slots remain available.

## Cancellation and rescheduling

1. `app/api/appointments/[id]/cancel/route.ts` and `app/api/appointments/[id]/route.ts` read the appointment identifier and map unknown, unauthorized, rejected and conflicting changes to HTTP 404, 403 or 409.
2. The use cases load the appointment, apply the access rule, ask the domain whether the injected clock is still within the configured cutoff before the start, and persist the change. Rescheduling reuses the stored duration, the same working-hours rule as booking, and the same future-start rule. After the cutoff the browser hides cancel, reschedule and move actions and explains why.
3. Cancellation marks the appointment cancelled. Rescheduling updates the interval in one write. A conflict, denial or policy rejection leaves the original row unchanged. Cancelled rows no longer occupy the worker's schedule.

## Persistence

One PostgreSQL database is shared. Modules own their logical tables and adapters. Composition owns the connection, the `business` row and seed orchestration. The original SQL files `drizzle/0000_appointments.sql` through `drizzle/0003_access.sql` stay unchanged. Full-stack generation keeps that legacy history and appends `drizzle/0004_settings.sql`, `drizzle/0005_customers.sql`, `drizzle/0006_service_names.sql`, `drizzle/0007_worker_names.sql`, `drizzle/0008_cutoff_default.sql`, `drizzle/0009_accounts.sql`, `drizzle/0010_guest.sql`, `drizzle/0011_session_only.sql`, `drizzle/0012_worker_profile.sql` and `drizzle/0013_service_details.sql`. Service and worker rows keep the English `name` and store the Hebrew label in `name_he`. Service rows also store `price_cents`, `image` and `description`. Worker rows also store `phone`, `image` and `bio`. Selective subsets use a separate fresh-install history and must not apply it to a legacy database.

## Web application

Browser routes live in `app/` and stay thin. They delegate to `src/frontend` and call the HTTP APIs. They do not import `src/composition/container.ts`, because that container loads Node and PostgreSQL adapters. Public pages use `app/(site)`. Customer pages use `app/(customer)`. Staff and administrator pages use `app/(staff)`. Shared UI lives in `src/frontend/components`. Public website views live in `src/frontend/website`. Each installed module owns `src/frontend/features/<id>` with a `public.ts` interface. Frontend composition binds those interfaces from resolved manifests. The sign-in page accepts email and password and stores the session token in `sessionStorage`. `GET /api/session` resolves the caller. Navigation is composed from resolved module manifests, and every mutation still goes through the authorized routes. Times are formatted in the business time zone returned by `GET /api/services`. UI checks hide controls; the server remains the authority. Backend-only generation omits the website shell. See `template/FRONTEND_ARCHITECTURE.md` and `template/UI.md`.

## Allowed local imports

| Source | May import |
| --- | --- |
| app | app, composition, core |
| composition | composition, core, module public contracts, module DI and adapters |
| core | core |
| module entities | same-module entities, declared dependency public contracts, core |
| module application | same-module entities and ports, declared dependency public contracts, core |
| module infrastructure | same-module infrastructure, ports and entities, core |
| module controllers | same-module use cases and entities, declared dependency public contracts, core |

Cross-module imports must use a declared dependency and that module's `public.ts`. ESLint Boundaries, the module-import rule and regression fixtures reject private, reverse, cyclic and undeclared edges. Controllers must not import Next.js or React. Domain and application code must not use HTTP `Request` or `Response`.

## Errors

Modules own stable codes on the existing error classes. `app/api/errors.ts` maps those codes to HTTP once. Responses are `{ error, code, field? }`. Unexpected failures return HTTP 500 with `code: "unexpected"` and a safe message; the raw exception stays in structured logs. The browser client localizes by `code`, treats network, timeout and malformed responses as client failures, and does not retry a write whose outcome is unknown. A saved mutation stays successful when the following refresh fails. See [ERRORS.md](template/ERRORS.md).

## Extending the application

For another operation, define its rule in the owning module's domain and write a use case against the smallest necessary interface. Add a controller and bind it in composition. Keep HTTP concerns in the route. Add a unit test without Next.js and an integration test through the route. If the change is visible in the browser, add a Playwright test for the successful path and a denial path.

Apply migrations with `npm run db:migrate`. The in-memory adapters remain the default and coordinate only within one process. Existing appointment rows keep their stored start and end when a service duration later changes. Existing ownerless rows stay staff-managed.

A public deployment needs persistent storage, host secrets and verified authentication. The in-memory process stays local.
