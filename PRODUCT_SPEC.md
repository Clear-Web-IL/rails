# Rails by Clear Web · Product specification

**Authenticated scheduling API and web application, published as modular `0.1.0-alpha.9` and verified from a clean registry install, with branded website profiles, production identity, staging deployment and operational runbooks**

## Product

Rails generates standalone source using Clean Architecture that developers and AI coding agents can extend directly. Its target product is a complete business website with integrated, selectable management modules, or a backend-only application. Appointment-based businesses are the initial domain. The generated application authenticates email-and-password accounts and sessions, keeps local demo tokens only when demo authentication is enabled, enforces customer, worker and administrator access, and provides a browser UI for booking and schedule management. A persistent authenticated pilot was verified from this checkout. Planned functionality is not a claim about a published release. The [roadmap](ROADMAP.md) defines delivery stages and the GitHub sprint epics track acceptance.

## Architectural product direction

This checkout extracts the authenticated template into a modular monolith: Authentication, Customer Management, Worker Management, Service Management and Appointment Management, each preserving Clean Architecture, with explicit public contracts and required dependencies. The checkout generator resolves module selection recursively. Selecting Appointment Management automatically includes Authentication, Worker Management and Service Management. Selecting Customer Management automatically includes Authentication only. Invalid or circular combinations are rejected before files are written. Installed modules include their complete implemented capabilities and schema; enabling a capability is authorized runtime configuration, not structural code or database selection. See [the target module architecture and migration plan](MODULE_ARCHITECTURE.md). The published `0.1.0-alpha.9` package generates Customer Management, the Sprint 12 website foundation, Sprint 13 production identity and Sprint 14 branded profiles. The previous `0.1.0-alpha.6` package remains the Sprint 13 production-ready modular alpha. The previous `0.1.0-alpha.4` package remains the first modular alpha.

## Generation

1. From the intended parent directory the developer runs a verified published version of `npx @clearweb/create-rails@<version> studio` with a new project name. The published alpha.4 generator accepts `--modules`, `--without`, `--profile`, `--database`, `--language`, `--time-zone`, `--config` and `--interactive`. Contributors can also run `node /path/to/rails/create.mjs studio`.
2. The generator writes a self-contained project into a new directory and installs dependencies from the generated lockfile. If the destination already exists, it stops without modifying it.
3. The developer follows the generated README to run tests, start the application locally, and send an example request. The authenticated checkout signs in with email and password, and with a demo token when demo authentication is enabled.

The project contains its own domain rules, use case, HTTP adapter, storage adapter, tests and UI. It must run without the Rails repository, a linked workspace, a separately installed Rails library or a hosted service.

The published `0.1.0-alpha.9` package is the branded modular alpha. A clean registry install generated the barbershop and clinic profiles. Both passed install, architecture, build and booking smoke. The previous `0.1.0-alpha.6` package remains the Sprint 13 production-ready modular alpha and was verified for minimal, authentication-only, customer-management, appointment auto-resolution, backend-only and full-stack generation. The previous `0.1.0-alpha.4` package remains the first modular alpha. The previous `0.1.0-alpha.3` package remains the Sprint 8.5 layered full-stack alpha. The previous `0.1.0-alpha.2` package remains the unauthenticated Sprint 6.5 backend.

## Smallest working example

The generated barbershop seeds two workers, 30- and 45-minute services, weekly hours, the business time zone `Asia/Jerusalem`, local demo identities and customer profiles for Dana and Yael. Open `http://localhost:3000` for the public website, sign in with a local token, and use the role-specific pages. A customer can discover services, workers and slots, book, list their appointments, cancel and reschedule, and edit their own profile. Staff see authorized schedules in the business time zone. Administrators edit service and worker names in English and Hebrew, durations, weekly hours and customer profiles. The UI shows the catalog name for the selected language and falls back to the English name when a translation is missing. Customer names stay as entered. Customer profiles are distinct from login identity and appointment ownership.

