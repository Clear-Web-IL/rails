# Website UI conventions

Presentation lives in `app/` and calls HTTP APIs. Browser pages do not import `src/composition/container.ts` or module internals. API routes import composition as `@/src/...` and local helpers as `@/api/...`.

## Tokens and primitives

Design tokens are CSS variables in `app/globals.css`. Shared primitives live in `app/_ui/primitives.tsx` and are imported as `@/ui/primitives`. Keep business rules out of these files. Shared browser helpers such as the HTTP client, formatting, catalog labels and composed routes live in `app/_utils` and are imported as `@/utils/...`. Branding and copy live in `app/_content` and are imported as `@/content/...`.

## Layouts

- Public website: `app/(site)` with header, a four-column footer and language switch. The footer legal column links to `/privacy-policy`, `/accessibility-statement` and `/terms-of-use`.
- Customer area: `app/(customer)`.
- Staff and administrator area: `app/(staff)`.
- Shared presentation lives in `app/_ui` and is imported as `@/ui/...`. The customer and staff shell composes `AppHeader`, `AppNav`, `Brand`, `LanguageSwitch`, `SessionActions`, `AppMain` and `SiteFooter`, each in its own file. Branding and copy live in `app/_content` and are imported as `@/content/...`. Browser helpers live in `app/_utils` and are imported as `@/utils/...`. `_ui`, `_content` and `_utils` are private App Router directories.
- Each layout uses `.page-shell` so the footer sits at the bottom of the viewport on short pages and below the content on tall pages.

Private layouts send `noindex` metadata. Authorization stays on the server. The contact page includes a demo form that validates locally and does not send or store the message.

## Composition

Module `module.json` files declare UI routes and navigation. `composeUi` in `src/core/manifest/graph.mjs` uses the resolved manifests. Generation writes `app/_utils/contributions.ts`. Omitted modules contribute no routes or navigation. Backend-only generation omits the website shell.

## Content and language

Edit `app/_content/site.ts` for branding, locale, formats and public copy. Brand colors become CSS variables on the document. English and Hebrew strings live in `app/_content/messages.ts`. `--language he` or a config `site.locale.language` sets the generated default. Visitors can switch language without a reload; Hebrew uses `dir="rtl"`. Service and worker catalog labels come from the stored English and Hebrew names. A missing Hebrew name falls back to the English name. Customer names stay as entered. Booking and rescheduling date pickers start at today in the business time zone. Staff Move uses the same date picker so a worker or administrator can choose another day. Staff schedules may still open past dates. Clearing a date removes the previous slots, schedule rows and open move panel. After the configured change cutoff, cancel, reschedule and move actions are hidden and the page explains why.
