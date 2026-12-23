# Business customization

Generate a branded website from a JSON profile. Modules stay selected at generation time. Runtime capability settings stay authorized server configuration.

```sh
node create.mjs clinic --config examples/clinic.json
```

The published `0.1.0-alpha.6` generator does not yet include these profiles. Use this checkout until a later release is verified.

The config file may set `modules`, `profile`, `database`, `language`, `timeZone` and `site`. `site` holds the business name, brand colors, locale, date formats, contact details and English/Hebrew copy. Invalid colors, empty names or unsupported locales fail before a destination is written.

Two synthetic profiles ship with this repository:

- `examples/barbershop.json`
- `examples/clinic.json`

Edit `app/_content/site.ts` after generation to change branding without forking shared UI components. Backend-only generation omits the website shell.

These profiles are synthetic examples, not real business pilots. Deploy each generated app with its own `DATABASE_URL` and secrets. See `PRODUCTION.md` in the generated project.
