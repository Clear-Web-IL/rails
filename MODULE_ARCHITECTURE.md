# Module-first Clean Architecture

**Status: Sprint 9 extraction, Sprint 10 selective generation, Sprint 11 Customer Management, Sprint 12 website foundation, Sprint 13 production readiness, Sprint 14 business customization, Sprint 14.5 frontend architecture and Sprint 14.6 guest booking are complete.** The published `0.1.0-alpha.14` package is the verified guest-booking modular alpha. The previous `0.1.0-alpha.11` package remains the Sprint 14.5 frontend-ready modular alpha. The previous `0.1.0-alpha.9` package remains the Sprint 14 branded modular alpha. The previous `0.1.0-alpha.6` package remains the Sprint 13 production-ready modular alpha. The previous `0.1.0-alpha.4` package remains the first modular alpha. Track work in [the roadmap](ROADMAP.md) and [the project board](https://github.com/orgs/Clear-Web-IL/projects/1/views/1).

## Decision and goals

Rails generates one standalone, editable Next.js application: a modular monolith. Business modules are vertical boundaries; each module follows Clean Architecture internally. Module dependency management is a first-class architectural constraint, alongside inward layer dependencies. The generated application must build, run and be maintainable without the generator or its repository. No microservices, per-module databases, separate npm packages or runtime module installation are required.

This checkout extracts Authentication, Customer Management, Worker Management, Service Management and Appointment Management, each with its own layers, public contract, adapters and schema ownership. Composition wires the adapters. The original SQL history, authorization, tests and data remain the preserved baseline. The generator materializes a resolved module graph. The published alpha.4 generator is the Sprint 10 modular release.

## Target structure

```text
app/                              # Next.js entry points and UI shell
src/
  core/                           # minimal technical primitives
  composition/                    # concrete adapter wiring only
  modules/
    authentication/
    customer-management/
    worker-management/
    service-management/
    appointment-management/
      entities/
      application/
        use-cases/
        repositories/             # consumer-owned ports
      infrastructure/             # storage and external adapters
      interface-adapters/
      di/
      tests/
      module.json                  # declarative direct dependencies
      public.ts                    # stable framework-independent contracts
rails.config.json                  # generated selection, resolved graph, release
ARCHITECTURE.md
AGENTS.md
```

Each installed module owns its domain rules, use cases, ports, concrete adapters, DI registrations, public contracts, tests, persistence contributions and applicable routes/UI contributions. Only create layers that are needed. Next.js routes remain in the App Router and delegate to controllers/use cases; browser UI calls the HTTP API. App composition wires concrete adapters and public endpoints, not business decisions. The planned website foundation separates the public website shell from customer and staff/admin layouts. Shared presentation components, design tokens and layout primitives contain no business use cases. Module-owned UI contributions are composed from the same resolved manifests and explicit public contracts as backend contributions. Never import another module’s private UI, application or infrastructure to render a page; use its public contract or HTTP adapter. Omitted modules contribute no routes, navigation, assets or dependencies; backend-only profiles omit the website shell. Core is not a dumping ground for cross-module business logic. Keep business configuration (e.g. time zone) behind an explicit application configuration contract.

## Initial ownership and dependencies

| Module | Owns | Direct required dependencies |
| --- | --- | --- |
| authentication | Identity, credential verification, role and principal contract | Core only |
| customer-management | Customer profiles and authorized profile management | authentication |
| worker-management | Workers, working hours, staff-to-worker assignments, authorized worker management | authentication |
| service-management | Services and durations, authorized catalog edits | authentication |
| appointment-management | Booking, slot availability, appointment lifecycle, booking ownership, schedule queries and appointment-specific policies | authentication, worker-management, service-management |

The graph is directed from consumer to required provider. Authentication must not depend on Worker Management or Appointment Management. Establish the staff scope through Worker Management's declared contract and composition of the authorization context; avoid an authentication/worker dependency cycle. Resolve identities on the server, and enforce resource-specific authorization in the consuming domain/application; never trust client-provided role, owner or scope. Continue hiding another customer's appointment and denying unassigned worker access. Preserve the configured change cutoff for every role, which defaults to 0 minutes, and all booking, conflict and data ownership rules.

Appointment Management uses narrow service-duration, worker-hours and authorization contracts or its own application ports injected with adapters. It cannot import another module's repository implementation or query/write its private tables. Do not move business authorization into the UI or composition root to bypass a boundary.

## Module contracts and graph

A module manifest declares a stable ID and direct required dependencies; optional incompatibilities may be declared explicitly if introduced. Example:

```json
{
  "id": "appointment-management",
  "dependencies": ["authentication", "worker-management", "service-management"]
}
```

Do not manually duplicate transitive dependencies. A registry validates unique IDs, known dependency IDs, cycles (including self-dependency), conflicts and eligibility. Resolve the transitive closure in deterministic topological order (dependencies first, deduplicated); report missing IDs, dependency paths, cycles and incompatibilities. An explicitly excluded required module is an error; interactive selection shows why it is mandatory. Invalid requests fail before the generator writes a destination or installs packages. Resolve the same graph for interactive, CLI flag and config-file inputs. Keep module metadata and selected/resolved IDs in generated `rails.config.json`, together with source release and profile. Avoid a second independent dependency truth in DI or the CLI.

### Architectural enforcement

1. Domain/entities depend only inward on their own pure entities and approved pure primitives/contracts. Application depends on its domain and ports; never on framework, HTTP, ORM, UI or other modules' concrete adapters.
2. Cross-module imports require a declared direct dependency and go through documented public contracts; transitive installation does not grant import permission. Public contracts expose only what a consumer needs, not a barrel re-export of internals. Prefer dependency inversion through consumer-owned ports.
3. UI and HTTP routes delegate; app/composition may wire module DI entry points but cannot bypass private implementations or expose a service locator to use cases. Composition-only infrastructure access must be explicit and limited.
4. Derive the ESLint module list from discovered manifests, verify directory/ID consistency, and enforce layer and module rules with ESLint/static dependency checks and regression fixtures, covering relative/alias imports, type-only exports/imports, re-exports and literal dynamic imports/require. Reject unknown files/paths, declared cycles and observed undeclared edges. Prohibit evasions; reviewers still check semantic rule delegation and nonliteral dynamic behavior.
5. Fail CI for invalid manifests, private cross-module imports, forbidden layers, orphaned generated routes/bindings and missing migration dependencies. Tests must include positive and intentionally invalid cases. Keep framework-independent unit/use-case tests plus HTTP, DB and browser tests.

## Persistence

Keep one PostgreSQL database (and memory adapters for local development), not separate DBs. Modules own their logical tables, repository interfaces, adapters, migration contributions and seed data. The composition root manages the shared connection and lifecycle. Preserve the existing SQL migration history, identifiers, rows, stored durations, half-open overlap rule, per-worker concurrency and atomic cancellation/rescheduling. Do not rewrite applied migration checksums, re-seed over real data, or reset the database to make extraction pass. Move schema code ownership first without physical DB changes. If module-selective fresh migrations need a new baseline/journal, explicitly design and test a separate upgrade path or document that existing generated apps are independent snapshots; never silently apply a fresh baseline to existing data. Verify dependency ordering, clean installs, repeated migrations and populated-database upgrades as applicable.

### Compatibility decisions recorded in Sprint 8.5

Generated applications are independent source snapshots, not centrally upgraded installs. Sprint 9 ([#93](https://github.com/Clear-Web-IL/rails/issues/93), [#96](https://github.com/Clear-Web-IL/rails/issues/96)) preserves the full authenticated baseline's original SQL, journal and checksums, moves logical schema ownership without physical data changes first, and appends any required migrations. Sprint 10 ([#98](https://github.com/Clear-Web-IL/rails/issues/98), [#99](https://github.com/Clear-Web-IL/rails/issues/99)) may generate a separate fresh-install history for module-selective configurations. Never apply that fresh history to a legacy database, reset or silently remove data, auto-upgrade existing apps, or add/remove modules in place. Sprint 9 implements one reusable framework-independent manifest and graph validator. Sprint 10 reuses that validator for recursive selection and resolution and does not introduce a second validator.

## Installation versus runtime configuration

- At generation time, select whole business modules; include all declared dependencies plus the selected app profile (backend-only or full-stack), supported database adapter and languages. Omit unselected module code, routes, navigation, wiring and migration contributions; preserve required project files and a consistent lockfile. The generator must produce standalone source.
- Within an installed module, ship all its implemented capabilities and supporting schema. Booking, availability, cancellation and rescheduling belong to Appointment Management, not separate optional modules. Walk-ins are a planned capability, not currently implemented. Enable/disable supported capabilities and configure policies, hours, language preference, single/multiple workers and business settings at runtime without removing code or tables. Keep existing data and define behavior for existing records when a capability is disabled. Backend use cases validate settings and authorization; UI reflects them but is not the authority.
- Generation-time module selection is not a feature flag. Runtime toggles cannot add missing modules, silently alter the dependency graph, circumvent authorization or trigger schema removal. Module add/remove in existing generated apps is outside the initial CLI scope.

## Incremental migration and completion gates

1. **Sprint 8.5 ([#88](https://github.com/Clear-Web-IL/rails/issues/88)) — baseline:** release and verify current full-stack alpha from a clean registry install. Record full CI, memory/PostgreSQL, browser and denial evidence. Keep local credentials clearly non-production. The temporary pilot database was replaced before relying on those credentials.
2. **Sprint 9 ([#89](https://github.com/Clear-Web-IL/rails/issues/89)) — architecture:** document the manifest contract and graph; establish failing boundary fixtures; extract Authentication, Worker Management, Service Management and then Appointment Management in dependency order. Split the combined DI and catalog ports; preserve API behavior, authorization and data. Split schema ownership and test migration continuity. Update the root and generated docs as paths change. Every extraction must compile and pass relevant tests; the final full generated app must pass all prior tests plus forbidden import/graph cases. No wizard or business feature expansion.
3. **Sprint 10 ([#90](https://github.com/Clear-Web-IL/rails/issues/90)) — selective generation:** integrate the existing resolver with manifest discovery, deterministic composition, CLI inputs and runtime capability settings. Publish and verify a new immutable modular npm alpha. Test minimal/auth-only, auto-resolved appointment, backend-only and full-stack combinations, missing/cyclic/conflicting modules, route/file collisions, fresh migrations, clean packed/registry install and overwrite protection. A configuration is supported only if it builds, runs and passes applicable tests. `@clearweb/create-rails@0.1.0-alpha.4` is that verified release.
4. **Sprint 11 ([#91](https://github.com/Clear-Web-IL/rails/issues/91)) — validate extensibility:** Customer Management owns customer profiles and declares Authentication without duplicating identity or requiring Appointments. This checkout generates it independently with its dependency closure and alongside Appointments. The extension exercise is recorded in `eval/sprint-11`. Appointment Management private files were not modified. This is checkout evidence, not a new published release.
5. **Sprint 12 ([#121](https://github.com/Clear-Web-IL/rails/issues/121)) — complete website foundation:** this checkout adds public pages, a responsive accessible design system, SEO, localization and separate public/customer/admin layouts; `composeUi` uses the resolved manifests. Website variants and backend-only generation are verified in the checkout. This is not a new published release.
6. **Sprint 13 ([#117](https://github.com/Clear-Web-IL/rails/issues/117)) — production readiness:** this checkout adds email-and-password accounts, hashed sessions, recovery, health checks, structured logs, backup/restore scripts and operational runbooks. Published and verified in `@clearweb/create-rails@0.1.0-alpha.6`, including staging smoke.

7. **Sprint 14 ([#118](https://github.com/Clear-Web-IL/rails/issues/118)) — business customization:** two synthetic branded profiles are verified from the published `@clearweb/create-rails@0.1.0-alpha.9` generator.
8. **Sprint 14.5 ([#155](https://github.com/Clear-Web-IL/rails/issues/155)) — frontend architecture and pilot readiness:** preserve the backend and HTTP contracts. Thin App Router routes/layouts, a frontend area with shared primitives, layouts, theme, content and infrastructure, and feature folders keyed by installed module IDs are implemented. Shared presentation does not depend on private business features or server composition; feature code depends only on shared UI and its declared module contracts. Existing manifest discovery and `composeUi` compose the actual files, assets and messages. English/Hebrew message dictionaries and shared versus module-owned namespaces are type-checked. Boundaries are enforced with static tests and ESLint. Published and verified in `@clearweb/create-rails@0.1.0-alpha.11`, including synthetic staging. See #156–#165.
9. **Sprint 14.6 ([#167](https://github.com/Clear-Web-IL/rails/issues/167)) — guest booking and identity management:** verified email or phone identifiers, guest OTP sessions, upcoming-appointment scope and explicit transfer. Published and verified in `@clearweb/create-rails@0.1.0-alpha.14`, including synthetic staging.
10. **Sprint 14.7 ([#179](https://github.com/Clear-Web-IL/rails/issues/179)) — validation, error handling and UX reliability:** this checkout standardizes module-owned error codes, one HTTP mapper and localized fallbacks. Publication and synthetic staging remain the release gate.
11. **Sprint 15 ([#119](https://github.com/Clear-Web-IL/rails/issues/119)) — real-world validation:** starts after Sprint 14.7; validate two consenting businesses from a verified release and record observed results.

Maintain existing one-command experience, no overwrite guarantee, injected clock, scoped permissions, atomic write semantics, memory and PostgreSQL adapters, and the existing test matrix throughout. Do not mark a sprint complete without evidence on its issue. Do not describe the modular architecture as implemented until the tests and generated output demonstrate it.
