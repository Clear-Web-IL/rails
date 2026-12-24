# Rails by Clear Web

Generate a standalone Next.js booking application with TypeScript and Clean Architecture. The example seeds a two-worker barbershop with 30- and 45-minute services, weekly hours and a business time zone. It stores bookings in memory by default and can persist them in PostgreSQL. A booked appointment can be cancelled or moved until the configured change cutoff, which defaults to the start time. The current source authenticates email-and-password accounts, keeps local demo tokens for development, scopes customer, worker and administrator access, and includes a browser UI for those roles.

This checkout extracts the authenticated template into [module-first Clean Architecture](MODULE_ARCHITECTURE.md): independently testable business modules with explicit dependencies, public contracts and enforceable boundaries. The generator resolves module selection and records runtime capability settings.

## Published package

Use Node.js 24 and npm. The verified public package is `0.1.0-alpha.14`. From an empty directory:

```sh
npx @clearweb/create-rails@0.1.0-alpha.14 my-booking-app
cd my-booking-app
npm start
```

Open `http://localhost:3000`, sign in with a local demo token, and follow the generated README. Print a future working slot with `node scripts/example-slot.mjs`, then book that start as `local-dana`. Demo tokens are not production credentials. Do not expose the in-memory process to public traffic.

`@clearweb/create-rails@0.1.0-alpha.14` was published from `2b37500` and verified with a clean registry install of `examples/barbershop.json`, `examples/clinic.json`, customer-only, appointment-only and backend-only generation. Each generated app passed install, architecture and build. The barbershop, customer-only and appointment-only apps passed their browser tests. The clinic app starts in Hebrew; its generated suite still expects English default copy, and clinic public, customer and administrator pages were verified in the browser. Synthetic staging is at `https://rails-sprint14-6-staging.vercel.app`. The `alpha` dist-tag currently points at that version. The previous `0.1.0-alpha.11` package remains the Sprint 14.5 frontend-ready generator, published from `1602228`. The previous `0.1.0-alpha.9` package remains the Sprint 14 branded generator, published from `c898d0a`. The previous `0.1.0-alpha.6` package remains the Sprint 13 production-ready modular alpha, published from `982ca8c`. The previous `0.1.0-alpha.4` package remains the Sprint 10 modular alpha. The previous `0.1.0-alpha.3` package remains the Sprint 8.5 layered full-stack alpha. The previous `0.1.0-alpha.2` package remains the unauthenticated Sprint 6.5 backend and still accepts an unauthenticated booking.

## Authenticated checkout

The generator refuses existing paths, installs dependencies from the generated lockfile, and prints the project path. Choose a name starting with a lowercase letter and containing only lowercase letters, digits and hyphens.

```sh
git clone https://github.com/Clear-Web-IL/rails.git
node rails/create.mjs studio
cd studio
npm run check
npm start
```

The default command still generates the full-stack website. The generator also accepts `--modules authentication`, `--modules customer-management`, `--modules none`, `--modules appointment-management`, `--profile backend`, `--database memory|postgres`, `--language en|he`, `--time-zone Area/City`, `--config file` and `--interactive`. Selecting Appointment Management adds its required modules. Selecting Customer Management adds Authentication only. Invalid graphs fail before a destination is created. The published `0.1.0-alpha.14` package includes Customer Management, the Sprint 12 website, Sprint 13 production identity, Sprint 14 branded profiles, the Sprint 14.5 frontend architecture and Sprint 14.6 guest booking. See [Customization](CUSTOMIZE.md).

Open `http://localhost:3000` for the public website, sign in with email and password or a local demo token, and follow the generated [booking example](template/README.md). Print a future working slot with `node scripts/example-slot.mjs`, then book that start as `local-dana`. The generated app runs independently of the checkout.

A first booking should take about five minutes on a machine that already has Node.js 24. Most of that time is the dependency install.

## Development

See the [roadmap](ROADMAP.md) for release status. A verification pilot of this checkout is at `https://rails-sprint8-pilot.vercel.app` with PostgreSQL, migrations and authentication enabled. Staging for the published `0.1.0-alpha.6` generator is at `https://rails-sprint13-staging.vercel.app`. Staging for the published `0.1.0-alpha.11` generator is at `https://rails-sprint14-5-staging.vercel.app`. Staging for the published `0.1.0-alpha.14` generator is at `https://rails-sprint14-6-staging.vercel.app`. The seeded tokens are demo credentials, not production secrets. Do not expose the in-memory local process to public traffic. The published package is `0.1.0-alpha.14`.

[Architecture](ARCHITECTURE.md) · [Module architecture](MODULE_ARCHITECTURE.md) · [Product specification](PRODUCT_SPEC.md) · [Roadmap](ROADMAP.md) · [Customization](CUSTOMIZE.md) · [Contributing](CONTRIBUTING.md)

Licensed under [Apache 2.0](LICENSE).
