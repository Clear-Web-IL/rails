# Website UI conventions

Read [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) before changing presentation. App Router entries in `app/` stay thin and delegate to `src/frontend`. Browser code calls HTTP APIs and does not import `src/composition/container.ts` or module internals.

## Directory ownership

- Shared primitives: `src/frontend/components/{ui,forms,feedback,layout}` imported as `@/frontend/components/...`. `Modal` is the shared dialog primitive. `Tabs` is the shared tab primitive.
- Shared hooks, providers, HTTP helpers, tokens and dictionaries: `src/frontend/{hooks,providers,lib,config,styles,i18n}`.
- Public website views, sections and content: `src/frontend/website`.
- Installed module UI: `src/frontend/features/<module-id>` with `views`, `components`, `hooks`, `api`, `types`, `messages` and `public.ts`.
- Frontend composition: `src/frontend/composition`, which binds installed feature public interfaces from resolved manifests.

Shared UI has no business-feature imports. Cross-feature imports require a declared module dependency and `public.ts`.

## Layouts

- Public website: `app/(site)` with `PublicShell`, header, four-column footer and language switch.
- Customer area: `app/(customer)`.
- Staff and administrator area: `app/(staff)`.
- Each layout uses `.page-shell` so the footer sits at the bottom of the viewport on short pages and below the content on tall pages.

Private layouts send `noindex` metadata. Authorization stays on the server.

## Composition

Module `module.json` files declare UI routes, navigation, files, messages and assets. `composeUi` in `src/core/manifest/graph.mjs` uses the resolved manifests. Generation writes `src/frontend/composition/contributions.ts` and `src/frontend/composition/messages.ts`. Omitted modules contribute no routes, navigation, files or messages. Backend-only generation omits the website shell and `FRONTEND_ARCHITECTURE.md`.

## Content and language

Edit `src/frontend/config/site.ts` for branding, locale, formats, legal copy and public page sections. Brand colors and the font stack become CSS variables on the document. Shared strings live in `src/frontend/i18n/messages`. Website strings live in `src/frontend/website/messages`. Each feature owns `messages/en.json` and `messages/he.json`. `--language he` or a config `site.locale.language` sets the generated default. Visitors can switch language without a reload; Hebrew uses `dir="rtl"`. Service and worker catalog labels come from the stored English and Hebrew names. A missing Hebrew name falls back to the English name. Customer names stay as entered.

## Contact

Set `CONTACT_DELIVERY=memory` or `CONTACT_DELIVERY=log` to enable `POST /api/contact`. When delivery is unset, the form is hidden and the API returns 404. The adapter rate-limits submissions and does not log message bodies.

## Extension checklist

1. Add or change a thin route in `app/` that imports a view or feature `public.ts`.
2. Keep business rules on the backend.
3. Put new module UI in that module's feature folder and export only the public surface.
4. Add English and Hebrew keys with matching placeholders.
5. Run `npm run check` and `npm run test:browser`.
