# Business customization

Generate a branded website from a JSON profile. Modules stay selected at generation time. Runtime capability settings stay authorized server configuration.

From a clean install of the verified package:

```sh
npm install @clearweb/create-rails@0.1.0-alpha.14
npx create-rails clinic --config node_modules/@clearweb/create-rails/examples/clinic.json
```

From this checkout:

```sh
node create.mjs clinic --config examples/clinic.json
```

The config file may set `modules`, `profile`, `database`, `language`, `timeZone` and `site`. `site` holds the business name, brand colors, font, local logo path, locale, date formats, contact details, English/Hebrew copy, legal text and optional home sections. Invalid colors, empty names, remote logos or unsupported locales fail before a destination is written.

Two synthetic profiles ship with the package:

- `examples/barbershop.json`
- `examples/clinic.json`

`@clearweb/create-rails@0.1.0-alpha.14` was published from `2b37500`. A clean registry install generated both profiles. Each app passed install, architecture, build and booking smoke. The barbershop app passed its 27 browser tests. The clinic app starts in Hebrew. Sixteen of its browser tests passed. Eleven failed because the generated suite still expects English default copy and the default barbershop contact details. Clinic public, customer booking, guest OTP and administrator schedule and customer pages were verified in the browser. Synthetic staging for this generator is at `https://rails-sprint14-6-staging.vercel.app`.

Edit `src/frontend/config/site.ts` after generation to change branding without forking shared UI components. Backend-only generation omits the website shell.

These profiles are synthetic examples, not real business pilots. Deploy each generated app with its own `DATABASE_URL` and secrets. See `PRODUCTION.md` in the generated project.
