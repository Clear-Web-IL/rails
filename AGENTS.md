# Working on Rails

Read PRODUCT_SPEC.md, ARCHITECTURE.md and ROADMAP.md before editing. Work from the assigned sprint issue and distinguish completed baseline behavior from planned requirements. Work in template/ for changes that must reach generated applications. Keep create.mjs independent of application code.

- Follow the booking flow for new operations. Keep rules in entities, ports in application and concrete bindings in di.
- Preserve the dependency checks. Add a failing regression test before changing a rule.
- Run npm ci and npm run check inside template/. For generator changes also run npm run pack:check, create a project outside the checkout, run its documented checks and verify that rerunning generation preserves all files.
- Report which checks ran and any unverified behavior. Authentication, the browser UI and a verified authenticated pilot live in this repository. Do not expose the unauthenticated baseline publicly. Implement identity resolution in an adapter, authorization in application/domain rules, and UI through HTTP adapters that call controllers/use cases; retain the dependency checks and add negative permission tests.
- For each issue, record the evidence for its acceptance criteria before closing it. Update the product spec, root and generated documentation and roadmap when a delivered capability changes. Do not claim a release until a clean install of the published version is verified.
