# Rails by Clear Web

Generate a standalone Next.js booking application with TypeScript and Clean Architecture. The example seeds a two-worker barbershop with 30- and 45-minute services, weekly hours and a business time zone. It stores bookings in memory by default and can persist them in PostgreSQL. A booked appointment can be cancelled or moved until two hours before its start. The current source authenticates local demo identities, scopes customer, worker and administrator access, and includes a browser UI for those roles.

The accepted architectural direction is [module-first Clean Architecture](MODULE_ARCHITECTURE.md): independently testable business modules with explicit dependencies, public contracts and enforceable boundaries. Selective generation and runtime capability settings are planned after the full-stack baseline release; the current generator still copies one template.

## Published package

Use Node.js 24 and npm. The verified public package is still `0.1.0-alpha.2`, the unauthenticated Sprint 6.5 backend. It remains local-only. From an empty directory:

```sh
npx @clearweb/create-rails@0.1.0-alpha.2 my-booking-app
cd my-booking-app
npm run dev
```

That published backend still accepts an unauthenticated booking. Choose a future Tuesday and a start inside working hours; the published README in that package still uses its original example. Do not expose alpha.2 to public traffic.

`@clearweb/create-rails@0.1.0-alpha.2` was published from `5eae156` and verified with a clean registry install. The `alpha` dist-tag currently points at that version. Sprint 7 authentication, the Sprint 8 UI and this checkout are a later full-stack baseline. `0.1.0-alpha.3` is the candidate for that baseline and is not a verified public release until a clean registry install is recorded.

## Authenticated checkout

The generator refuses existing paths, installs dependencies from the generated lockfile, and prints the project path. Choose a name starting with a lowercase letter and containing only lowercase letters, digits and hyphens.

```sh
git clone https://github.com/Clear-Web-IL/rails.git
node rails/create.mjs studio
cd studio
npm run check
npm start
```

Open `http://localhost:3000`, sign in with a local demo token, and follow the generated [booking example](template/README.md). Print a future working slot with `node scripts/example-slot.mjs`, then book that start as `local-dana`. The generated app runs independently of the checkout.

A first booking should take about five minutes on a machine that already has Node.js 24. Most of that time is the dependency install.

## Development

See the [roadmap](ROADMAP.md) for Sprint 8.5 publication of the authenticated full-stack alpha. A verification pilot of this checkout is at `https://rails-sprint8-pilot.vercel.app` with PostgreSQL, migrations and authentication enabled. The seeded tokens are demo credentials, not production secrets. Do not expose the in-memory local process or the published alpha.2 package to public traffic. The temporary pilot database is tracked separately and is not a substitute for a published authenticated generator.

[Architecture](ARCHITECTURE.md) · [Module architecture](MODULE_ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
