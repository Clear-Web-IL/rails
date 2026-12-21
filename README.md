# Rails by Clear Web

Generate a standalone Next.js booking backend with TypeScript and Clean Architecture. The example seeds a two-worker barbershop with 30- and 45-minute services, weekly hours and a business time zone. It stores bookings in memory by default and can persist them in PostgreSQL. A booked appointment can be cancelled or moved until two hours before its start.

## Quick start

Use Node.js 24 and npm. The Sprints 1–6 backend is local-only (no authentication). These examples target 0.1.0-alpha.2, the backend release candidate; until it is published, use the clone instructions below to run current source. From an empty directory, after publication, run:

```sh
npx @clearweb/create-rails@0.1.0-alpha.2 my-booking-app
cd my-booking-app
npm run dev
```

The generator refuses existing paths, installs dependencies from the generated lockfile, and prints the project path. Choose a name starting with a lowercase letter and containing only lowercase letters, digits and hyphens.

In a second terminal, create the first appointment.

```bash
curl -i http://localhost:3000/api/appointments -H 'Content-Type: application/json' -d '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
```

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -ContentType application/json -Body '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
```

Expect 201 with an ID and an end time 30 minutes later. Repeating the request for the same worker returns 409. The other worker can still take 10:00. Restarting the default process clears the in-memory schedule. The generated README explains availability, cancellation, rescheduling and how to persist bookings in PostgreSQL.

A first booking should take about five minutes on a machine that already has Node.js 24. Most of that time is the dependency install.

## Create a project from a clone

```sh
git clone https://github.com/Clear-Web-IL/rails.git
node rails/create.mjs studio
cd studio
npm run check
npm start
```

The generated app runs independently of the checkout. Follow the [booking example](template/README.md) for the full request and response rules.

## Development

See the roadmap for planned authenticated access (Sprint 7) and the web application/pilot (Sprint 8). Do not expose this local backend to public traffic. Published versions are verified separately from changes on main; release notes/checks must record a clean install and booking, availability, cancellation and rescheduling.

[Architecture](ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
