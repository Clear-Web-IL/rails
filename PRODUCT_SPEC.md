# Rails by Clear Web · Product specification

**Appointment lifecycle · 20 December 2026**

## Product

Rails generates one standalone backend application for an appointment-based business. The generated source demonstrates Clean Architecture through a working booking flow. Developers and AI coding agents can extend that source directly.

The current release excludes UI and separately distributed Rails packages. The workflow and booking example below define acceptance.

## Generation

1. From the intended parent directory the developer runs `npx @clearweb/create-rails@alpha studio` with a new project name. There is one template and no feature wizard. Contributors can also run `node /path/to/rails/create.mjs studio`.
2. The generator writes a self-contained project into a new directory and installs dependencies from the generated lockfile. If the destination already exists, it stops without modifying it.
3. The developer follows the generated README to run tests, start the backend locally and send an example request.

The project contains its own domain rules, use case, HTTP adapter, storage adapter and tests. It must run without the Rails repository, a linked workspace, a separately installed Rails library or a hosted service.

## Smallest working example

The generated barbershop seeds two workers, 30- and 45-minute services, weekly hours and the business time zone `Asia/Jerusalem`. A booking request supplies a start time with a UTC offset, a service identifier and a worker identifier. The backend resolves the duration, rejects unknown selections, intervals outside that worker's hours and overlapping appointments, and returns the created appointment with an identifier. Adjacent appointments are allowed. Both workers can take the same start time. Availability is listed by service, worker and local date. A booked appointment can be cancelled or moved until two hours before its start, including exactly two hours before. A successful cancellation or move frees the original slot. A rejected change leaves the original appointment in place. Restarting the default process clears the schedule. Setting `DATABASE_URL` stores the catalog and appointments in PostgreSQL so they survive a restart. Changing a service duration later does not rewrite intervals already stored on existing bookings.

## Implementation

The Next.js App Router exposes `POST /api/appointments`, `GET /api/availability`, `POST /api/appointments/:id/cancel` and `PATCH /api/appointments/:id`. Send `{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}`. The response contains `id`, `workerId`, `serviceId`, `status`, `start` and `end`. Times are normalized to UTC. Query availability with `serviceId`, `workerId` and a local `date`. Cancel by appointment identifier. Reschedule with `{"start":"..."}`. The controller validates input with Zod. Ioctopus wires TypeScript factories to in-memory adapters unless `DATABASE_URL` selects the PostgreSQL adapters. An injectable clock supplies the current time for cutoff checks. Vitest and ESLint Boundaries verify behavior and layer separation. See [Architecture](ARCHITECTURE.md).

The current API has no authentication. Before customer access is exposed, cancel and reschedule must verify that the caller owns the appointment. Staff access can manage any appointment. Those ownership checks are required later and are not part of this release.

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

## Deferred

Frontend starters, UI components, shared Rails packages, selectable modules, service administration screens, authentication and deployment automation are outside this release. The generated example is intended for local development. It makes no production-readiness guarantee.
