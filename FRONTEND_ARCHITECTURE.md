# Frontend Architecture

**Status: mandatory target for Sprint 14.5 and all subsequent full-stack Rails applications.** Existing source must be migrated and verified before the sprint closes; this document is not evidence that the migration or release is complete. Developers and AI agents must follow these rules. The backend rules in MODULE_ARCHITECTURE.md remain in force. Generated full-stack apps must include this specification as FRONTEND_ARCHITECTURE.md; AGENTS.md must require reading and following it. Backend-only apps omit the frontend and its guidance.

## 1. Principles

- Organize frontend features by business responsibility; each feature corresponds to an installed backend business module.
- Separate presentation, state management and API communication. Keep App Router entries thin.
- Reuse shared UI without business dependencies; use the existing manifest dependency graph.
- Keep business rules and authorization on the backend. Do not expose private data or server secrets to the browser.

## 2. Directory structure

```text
app/
  (site)/
  (customer)/
  (staff)/
  api/
  layout.tsx
  globals.css
src/
  core/
  composition/
  modules/                         # Backend business modules
  frontend/
    components/
      ui/
      forms/
      feedback/
      layout/
    features/
      authentication/
      appointment-management/
      customer-management/
      service-management/
      worker-management/
    website/
      views/
      components/
      sections/
      content/
      messages/
        en.json
        he.json
    hooks/
    providers/
    lib/
    config/
    styles/
    i18n/
      messages/
        en.json
        he.json
      config.ts
    composition/
```

Directories are created only when needed; do not generate empty layers. Routes, route layouts, metadata and HTTP endpoints remain in app/. General website content and public pages belong to website/, not to unrelated business modules. Optional module-specific public content is contributed via feature public contracts and the manifest composition.

## 3. Feature structure

```text
features/appointment-management/
  components/
    AppointmentCard.tsx
    BookingForm.tsx
    AvailabilityCalendar.tsx
  hooks/
    useAppointments.ts
    useAvailability.ts
  api/
    appointments.api.ts
  views/
    BookingView.tsx
    AppointmentsView.tsx
  types/
  messages/
    en.json
    he.json
  tests/
  public.ts
```

Views compose feature components and state. Components handle presentation and local interaction; hooks manage reusable state and coordination; API clients communicate via HTTP; types describe UI/API contracts. The feature public.ts exports only supported consumer-facing views, components or contracts, not all internals. Never implement backend domain rules in frontend features.

## 4. Allowed dependencies

| Consumer | Allowed dependencies |
| --- | --- |
| Next.js pages/layouts | Frontend feature public interfaces, website views, shared components, frontend composition |
| Feature views/components | Own feature, shared UI/hooks, independently declared direct dependency public UI contracts |
| Feature hooks | Own feature, shared hooks, API clients and declared public contracts |
| Feature API clients | Shared HTTP client, own types, framework-independent public API contracts |
| Shared components/hooks/providers/lib | Shared technical UI, i18n, config, styles and utilities only; no private or business feature imports |
| Website views/sections | Website internals, shared presentation, installed feature public interfaces through composition where optional |
| Frontend composition | Installed feature and website public interfaces; technical composition only |

Cross-feature imports require a direct dependency declared in the existing module manifest and must use public.ts. Transitive installation does not grant import permission. Frontend code may use explicitly browser-safe API types, but must never import backend repositories, use cases, database adapters or server composition internals. No reverse backend-to-frontend imports. Optional module dependencies must not be hidden in shared layout, provider or website imports. Frontend composition may bind public contributions from resolved manifests; it must not implement business decisions.

## 5. Component ownership

| Component | Location |
| --- | --- |
| Button | components/ui/ |
| DatePicker | components/forms/ |
| LoadingSpinner | components/feedback/ |
| Header | components/layout/ |
| AppointmentCard | features/appointment-management/components/ |
| SignInForm | features/authentication/components/ |
| HeroSection | website/sections/ |

A component does not become shared merely because it is used twice; ownership follows responsibility. Prefer clear cohesive component files to monolithic page components; avoid empty abstractions and unnecessary wrappers.

## 6. Next.js routes

Example: app/(site)/about/page.tsx

```tsx
import { AboutView } from "@/frontend/website/views/AboutView";

export default function AboutPage() {
  return <AboutView />;
}
```

Example: src/frontend/website/views/AboutView.tsx

```tsx
import { AboutHero } from "../sections/AboutHero";
import { OurStory } from "../sections/OurStory";
import { OurValues } from "../sections/OurValues";
import { ContactCTA } from "../sections/ContactCTA";

export function AboutView() {
  return (
    <>
      <AboutHero />
      <OurStory />
      <OurValues />
      <ContactCTA />
    </>
  );
}
```

Business pages delegate to their feature public interfaces (example: BookingView). Pages/layouts may configure routing and metadata, but must not hold complex state, business logic or database access. Use Server Components where appropriate; mark client boundaries only where necessary. Client-side visibility is not authorization; every protected request must be authorized on the server.

## 7. Localization

- Separate message files per language and namespace: shared i18n/messages, website/messages, and each feature's messages.
- No hardcoded user-facing UI strings. Business-supplied localized copy belongs to validated content/configuration rather than UI components.
- Enforce matching keys and placeholders and type-safe lookups; preserve runtime switching, locale formatting and RTL/LTR. Omitted modules contribute no messages.

## 8. Styling and design system

Centralize tokens, typography, colors, spacing and breakpoints. Use accessible reusable UI primitives and component-scoped styles; reserve globals for resets/tokens. Branding is configurable through validated business profiles. Avoid duplicated styles and profile-specific forks. Support responsive layouts, keyboard navigation, focus, contrast and RTL.

## 9. Module composition

Use the existing resolved module manifests and composeUi; no independent UI dependency graph. Omitted modules contribute no features, routes, navigation, messages, assets or exclusive dependencies. Runtime capability settings change behavior, not the installed structure. Backend-only generation omits frontend implementation and frontend-only dependencies. Generated applications are standalone source snapshots; no runtime module installation.

## 10. Architectural enforcement

ESLint/static dependency tests and CI must reject undeclared cross-feature imports, private cross-feature imports, business dependencies in shared layers, frontend imports of server internals, backend imports of frontend, invalid composition and inconsistent translation keys/placeholders. Include positive and negative fixtures and verify representative full-stack profiles, omitted modules and backend-only generation. Verify that every full-stack generated app carries this specification and mandatory AGENTS.md guidance. Review semantic ownership and business rules even where static checks cannot prove them.

## 11. Definition of done

All new or migrated frontend features must show correct file ownership and allowed dependencies, localized accessible responsive presentation, loading/empty/success/error states where relevant, automated architecture and behavior tests, and compatibility with selective generation. Verify a thin public route such as AboutView and an independent module feature change without touching unrelated internals. The Sprint 14.5 release gate requires the actual files, generated documentation, ESLint/CI enforcement and passing evidence; do not mark a requirement complete merely because this specification exists. No application code change is implied by adoption of this document.