A booking request supplies a Bearer token, a start time with a UTC offset, a service identifier and a worker identifier. The backend resolves the caller and duration, rejects unknown selections, intervals outside that worker's hours, starts that have already passed in the business time zone, and overlapping appointments, and returns the created appointment with an identifier and owner. Adjacent appointments are allowed. Both workers can take the same start time. Availability is listed by service, worker and local date, and omits starts that have already passed. A signed-in caller who may change an appointment can ask availability to ignore that appointment so adjacent starts remain selectable while moving it. Clearing a booking, reschedule or schedule date removes the previous slots, rows and actions. A booked appointment can be cancelled or moved until the configured change cutoff, which defaults to 0 minutes and therefore the start time, including exactly at that cutoff, for every role. After that cutoff the browser hides the change actions and explains why. The browser asks for confirmation before every cancellation. A successful cancellation or move frees the original slot. A rejected change leaves the original appointment in place. Restarting the default process clears the schedule. Setting `DATABASE_URL` stores the catalog, identities and appointments in PostgreSQL so they survive a restart. Changing a service duration later does not rewrite intervals already stored on existing bookings.

## Implementation

The Next.js App Router serves the public home, about, services, contact, privacy-policy, accessibility-statement and terms-of-use pages, plus sign-in, booking, appointment, profile, schedule, customer and settings pages, and exposes public `GET /api/services`, `GET /api/workers`, `GET /api/availability` and `GET /api/settings`, plus protected appointment, schedule, administration, customer profile, settings updates and `GET /api/session` routes. Browser pages call those HTTP APIs. They store the token in `sessionStorage` and never send a role as proof of authority. `GET /api/services` returns the business `timeZone` with the public catalog so the UI can show local times. Each service and worker keeps a stable identifier and stores an English name plus a Hebrew name. Administrators change booking, cancellation, rescheduling, cutoff and single- or multiple-worker mode through `PATCH /api/settings`. Disabling a capability leaves stored appointments in place. Walk-ins remain unimplemented. Public pages support English and Hebrew, including RTL. Private routes are excluded from the sitemap and marked `noindex`.

Send `Authorization: Bearer local-dana` with a future Tuesday start at 12:00 `Asia/Jerusalem`, `serviceId` `cut` and `workerId` `noa`. Print that slot with `node scripts/example-slot.mjs` in a generated checkout. The response contains `id`, `workerId`, `serviceId`, `ownerId`, `status`, `start` and `end`. Times are normalized to UTC. Query availability with `serviceId`, `workerId` and a local `date`. An authorized caller may add `excludeAppointmentId` to ignore the appointment being moved. Cancel by appointment identifier. Reschedule with `{"start":"..."}`. The controller validates input with Zod. Ioctopus wires TypeScript factories to in-memory adapters unless `DATABASE_URL` selects the PostgreSQL adapters. An injectable clock supplies the current time for cutoff checks and for rejecting past starts. Vitest, Playwright, ESLint Boundaries and the module-import rule verify behavior, layers and declared module contracts. See [Architecture](ARCHITECTURE.md).

Customers can register with email and password. Sign-in issues a hashed session token that expires after 12 hours. Recovery always returns the same message whether or not the email exists. Local tokens are `local-dana` and `local-yael` (customers), `local-noa` and `local-omar` (workers assigned to those schedules) and `local-admin` (administrator). Those demo tokens work outside production, or when `DEMO_AUTH=1`. Production requires `DATABASE_URL` and rejects demo tokens. The server hashes the token and resolves the principal. Missing or invalid credentials return 401. `GET /api/health` and `GET /api/ready` report liveness and readiness.

## Clean Architecture

| Responsibility | Where it belongs |
| --- | --- |
| Determine the appointment interval, overlap, weekly hours, available slots, change cutoff and access rights | Domain |
| Coordinate booking, availability, cancellation, rescheduling, queries and administration and define the repository interfaces | Application |
| Translate HTTP input and map outcomes to responses | HTTP adapter |
| Collect browser input and present authorized API results | UI pages |
| Store the catalog, identities and appointments and implement the repository interfaces | Infrastructure |
| Connect the concrete adapters, clock and use cases | Composition |

The domain has no dependencies on other layers. The application depends on the domain and owns the interfaces it needs. Neither layer imports HTTP or storage implementations. UI pages may call the HTTP APIs. They must not import the application container. The booking, availability and lifecycle use cases must be testable without starting a server.

## Acceptance tests

