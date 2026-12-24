# Rails by Clear Web — Roadmap

**Current focus — Sprint 14.5:** Sprint 14 is complete. `@clearweb/create-rails@0.1.0-alpha.9` generates two synthetic branded websites from published profiles. Next: frontend architecture and pilot readiness, then guest booking and identity management (Sprint 14.6), followed by pilot validation with consenting businesses after both release gates.

## Goal

Give developers one reusable template for quickly building and deploying complete business websites with integrated management modules (appointment-based businesses are the initial domain), or backend-only apps, with enforced module-first Clean Architecture and explicit module dependency management. The [product specification](PRODUCT_SPEC.md) separates completed repository behavior from published releases. The [Rails Tasks Board](https://github.com/orgs/Clear-Web-IL/projects/1/views/1) tracks individual acceptance criteria and progress.

## Milestones

| Phase | Sprint | Outcome / acceptance |
| --- | --- | --- |
| Foundation | 1 — Booking backend and generation | Standalone Next.js backend; booking rules testable without server or database; overlapping appointments rejected. |
| Foundation | [2 — Architecture enforcement and AI compatibility](https://github.com/Clear-Web-IL/rails/issues/23) | Generated architecture and agent guidance, enforced boundaries, regression tests and documented evaluation. |
| Foundation | [3 — Developer experience and public alpha](https://github.com/Clear-Web-IL/rails/issues/33) | One npm command generates an app without a Rails clone. |
| Business capabilities | [4 — Persistent scheduling](https://github.com/Clear-Web-IL/rails/issues/34) | PostgreSQL persistence; concurrent overlap prevention; retain memory quick start. |
| Business capabilities | [5 — Services, workers and availability](https://github.com/Clear-Web-IL/rails/issues/52) | Different durations and schedules; valid slots; worker-specific conflicts. |
| Business capabilities | [6 — Cancellation and rescheduling](https://github.com/Clear-Web-IL/rails/issues/53) | Atomic lifecycle changes and cutoff; conflicts preserve existing slots. |
| Alignment | 6.5 — Documentation, planning and backend alpha | Update requirements and agent guidance; expand Sprints 7–8; verify a new public backend alpha with all completed capabilities. |
| Web application | [7 — Staff access and scheduling API](https://github.com/Clear-Web-IL/rails/issues/54) | Server-resolved identity, customer ownership, scoped staff access, staff appointment management, customer appointment/catalog queries and authorized administration APIs. |
| Web application | [8 — Customer booking UI and first deployed demo](https://github.com/Clear-Web-IL/rails/issues/55) | Customers book, view, cancel and reschedule in a browser; staff manage schedules; administrators edit services/hours; secure persistent single-business pilot verified end to end. |
| Release | [8.5 — First authenticated full-stack alpha](https://github.com/Clear-Web-IL/rails/issues/88) | Publish and verify a fresh registry installation of the Sprint 8 application; retain safe demo and persistence evidence. |
| Architecture | [9 — Module-first Clean Architecture](https://github.com/Clear-Web-IL/rails/issues/89) | Extract cohesive business modules; define manifests, contracts, schema ownership and dependency boundaries; preserve all current behavior and regression tests. |
| Generation | [10 — Dependency-aware configurable application generation](https://github.com/Clear-Web-IL/rails/issues/90) | Resolve module dependencies recursively; reject invalid graphs; generate standalone app profiles; keep capabilities within installed modules configurable at runtime; publish and verify the first modular npm alpha. |
| Validation | [11 — Validate module extensibility](https://github.com/Clear-Web-IL/rails/issues/91) | Checkout integrates Customer Management with an explicit Authentication dependency, public contracts and owned profiles; generated independently and with Appointments, without modifying unrelated internals. Not a new published release. |
| Website foundation | [12 — Complete website foundation and UI architecture](https://github.com/Clear-Web-IL/rails/issues/121) | Public pages, responsive accessible design system, SEO and localization; integrated booking, separate customer/admin areas and manifest-driven UI composition; preserve backend-only generation. |
| Production | [13 — Production readiness](https://github.com/Clear-Web-IL/rails/issues/117) | Real authentication and authorization; repeatable deployment, migrations, monitoring, backup/restore and staging smoke tests. |
| Customization | [14 — Business customization](https://github.com/Clear-Web-IL/rails/issues/118) | Brand and configure two distinct complete websites using the shared website foundation without forking the core. |
| Architecture and readiness | [14.5 — Frontend architecture and pilot readiness](https://github.com/Clear-Web-IL/rails/issues/155) | Modular frontend ownership, thin routes, reusable components, localization, enforced boundaries, production contact/content, independent agent extension and a verified published release with synthetic staging. |
| Identity and booking | [14.6 — Guest booking and identity management](https://github.com/Clear-Web-IL/rails/issues/167) | Email/SMS OTP guest access, password-based registered authentication via verified phone or email, upcoming appointment ownership, retention and abuse controls, modular UI and verified generator/staging release. |
| Pilot | [15 — Real-world validation](https://github.com/Clear-Web-IL/rails/issues/119) | Validate complete websites for two consenting businesses from a verified release; measure setup and customization, test operational and agent workflows, and record findings. |

Sprints 1–14, the Sprint 6.5 backend alpha and Sprint 8.5 are complete. `@clearweb/create-rails@0.1.0-alpha.9` is the verified Sprint 14 branded generator, published from `c898d0a` and checked with a clean registry install of `examples/barbershop.json` and `examples/clinic.json`. `@clearweb/create-rails@0.1.0-alpha.6` remains the verified Sprint 13 production-ready modular alpha, published from `982ca8c`. `@clearweb/create-rails@0.1.0-alpha.4` remains the verified Sprint 10 modular alpha, published from `3ff4aca`. `@clearweb/create-rails@0.1.0-alpha.3` remains the verified Sprint 8.5 full-stack alpha, published from `789cdf7`. Sprint 9 is checkout architecture merged in `3e92c78`. The previous `0.1.0-alpha.2` backend remains unauthenticated. Do not equate a closed issue with an independently verified release. The verification pilot is `https://rails-sprint8-pilot.vercel.app` and is not a substitute for the published generator. Demo tokens are not production credentials.

Sprint 9–10 compatibility: generated apps are independent source snapshots. Sprint 9 preserves the authenticated baseline migration history and populated data with append-only migrations, and implements one reusable manifest/graph validator. Sprint 10 reuses that validator and may use a separate fresh-install history for selective generation. No destructive resets, automatic upgrades or in-place module add/remove.

## Sprint 14.6 scope and gate

- Guests can book without an account after verifying a phone number via SMS OTP or an email address via email OTP. A verified guest session can manage only its own upcoming appointments, subject to existing lifecycle rules. No guest history is exposed.
- Registered accounts require a password and either verified phone or email; independently verify any additional login identifier. OTP is for guests and contact verification, not registered sign-in. Internal IDs are immutable; contact identifiers are not identity keys.
- Never associate historical guest appointments with a registered account. Only eligible upcoming bookings may be transferred after explicit ownership verification; never merge by matching contact details alone.
- Authentication owns identity and verification contracts; Appointment Management owns bookings and lifecycle. Guest booking is an installed runtime capability, not a separate module. Keep Customer Management optional.
- Define configurable retention/anonymization, provider adapters, abuse prevention, accessible localized UI, append-only migrations, negative and boundary tests; verify a fresh registry install and synthetic staging before pilot use. Retention duration and OTP/session limits are to be decided before implementation.

## Later direction (not scheduled)

Wider business domains and additional module families remain unscheduled. The module-first design and migration gates are defined in [Module-first Clean Architecture](MODULE_ARCHITECTURE.md). Sprints 9–14 are complete. Sprint 14.5 precedes Sprint 14.6; both block Sprint 15. Sprint 15 requires the verified Sprint 14.6 release and staging evidence; Sprint 16 is a proposed follow-up for pilot findings, scoped after real-world validation. Production readiness is verified from `@clearweb/create-rails@0.1.0-alpha.6`; branded generation is verified from `@clearweb/create-rails@0.1.0-alpha.9`. Keep real customer data out of staging. Sprint 10 registry publication and the durable pilot database remain verified.

## Delivery target

With Node.js ready, aim for a first local booking within five minutes. With hosting accounts ready, aim for a branded demo in one working day per business after the complete website foundation is available. For the pilot, confirm the customer-to-staff journey and lifecycle changes in the deployed environment.
