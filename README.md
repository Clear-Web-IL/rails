# Rails by Clear Web

Generate a standalone Next.js booking backend with TypeScript and Clean Architecture. The example supports one worker and 30-minute appointments. It stores bookings in memory by default and can persist them in PostgreSQL.

## Quick start

Use Node.js 24 and npm. From an empty directory run:

```sh
npx @clearweb/create-rails@alpha my-booking-app
cd my-booking-app
npm run dev
```

The generator refuses existing paths, installs dependencies from the generated lockfile, and prints the project path. Choose a name starting with a lowercase letter and containing only lowercase letters, digits and hyphens.

In a second terminal, create the first appointment.

```bash
curl -i http://localhost:3000/api/appointments -H 'Content-Type: application/json' -d '{"start":"2027-01-05T10:00:00Z"}'
```

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -ContentType application/json -Body '{"start":"2027-01-05T10:00:00Z"}'
```

Expect 201 with an ID and an end time 30 minutes later. Repeating the request returns 409. Restarting the default process clears the in-memory schedule. The generated README explains how to persist bookings in PostgreSQL.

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

[Architecture](ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
