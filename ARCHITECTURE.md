# Application architecture

This application follows the Clean Architecture layout from [nikolovlazar/nextjs-clean-architecture](https://github.com/nikolovlazar/nextjs-clean-architecture). The product is appointment booking. This checkout is the skeleton: layers, Zod entities, dependency injection, boundary lint, and one health slice.

## Layers

```text
app/                         Frameworks and drivers. Pages and route handlers.
di/                          Composition root. Binds implementations to symbols.
src/interface-adapters/      Controllers. Validate input, call use cases, present results.
src/application/             Use cases and interfaces for repositories and services.
src/entities/                Zod models and domain errors.
src/infrastructure/          Repository and service implementations.
tests/                       Unit tests that mirror src/.
```

Dependencies point inward:

| Layer | May depend on |
| --- | --- |
| app | app, entities, di |
| controllers | entities, use cases, repository interfaces, service interfaces |
| use cases | entities, repository interfaces, service interfaces |
| repository and service interfaces | entities |
| entities | entities, Zod |
| infrastructure | entities, repository interfaces, service interfaces |
| di | di, controllers, use cases, interfaces, infrastructure |

ESLint Boundaries enforces those rules. Pages and route handlers call `getInjection`. They do not import use cases, repositories, or infrastructure.

## Entities

Models live in `src/entities/models`. Each model exports a Zod schema and an inferred type. Errors live in `src/entities/errors`. Controllers throw `InputParseError` when request data fails schema validation.

## Current slice

`GET /api/health` resolves `IGetHealthController`. The controller calls `getHealthUseCase`. The use case reads `IClockService` and returns a `Health` model.

## Models

`src/entities/models` currently defines `Health`, `User`, `Service`, `Worker`, `Appointment`, `Session`, `Principal`, `Settings`, `OtpChallenge`, and `Cookie`. `User` is the customer record, including display name and phone. `Worker` owns weekly hours. `Principal` is the request caller context, not a stored row.

## Next booking work

Add repository interfaces, use cases, controllers, and routes for the catalog and booking slices. Keep HTTP and storage out of entities and use cases.
