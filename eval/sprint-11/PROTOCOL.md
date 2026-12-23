# Sprint 11 extensibility exercise

This protocol records how Customer Management was added to the modular checkout. Experiment apps stay outside `template/`.

## Goal

Add one independent business module that declares Authentication, owns customer profiles, and generates without Appointment Management. Then generate it alongside Appointments. Do not modify unrelated module internals.

## Inputs

| Item | Value |
| --- | --- |
| Branch | `sprint-11-customers` |
| Base | `e49784f` |
| Generator | checkout `create.mjs` |
| Published package | `@clearweb/create-rails@0.1.0-alpha.4` remains the verified release |

## Procedure

1. Define `src/modules/customer-management/module.json` with dependency `authentication`.
2. Implement entities, use cases, ports, adapters, public contracts, DI, routes, UI and append-only migrations.
3. Wire composition and generator selection. Reuse `validateManifests` and `resolveSelection`.
4. Generate outside the checkout:
   - `--modules customer-management`
   - `--modules appointment-management`
   - `--modules customer-management,appointment-management`
   - default full-stack
5. Run each generated app's `npm run check`. For the customer-only app, also migrate twice on a fresh database and run `npm run test:db`.
6. Confirm a second generation at an existing path leaves files unchanged.
7. Record files changed outside Customer Management, generator/composition wiring, tests and docs.

## Scorecard

- Customer Management depends only on Authentication.
- Profiles are distinct from login identity and appointment ownership.
- Customer-only generation resolves `authentication`, `customer-management`.
- Appointment-only generation omits Customer Management.
- Combined generation includes both modules and their closures.
- Positive and negative authorization tests pass.
- Unrelated private module files stay unchanged.