- Generate a fresh project outside the Rails repository. Follow only its README to run the tests and start the application. Repeat generation at the same path and verify the existing files are unchanged.
- On an empty schedule, book 12:00 `Asia/Jerusalem` on a future Tuesday for `cut` and `noa` as `local-dana`. Expect HTTP 201 and an appointment ending 30 minutes later. On the same date, that start and 15 minutes later for that worker return 409. A start 30 minutes later succeeds. The same start succeeds for `omar`. An unknown worker, a missing offset or a time outside working hours returns 400 and creates no appointment. The same booking without a token returns 401.
- Availability for `cut` and `noa` on that Tuesday returns slots that fit the service duration, Noa's hours and existing bookings, including the adjacent start 30 minutes after the booking. Omar's first slot is later because his hours start later. The 45-minute `style` service ends at 17:00 local.
- Live CI, packed-app and browser smoke checks derive those future working dates. Frozen-clock unit and integration tests may keep fixed January 2027 fixtures.
- Cancel a booked appointment at exactly the start when the default cutoff is 0. Expect 200 and a cancelled status. The freed start can be booked again. A repeated cancellation, a cancellation after the start and a move onto an occupied slot return 409 and leave the stored appointment unchanged. An unknown identifier returns 404. Administrators can still raise the cutoff.
- Run the booking, availability and lifecycle tests with test repositories and no HTTP server. Verify the dependency boundaries above and confirm that the HTTP handlers delegate decisions to the use cases. Domain tests freeze the clock at the cutoff and one millisecond inside it.
- With PostgreSQL, apply migrations twice on a clean database, keep existing rows, reject overlapping writes from concurrent connections for one worker, allow both workers to book 10:00, preserve stored intervals after a service duration change, persist cancellation and rescheduling, and confirm a booking remains after the repository reconnects.
- Cover ownership, worker scope, administrator scope and denial on both repository implementations and PostgreSQL. A denied operation leaves stored state unchanged. Another customer receives 404 for a hidden appointment. An unassigned worker receives 403.
- A customer reads and updates only their own profile. Another customer receives 404 for a hidden profile. A worker receives 403. An administrator lists and updates profiles. An invalid profile update returns 400 and leaves the stored profile unchanged. Generate `--modules customer-management` and confirm the resolved graph is Authentication plus Customer Management, with no Appointment Management files. Generate Appointment Management and confirm Customer Management is absent.
- In the browser, sign in as a customer, select a service and slot, confirm the booking, recover from a slot taken during checkout, and see empty availability on a closed day. The same booking appears on the authorized staff schedule with the local time and service. Cancel releases the slot. A successful move releases the original slot. A conflicting or late change keeps the original appointment. Another customer cannot view or mutate it. Staff can move an authorized booking onto another date and the customer sees the new local time. Customers and workers cannot open administrative settings. An administrator duration change updates future availability and leaves the stored interval unchanged.

## Authorization model

A generated deployment serves one business; no multi-tenant SaaS is required.

| Actor | Allowed operations |
| --- | --- |
| Anonymous | Read public service/worker catalog and availability only. No appointment records or mutations. |
| Customer | Book as themselves; list/read, cancel and reschedule only their own appointments; read and update only their own profile. |
| Worker | View and manage appointments for schedules explicitly assigned to them; no access to other workers' schedules, customer profiles or business settings. |
| Business administrator | View and manage all schedules and appointments within their business; manage its services, working hours and customer profiles. |

Resolve the principal and permissions on the server. Never accept a role, owner ID or schedule assignment from the client as proof of authority. Store customer ownership on appointments and persist staff-to-worker assignments (including administrator scope); migrate existing rows without data loss. Existing ownerless appointments remain staff-managed until deliberately assigned, never automatically claimed. A new customer booking takes its owner from the authenticated identity. Deny access by default; missing/invalid authentication returns 401, and unauthorized access returns 403 or a consistent non-disclosing 404 for hidden records. No denied operation changes stored state. Use the configured change cutoff for every role; the default is 0 minutes. No staff override is planned. Preserve interval, availability and conflict rules.

Administrator service and hour edits change future availability. They do not rewrite or cancel stored appointment intervals. Bookings that fall outside new hours stay on the schedule until an authorized caller cancels or moves them.

## Web application

