# Working on this application

This directory is a standalone booking backend. Read [ARCHITECTURE.md](ARCHITECTURE.md) before editing. Paths below are relative to this project.

## Setup and checks

Use Node.js 24 and npm. Dependencies are installed during generation. From this directory run `npm run check` to type-check, test, lint and build. Run `npm run dev` for development or `npm start` for the built API. If `node_modules` is missing, run `npm ci` first.

Before handing off changes, run `npm run check` again. Follow the booking request in [README.md](README.md) when you need to exercise the API. Keep the default app runnable without Docker. When `DATABASE_URL` is set, run `npm run db:migrate` and `npm run test:db` as well.

## Booking flow

`POST /api/appointments`, `GET /api/availability`, `POST /api/appointments/:id/cancel` and `PATCH /api/appointments/:id` are traced in [ARCHITECTURE.md](ARCHITECTURE.md). The interval, overlap, weekly hours, available slots and change cutoff live in `src/entities/models`. The booking use case in `src/application/use-cases/appointments/book-appointment.use-case.ts` must call the domain interval with the service duration instead of repeating that duration. The availability use case must call the domain slot finder instead of rebuilding the grid. Cancellation and rescheduling must call the domain cutoff with the injected clock.

## Adding a feature

Follow the checklist in [ARCHITECTURE.md](ARCHITECTURE.md#adding-a-feature). Keep business rules in entities, ports in application and concrete bindings in `di`. Cover domain decisions without a server, cover use-case coordination with a test repository, and cover HTTP mapping through the route.

## Dependency rules

Respect the import table in [ARCHITECTURE.md](ARCHITECTURE.md). Domain and application modules import only local domain and application files. Controllers must not import Next.js, React or other framework packages. Domain and application code must not use HTTP `Request` or `Response`. Preserve the ESLint checks. Add a failing regression test before changing a rule.

The current generated backend is unauthenticated and local-only. When implementing authenticated access or UI, follow the planned requirements in ARCHITECTURE.md: authenticate at entry adapters, enforce authorization in application/domain rules, use the existing lifecycle and catalog use cases, and keep UI and auth framework dependencies out of core code. Preserve the in-memory local quick start; require persistent storage and verified authorization for public deployments. Add negative permission tests as well as browser tests for UI changes. Do not claim planned features already exist.
