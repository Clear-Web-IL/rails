# Rails by Clear Web · Product specification

**Backend baseline (Sprints 1–6) and planned web application (Sprints 7–8)**

## Product

Rails generates standalone source for appointment-based businesses, using Clean Architecture that developers and AI coding agents can extend directly. The completed backend baseline has one template. The planned Sprints 7–8 introduce authenticated access and a web application/pilot on top of that baseline. Planned functionality is not a claim about a published release. The [roadmap](ROADMAP.md) defines delivery stages and the GitHub sprint epics track acceptance.

## Generation

1. From the intended parent directory the developer runs the verified version of `npx @clearweb/create-rails@alpha studio` with a new project name (see the README for the version needed for this baseline). There is one template and no feature wizard in Sprints 1–8. Contributors can also run `node /path/to/rails/create.mjs studio`.
2. The generator writes a self-contained project into a new directory and installs dependencies from the generated lockfile. If the destination already exists, it stops without modifying it.
3. The developer follows the generated README to run tests, start the backend locally and send an example request.

The project contains its own domain rules, use case, HTTP adapter, storage adapter and tests. It must run without the Rails repository, a linked workspace, a separately installed Rails library or a hosted service.

## Smallest working example

The generated barbershop seeds two workers, 30- and 45-minute services, weekly hours and the business time zone `Asia/Jerusalem`. A booking request supplies a start time with a UTC offset, a service identifier and a worker identifier. The backend resolves the duration, rejects unknown selections, intervals outside that worker's hours and overlapping appointments, and returns the created appointment with an identifier. Adjacent appointments are allowed. Both workers can take the same start time. Availability is listed by service, worker and local date. A booked appointment can be cancelled or moved until two hours before its start, including exactly two hours before. A successful cancellation or move frees the original slot. A rejected change leaves the original appointment in place. Restarting the default process clears the schedule. Setting `DATABASE_URL` stores the catalog and appointments in PostgreSQL so they survive a restart. Changing a service duration later does not rewrite intervals already stored on existing bookings.

## Implementation

The Next.js App Router exposes `POST /api/appointments`, `GET /api/availability`, `POST /api/appointments/:id/cancel` and `PATCH /api/appointments/:id`. Send `{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}`. The response contains `id`, `workerId`, `serviceId`, `status`, `start` and `end`. Times are normalized to UTC. Query availability with `serviceId`, `workerId` and a local `date`. Cancel by appointment identifier. Reschedule with `{"start":"..."}`. The controller validates input with Zod. Ioctopus wires TypeScript factories to in-memory adapters unless `DATABASE_URL` selects the PostgreSQL adapters. An injectable clock supplies the current time for cutoff checks. Vitest and ESLint Boundaries verify behavior and layer separation. See [Architecture](ARCHITECTURE.md).

The Sprints 1–6 API has no authentication and is for local development only. Sprint 7 must implement the authorization model below before the Sprint 8 pilot can expose bookings to users.

## Clean Architecture

| Responsibility | Where it belongs |
| --- | --- |
| Determine the appointment interval, overlap, weekly hours, available slots and change cutoff | Domain |
| Coordinate booking, availability, cancellation and rescheduling and define the repository interfaces | Application |
| Translate HTTP input and map outcomes to responses | HTTP adapter |
| Store the catalog and appointments and implement the repository interfaces | Infrastructure |
| Connect the concrete adapters, clock and use cases | Application entry point |

The domain has no dependencies on other layers. The application depends on the domain and owns the interfaces it needs. Neither layer imports HTTP or storage implementations. The booking, availability and lifecycle use cases must be testable without starting a server.

## Acceptance tests

- Generate a fresh project outside the Rails repository. Follow only its README to run the tests and start the API. Repeat generation at the same path and verify the existing files are unchanged.
- On an empty schedule, book 10:00 UTC for `cut` and `noa`. Expect HTTP 201 and an appointment ending at 10:30. On the same date, 10:00 and 10:15 for that worker return 409. A 10:30 booking succeeds. The same 10:00 start succeeds for `omar`. An unknown worker, a missing offset or a time outside working hours returns 400 and creates no appointment.
- `GET /api/availability?serviceId=cut&workerId=noa&date=2027-01-05` returns slots that fit the service duration, Noa's hours and existing bookings, including the adjacent 10:30 start after a 10:00 booking. Omar's first slot is later because his hours start later. The 45-minute `style` service ends at 17:00 local.
- Cancel a booked appointment at exactly two hours before its start. Expect 200 and a cancelled status. The freed start can be booked again. A repeated cancellation, a cancellation inside the cutoff and a move onto an occupied slot return 409 and leave the stored appointment unchanged. An unknown identifier returns 404.
- Run the booking, availability and lifecycle tests with test repositories and no HTTP server. Verify the dependency boundaries above and confirm that the HTTP handlers delegate decisions to the use cases. Domain tests freeze the clock at the cutoff and one millisecond inside it.
- With PostgreSQL, apply migrations twice on a clean database, keep existing rows, reject overlapping writes from concurrent connections for one worker, allow both workers to book 10:00, preserve stored intervals after a service duration change, persist cancellation and rescheduling, and confirm a booking remains after the repository reconnects.

## Planned authorization model — Sprint 7

This is a requirement for Sprint 7, not functionality already present in the backend. A generated deployment serves one business; no multi-tenant SaaS is required.

| Actor | Allowed operations |
| --- | --- |
| Anonymous | Read public service/worker catalog and availability only. No appointment records or mutations. |
| Customer | Book as themselves; list/read, cancel and reschedule only their own appointments. |
| Worker | View and manage appointments for schedules explicitly assigned to them; no access to other workers' schedules or business settings. |
| Business administrator | View and manage all schedules and appointments within their business; manage its services and working hours. |

Resolve the principal and permissions on the server. Never accept a role, owner ID or schedule assignment from the client as proof of authority. Store customer ownership on appointments and persist staff-to-worker assignments (including administrator scope); migrate existing rows without data loss. Existing ownerless appointments remain staff-managed until deliberately assigned, never automatically claimed. A new customer booking takes its owner from the authenticated identity. Deny access by default; missing/invalid authentication returns 401, and unauthorized access returns 403 or a consistent non-disclosing 404 for hidden records. No denied operation changes stored state. Use the existing two-hour change cutoff for every role in this release; no staff override is planned. Preserve interval, availability and conflict rules. Test ownership, worker scope, administrator scope and denial paths against both repository implementations and PostgreSQL.

## Planned web application and pilot — Sprint 8

- Customer: authenticate, discover available services/workers and slots, book, view own appointments, cancel and reschedule; display policy and conflict outcomes.
- Worker/staff: authenticate, see authorized schedules in business local time, cancel or move allowed bookings.
- Administrator: edit service names/durations and worker weekly hours, with authorization and validation. Changes to catalog or hours must not rewrite existing booking intervals; document how schedule edits affect existing bookings without silently cancelling them.
- UI delegates to the application use cases through adapters; UI checks are not authorization. Cover successful and denied journeys in browser and integration tests.
- Deploy a single-business demo only after Sprint 7 checks pass, with persistent PostgreSQL, migrations, production secrets/configuration, and authentication enabled. Do not expose the unauthenticated local backend publicly. Verify customer-to-staff booking and changes end to end and document deployment.

## Deferred

Reusable frontend starters, shared Rails packages, selectable modules, deployment automation beyond the pilot, and configurable generation remain beyond the Sprint 8 scope. The unauthenticated backend baseline is intended for local development; it makes no production-readiness guarantee.