- Customer: authenticate, discover available services/workers and slots, book, view own appointments, cancel and reschedule, and edit their own profile; display policy and conflict outcomes.
- Worker/staff: authenticate, see authorized schedules in business local time, cancel or move allowed bookings.
- Administrator: edit service and worker names in each supported language, durations, worker weekly hours and customer profiles, with authorization and validation. Changes to catalog or hours must not rewrite existing booking intervals.
- UI delegates to the application use cases through HTTP adapters; UI checks are not authorization. Successful and denied journeys are covered in browser and integration tests.

## Website foundation

- The generated full-stack app is a complete, responsive public website with home, about, services, contact, privacy-policy, accessibility-statement and terms-of-use pages, shared navigation and a four-column footer, a contact form, and configurable business content, branding, locale and formats in `app/_content/site.ts`. Generation can write that file from a JSON profile. The legal pages currently contain placeholder copy. Shared presentation lives in `app/_ui` and is imported as `@/ui/...`. Branding and copy live in `app/_content` and are imported as `@/content/...`. Browser helpers live in `app/_utils` and are imported as `@/utils/...`. Server code in `src` and API routes import `@/src/...`. API routes import `bearer` and `errors` as `@/api/...`. `_ui`, `_content` and `_utils` are private App Router directories. Each page fills at least the viewport height so the footer stays at the bottom of the screen or below taller content. The contact form validates locally and does not send or store messages.
- Shared presentation components, design tokens, accessible UI patterns, SEO metadata and localization (including RTL layouts) live in the website shell. See `template/UI.md`.
- Public, customer and staff/administrator layouts are separate. Booking and account journeys appear only when the corresponding modules are installed.
- Routes, navigation and UI are composed from the resolved module manifests through `composeUi`. Uninstalled modules contribute no routes or navigation. Backend-only generation omits the website shell.
- Generated website configurations with and without appointments, and backend-only generation, are checked through architecture, build, browser and accessibility tests. Production identity and operational hardening were verified in Sprint 13; use synthetic data in verification staging.

## Planned frontend readiness (Sprint 14.5)

Before real-world pilots, [Sprint 14.5](https://github.com/Clear-Web-IL/rails/issues/155) will establish modular frontend features and enforce their dependency boundaries, thin App Router entries, reusable accessible UI components, and separate type-safe language dictionaries and module namespaces. Installed modules contribute their own UI through the existing manifest graph; backend-only generation omits UI. Extend validated business branding and public page sections without forking core. Provide real contact delivery or explicitly disable the demo form in production; require business-approved localized content and legal pages before launch. Preserve existing APIs, authorization, runtime capabilities, responsive layouts, RTL and applicable regression checks. Record an independent agent extension exercise and verify a new published generator with synthetic branded staging. These are planned requirements, not claims about alpha.9.

## Pilot

Deploy a single-business demo only with persistent PostgreSQL, migrations, production secrets/configuration, and authentication enabled. Do not expose the unauthenticated local backend or the published alpha.2 package publicly.

A verification pilot is at `https://rails-sprint8-pilot.vercel.app`. Staging for the Sprint 13 generator is at `https://rails-sprint13-staging.vercel.app`. That host was generated from `@clearweb/create-rails@0.1.0-alpha.6`, uses PostgreSQL, applied migrations twice, disabled demo authentication, and passed public, customer and administrator smoke. A booking remained after a production redeploy. The seeded local tokens remain demo credentials, not production identity. Do not store real customer data there. The published generator is `0.1.0-alpha.9`.

## Deferred

This checkout has the Sprint 9 module extraction, Sprint 10 selective generation with runtime capability settings, Sprint 11 Customer Management, the Sprint 12 website foundation, Sprint 13 production identity, deployment checks and operational runbooks, and Sprint 14 business customization through `examples/barbershop.json` and `examples/clinic.json`. The published generator is `0.1.0-alpha.9`, verified from a clean registry install of both profiles. Sprint 14.5 covers frontend architecture and pilot readiness; Sprint 15 covers real-world pilot validation of complete websites only after the Sprint 14.5 release and staging verification gates pass. See [the roadmap](ROADMAP.md). Separately published shared Rails packages and wider business domains remain deferred. The Sprint 8.5 release preserves the full-stack baseline before the refactor. The older alpha.2 backend remains unauthenticated.
