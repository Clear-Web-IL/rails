# Application architecture

This appointment booking application follows the Clean Architecture layout from [nikolovlazar/nextjs-clean-architecture](https://github.com/nikolovlazar/nextjs-clean-architecture). The exposed flows are health, public catalog, and the first customer booking flow.

## Layers

```text
app/                         Frameworks and drivers. Pages and route handlers.
di/                          Composition root. Binds implementations to symbols.
src/interface-adapters/      Controllers. Validate input, call use cases, present results.
src/application/             Use cases and interfaces for repositories and services.
src/entities/                Zod models and domain errors.
src/infrastructure/          Repository and service implementations.
tests/                       Unit tests and HTTP handler integration tests.
```

Dependencies point inward:

| Layer | May depend on |
| --- | --- |
| app | app, entities, di |
| controllers | entities, use cases, repository interfaces, service interfaces |
| use cases | entities, repository interfaces, service interfaces |
| repository and service interfaces | entities |
| entities | entities, Zod |
| infrastructure | entities, repository interfaces, service interfaces, seed |
| seed | entities |
| di | di, controllers, use cases, interfaces, infrastructure |

ESLint Boundaries enforces those rules. Pages and route handlers call `getInjection`. They do not import use cases, repositories, or infrastructure.

In `app/api`, resolve controllers through `getInjection`. For example, the health
route asks for `IGetHealthController` and the controller calls the use case.
The `rails/api-controller` lint rule checks that every possible key in a
typed call to the container names a controller, including keys held in
variables. Keep these calls typed so the checker can resolve them. This
additional convention covers API handlers and their helpers. Pages keep
their existing dependency rules.

## Entities

Models live in `src/entities/models`. Each model exports a Zod schema and an inferred type. Errors live in `src/entities/errors`. Controllers throw `InputParseError` when request data fails schema validation. Guest accounts are customer-only; staff roles and worker profiles require a registered account. Account reads and profile mutations return a credential-free `AccountProfile`.

## Current slices

`GET /api/health` resolves `IGetHealthController`. The controller calls `getHealthUseCase`. The use case reads `IClockService` and returns a `Health` model.

The homepage reads health and catalog data at request time and lets customers choose a service, worker, date, and available time.

`GET /api/services` resolves `IGetServicesController`. The use case lists services from `IServicesRepository` and returns the business time zone. `GET /api/workers` resolves `IGetWorkersController` and lists workers, including weekly hours. Both catalogs use in-memory repositories seeded with `cut`, `style`, `noa`, and `omar`. `IServicesRepository` supports list, get, create, update, and delete. `IWorkersRepository` supports the same writes plus `replaceHours`.

`GET /api/availability` returns available start and end times in epoch milliseconds for a date in the business time zone. The UI displays those times in that same zone.

`POST /api/auth/sign-in` sets an HTTP-only session cookie and returns only the caller principal. `POST /api/auth/sign-out` revokes the session and expires the cookie. Protected routes resolve the caller from the cookie; clients cannot choose the owner of a booking.

`POST /api/appointments` books an open slot and returns `201`, or `409` if the slot is no longer available. `/booking/[id]` loads confirmation details from `GET /api/appointments/[id]`, which enforces the application's read permissions on every request.

In-memory repositories also exist for accounts, appointments, sessions, settings, and OTP challenges. Next.js route bundles share the same repositories within a server process. `IAccountsRepository` looks up accounts by id, email, or phone. `IAppointmentsRepository` lists by worker or owner. `ISettingsRepository` stores the single settings record. `Principal`, `Cookie`, and `Health` have no repositories.

## Models

`src/entities/models` currently defines `Health`, `Account`, `Service`, `Worker`, `Appointment`, `Session`, `Principal`, `Settings`, `OtpChallenge`, and `Cookie`. `Account` is the login record and may hold several roles. `Worker` owns weekly hours, `accountId`, and `serviceIds`. `Principal` is the request caller context, not a stored row.

## Application layer

Use cases cover catalog writes, settings, availability, booking, and auth. Booking and reschedule require an open worker slot. Availability is hidden while booking is disabled. Register and guest creation consume a matching OTP. Account use cases also read the caller account, list accounts for an administrator, update a profile, change a password, convert a guest, add an identifier, sign in with OTP, transfer guest appointments, and remove expired guests. Service ports include `IClockService`, `IPasswordHasher`, `IOtpService`, `IOtpDeliveryService`, and `IOtpConsumer`. Seeded catalog and non-login-capable worker accounts live in `src/infrastructure/seed`.

`IUnitOfWork` commits related repository writes together. The in-memory implementation stages writes and rejects commits that read concurrently changed data. Booking creation retries transaction-version conflicts with a fresh check of the slot and owner. Cancellation and rescheduling don't retry stale operations. OTP actions consume the matching challenge in the same commit as the account, session, or appointment changes; rejected codes still count as attempts. Both guest-upgrade flows revoke the old guest sessions and issue a replacement in that commit.

OTP resends are serialized by normalized identifier and purpose. A failed send leaves the active challenge unchanged. These guarantees are process-local. A persistent implementation must preserve them across requests and processes and account for a crash between external delivery and saving the replacement challenge.

## Next booking work

Add durable storage and customer account provisioning before taking real bookings. Guest booking still needs real OTP delivery and HTTP routes.
