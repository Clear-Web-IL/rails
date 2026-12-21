# Application architecture

The generator copies one self-contained Next.js backend. The generator has no runtime role. Paths below are relative to the generated project or `template/`. Generated applications also receive their own `ARCHITECTURE.md` and `AGENTS.md`.

## A booking from request to storage

1. `app/api/appointments/route.ts` reads the Bearer token and JSON, resolves the controller and maps results to HTTP 201, 400, 401, 403 or 409.
2. The identity controller resolves the caller. The booking controller validates the timestamp, service and worker with Zod, converts the start to epoch milliseconds and presents the saved appointment as UTC strings.
3. The use case checks that the server-resolved principal may book that worker, loads the service and worker from the catalog, asks the domain for an interval of that service duration, rejects a time outside the worker's weekly hours and calls the application's repository interface. A customer booking stores that customer's identifier as owner. A rejected reservation becomes a slot conflict.
4. The memory adapter checks the domain overlap predicate for that worker and inserts synchronously in one process. The PostgreSQL adapter serializes writes per worker in a transaction and relies on an exclusion constraint for the same half-open rule. Intervals include their start and exclude their end, so 10:00 and 10:30 can coexist. Two workers may hold the same start.
5. `di/container.ts` selects the memory adapters unless `DATABASE_URL` is set. `di/modules/appointments.module.ts` binds the repositories, clock and function factories. Tests can supply replacement repositories or a frozen clock.

## Authentication and authorization

Protected routes require `Authorization: Bearer <token>`. Identity lookup and token hashing stay in infrastructure. The principal, ownership and schedule rules live in domain and application code. Every protected use case receives the server-resolved principal. Customers manage only their own bookings. Workers manage only assigned schedules. Administrators manage all schedules and catalog settings. Missing ownership does not grant a customer access. The two-hour cutoff applies to every role.

Public catalog and availability routes reveal no appointment rows.

## Availability

1. `app/api/availability/route.ts` reads `serviceId`, `workerId` and local `date`, then maps invalid queries to HTTP 400.
2. The use case loads the service duration, worker hours, business time zone and that worker's booked appointments.
3. The domain converts the business time zone, walks a 15-minute grid and keeps slots that fit the duration, weekly hours and existing bookings. Adjacent slots remain available.

## Cancellation and rescheduling

1. `app/api/appointments/[id]/cancel/route.ts` and `app/api/appointments/[id]/route.ts` read the appointment identifier and map unknown, unauthorized, rejected and conflicting changes to HTTP 404, 403 or 409.
2. The use cases load the appointment, apply the access rule, ask the domain whether the injected clock is still at least two hours before the start, and persist the change. Rescheduling reuses the stored duration and the same working-hours rule as booking.
3. Cancellation marks the appointment cancelled. Rescheduling updates the interval in one write. A conflict, denial or policy rejection leaves the original row unchanged. Cancelled rows no longer occupy the worker's schedule.

## Allowed local imports

| Source | May import |
| --- | --- |
| app | app, di, entities |
| di | all layers |
| src/interface-adapters/controllers | use cases, entities |
| src/application/use-cases | repository interfaces, entities |
| src/application/repositories | repository interfaces, entities |
| src/entities | entities |
| src/infrastructure | infrastructure, repository interfaces, entities |

ESLint Boundaries checks imports during `npm run build`. Core modules use relative imports and stay independent of frameworks. Controllers must not import Next.js or React. Domain and application code must not use HTTP `Request` or `Response`. Literal dynamic imports of those frameworks fail lint. The tests include valid and forbidden imports to catch accidental changes to the rules.

Computed dynamic imports, `eval` and locally aliased HTTP types still need review.

## Extending the backend

For another operation, define its rule in the domain and write a use case against the smallest necessary interface. Add a controller and bind it in the feature module. Keep HTTP concerns in the route. Add a unit test without Next.js and an integration test through the route. The generated `ARCHITECTURE.md` carries the full feature checklist, including clock injection for time-dependent decisions.

The PostgreSQL adapters implement the same reservation, catalog, identity and lifecycle contracts. ORM imports stay in infrastructure. Apply migrations with `npm run db:migrate`. The in-memory adapters remain the default and coordinate only within one process. Existing appointment rows keep their stored start and end when a service duration later changes. Existing ownerless rows stay staff-managed. See [the product specification](PRODUCT_SPEC.md#authorization-model).

## Planned UI (Sprint 8)

UI pages and components belong at the outer interface layer. Use controllers and use cases for decisions and enforce authorization on the server, never just in the UI. Use configured persistent storage and verified access controls before public deployment.
