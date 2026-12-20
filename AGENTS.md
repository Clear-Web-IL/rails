# Working on Rails

Read PRODUCT_SPEC.md and ARCHITECTURE.md before editing. Work in template/ for changes that must reach generated applications. Keep create.mjs independent of application code.

- Follow the booking flow for new operations. Keep rules in entities, ports in application and concrete bindings in di.
- Preserve the dependency checks. Add a failing regression test before changing a rule.
- Run npm ci and npm run check inside template/. For generator changes also run npm run pack:check, create a project outside the checkout, run its documented checks and verify that rerunning generation preserves all files.
- Report which checks ran and any unverified behavior. Keep UI, authentication and hosted dependencies outside this MVP.
