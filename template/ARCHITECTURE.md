# Application architecture

This project is a self-contained Next.js booking backend. Paths below are relative to this directory.

## A booking from request to storage

1. `app/api/appointments/route.ts` reads JSON, resolves the controller and maps results to HTTP 201, 400 or 409.
2. `src/interface-adapters/controllers/appointments/book-appointment.controller.ts` validates the timestamp with Zod, converts it to epoch milliseconds and presents the saved appointment as UTC strings.
3. `src/application/use-cases/appointments/book-appointment.use-case.ts` asks the domain for a 30-minute interval and calls the application's repository interface. A rejected reservation becomes a slot conflict.
4. `src/entities/models/appointment.ts` builds the half-open interval and decides whether two intervals overlap. `src/entities/errors/appointment.ts` defines invalid-booking and slot-taken errors.
5. `src/infrastructure/repositories/appointments.repository.ts` checks the domain overlap predicate and inserts synchronously in one process. `src/infrastructure/repositories/postgres-appointments.repository.ts` inserts inside a transaction and treats an exclusion-constraint conflict as a taken slot. Intervals include their start and exclude their end, so 10:00 and 10:30 can coexist.
6. `di/container.ts` uses the memory adapter unless `DATABASE_URL` is set. `di/modules/appointments.module.ts` binds the repository and both function factories. Tests can supply a replacement repository.

## Allowed dependencies

| Source | May import |
| --- | --- |
| app | app, di, entities |
| di | all layers |
| src/interface-adapters/controllers | use cases, entities, validation libraries |
| src/application/use-cases | repository interfaces, entities |
| src/application/repositories | repository interfaces, entities |
| src/entities | entities |
| src/infrastructure | infrastructure, repository interfaces, entities |

ESLint Boundaries checks local imports during `npm run build`. Domain and application modules use relative imports and stay independent of frameworks. Controllers must not import Next.js or React. Domain and application code must not mention HTTP `Request` or `Response`, including through `globalThis`. Literal dynamic imports of those frameworks are rejected. The tests include valid and forbidden cases.

Unsupported cases that still need review: a dynamic import whose module name is computed at runtime, access through `eval`, and HTTP types copied into local aliases before use.

## Replace storage

Implement `AppointmentsRepository` from `src/application/repositories/appointments.repository.interface.ts`. Keep `reserve` as a single check-and-save operation that returns `null` on conflict and leaves the schedule unchanged. Register the adapter in `di/container.ts`. Do not change the route, controller or use case to talk to a database. Keep Drizzle and other ORM imports in `src/infrastructure`. The PostgreSQL write boundary is one transaction: take a per-worker advisory lock, then insert. The exclusion constraint rejects overlapping intervals for the same worker. A deadlock is retried. Unexpected database errors must surface unchanged. The in-memory adapter coordinates only within one process.

To persist bookings, copy `env.example` to `.env`, start PostgreSQL with `docker compose up -d --wait`, run `npm run db:migrate`, then start the app with `DATABASE_URL` set. Compose publishes PostgreSQL on port 5433. Stop Compose with `docker compose down`. The named volume keeps rows across a normal Compose restart. Leave `DATABASE_URL` unset to keep the in-memory quick start.

## Rules that require human review

Automation catches forbidden imports, framework packages in controllers, literal dynamic imports of those packages, HTTP `Request` and `Response` in domain and application code, and a use case that ignores a substituted interval rule. Reviewers still need to check that a new business decision lives in the domain, that a use case does not copy that decision, that tests would fail if the rule moved, and that HTTP status mapping stays in the route.

## Adding a feature

Use the booking flow as the template.

1. Name the operation after the business action, matching the existing `book-appointment` files.
2. Put the new rule in `src/entities`. Reuse `Interval`, `overlaps` and the existing errors when they already express the decision. Add a new domain function or error only when the current ones cannot.
3. Keep persistence behind the smallest repository interface the use case needs. Extend `AppointmentsRepository` only when the current `reserve` contract cannot express the write.
4. Write a use case that calls the domain and the repository. Do not recompute intervals, overlap or other domain results in the use case, controller or route.
5. Validate and present in a controller. Map outcomes to HTTP in the route. Register the repository, use case and controller in `di/modules/appointments.module.ts` and `di/types.ts`.
6. If the decision depends on the current time, pass a clock into the use case from `di` and into the domain as an explicit `now` value. Do not call `Date.now()` inside domain rules.
7. Add a domain unit test, a use-case test with a test repository and no HTTP server, and a route integration test. The use-case test must fail if the domain result is replaced with a copied calculation.

Reuse the existing container, error classes and route mapping when they already fit. Inject a replacement repository in tests the same way `compose` already accepts one.
