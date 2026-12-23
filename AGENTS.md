# Working on Rails

Read PRODUCT_SPEC.md, ARCHITECTURE.md, MODULE_ARCHITECTURE.md and ROADMAP.md before editing. Work from the assigned sprint issue and distinguish completed baseline behavior from planned requirements. Work in template/ for changes that must reach generated applications. Keep create.mjs independent of application code.

- Follow the booking flow for new operations. Keep rules in module entities, ports in module application and concrete bindings in composition.
- Preserve the dependency checks. Add a failing regression test before changing a rule.
- Run npm ci and npm run check inside template/. For generator changes also run npm run pack:check, create a project outside the checkout, run its documented checks and verify that rerunning generation preserves all files.
- Report which checks ran and any unverified behavior. Authentication, the browser UI and a verified authenticated pilot live in this repository. Do not expose the unauthenticated baseline publicly. Implement identity resolution in an adapter, authorization in application/domain rules, and UI through HTTP adapters that call controllers/use cases; retain the dependency checks and add negative permission tests.
- For each issue, record the evidence for its acceptance criteria before closing it. Update the product spec, root and generated documentation and roadmap when a delivered capability changes. Do not claim a release until a clean install of the published version is verified.

## Module migration work (Sprints 9–11)

- Follow [Module-first Clean Architecture](MODULE_ARCHITECTURE.md). Preserve the full Sprint 8 behavior and existing layer checks. Sprint 9 extraction is complete. Sprint 10 selective generation is published as `@clearweb/create-rails@0.1.0-alpha.4` and verified from a clean registry install. This checkout adds Sprint 11 Customer Management. Do not claim a later modular release until a clean registry install of that version is verified.
- Each module owns its entities, use cases, ports, adapters, tests, persistence and DI; declare direct dependencies in its manifest and use only public contracts across boundaries. Keep core technical and composition limited to wiring; no reverse imports or hidden dependencies. Missing, cyclic and undeclared dependencies must fail CI; add negative fixtures alongside valid cases.
- Preserve SQL migration history, prior data, atomic booking and authorization semantics. Module selection is generation-time; capability settings are validated server-side at runtime without dropping code or data. Do not expand business scope during the extraction.
- Update generated AGENTS.md and ARCHITECTURE.md as actual paths change, with the same enforced rules. Keep generated guidance accurate to the extracted module paths. Do not claim publication based on this plan alone.
- Generated applications are independent source snapshots. Sprint 9 preserves the full authenticated baseline's original SQL migration history and populated data with append-only migrations. Sprint 10 may generate a separate fresh-install history for module-selective apps; never apply that history to a legacy database, reset data, auto-upgrade, or add/remove modules in an existing generated app.
- Sprint 9 implements one reusable framework-independent manifest and graph validator. Sprint 10 reuses that validator for recursive selection and resolution. Do not introduce a second validator or duplicated dependency metadata.
