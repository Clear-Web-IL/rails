# Rails by Clear Web

Generate a standalone Next.js booking application with TypeScript and Clean Architecture. The example seeds a two-worker barbershop with 30- and 45-minute services, weekly hours and a business time zone. It stores bookings in memory by default and can persist them in PostgreSQL. A booked appointment can be cancelled or moved until two hours before its start. The current source authenticates local demo identities, scopes customer, worker and administrator access, and includes a browser UI for those roles.

The accepted architectural direction is [module-first Clean Architecture](MODULE_ARCHITECTURE.md): independently testable business modules with explicit dependencies, public contracts and enforceable boundaries. Selective generation and runtime capability settings are planned after the full-stack baseline release; the current generator still copies one template.

## Quick start

Use Node.js 24 and npm. The verified public package is 0.1.0-alpha.2 and remains the unauthenticated Sprint 6.5 backend. Sprint 7 authentication and the Sprint 8 UI are in this repository and are not that published package. From an empty directory run:

```sh
npx @clearweb/create-rails@0.1.0-alpha.2 my-booking-app
cd my-booking-app
npm run dev
```

The generator refuses existing paths, installs dependencies from the generated lockfile, and prints the project path. Choose a name starting with a lowercase letter and containing only lowercase letters, digits and hyphens.

In a second terminal, create the first appointment.

The published alpha.2 package still accepts the unauthenticated booking below. A project generated from this checkout requires `Authorization: Bearer local-dana`.

```bash
curl -i http://localhost:3000/api/appointments -H 'Content-Type: application/json' -d '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
```

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -ContentType application/json -Body '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
```

Expect 201 with an ID and an end time 30 minutes later. Repeating the request for the same worker returns 409. The other worker can still take 10:00. Restarting the default process clears the in-memory schedule. The generated README explains the browser UI, authentication, availability, cancellation, rescheduling and how to persist bookings in PostgreSQL.

A first booking should take about five minutes on a machine that already has Node.js 24. Most of that time is the dependency install.

## Create a project from a clone

```sh
git clone https://github.com/Clear-Web-IL/rails.git
node rails/create.mjs studio
cd studio
npm run check
npm start
```

The generated app runs independently of the checkout. Follow the [booking example](template/README.md) for the authenticated request, browser sign-in and response rules.

## Development

See the roadmap for Sprint 7 authenticated access and Sprint 8 browser UI. A verification pilot of this checkout is at `https://rails-sprint8-pilot.vercel.app` with PostgreSQL, migrations and authentication enabled. Do not expose the in-memory local process or the published alpha.2 package to public traffic. `@clearweb/create-rails@0.1.0-alpha.2` was published from `5eae156` and verified with a clean registry install: generated checks, booking, availability, cancellation, rescheduling, and PostgreSQL persistence. The `alpha` dist-tag points at that version. Sprint 7 and Sprint 8 are not a new published release.

[Architecture](ARCHITECTURE.md) · [Module architecture](MODULE_ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
