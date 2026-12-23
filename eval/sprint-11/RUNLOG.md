# Sprint 11 run log

Date: 2026-12-23. Agent: Cursor Grok 4.7. Checkout branch `sprint-11-customers` from `e49784f`.

## What was added

Customer Management lives in `template/src/modules/customer-management`. It declares `authentication`, stores `customers` rows keyed by identity id, and exposes profile reads and writes. Appointment Management private files were not edited.

Composition, routes, UI, generator selection, tests and docs changed so generated apps can install the module.

## Generation evidence

Generated outside the checkout under `C:\Users\imriw\Documents\GitHub\s11-verify`.

| App | Flags | Resolved modules | History | `npm run check` |
| --- | --- | --- | --- | --- |
| customers | `--modules customer-management` | authentication, customer-management | fresh | passed, 46 tests |
| appoint | `--modules appointment-management` | authentication, service-management, worker-management, appointment-management | fresh | passed, 110 tests |
| both | `--modules customer-management,appointment-management` | all five modules | legacy | passed, 126 tests |
| studio | default | all five modules | legacy | passed, 126 tests |

Customer-only routes were `/`, `/profile`, `/customers` and the customer/session APIs. Appointment-only navigation omitted Profile and Customers. A second `create.mjs studio` refused the existing path and left files unchanged.

Customer-only PostgreSQL: created database `s11customers`, migrated twice, `npm run test:db` passed 2 tests. Applying that fresh history to the existing legacy `rails` database was refused.

## Authorization evidence

Template `npm run check` passed 126 tests. `npm run test:db` passed 24 tests after migrating twice. `npm run test:browser` passed 9 tests.

Browser journey on the template app:

- Dana signed in, opened Profile, saved `Dana Browser` / `050-1234567`.
- Yael opened Profile and saw Yael, not Dana.
- `GET /api/customers/dana` as Yael returned 404.
- Unauthenticated `GET /api/customers/me` returned 401.
- Noa received 403 from `GET /api/customers/me` and saw the profile denial page.
- Admin listed Dana Browser and Yael, saved Yael's phone, and a customer opening `/customers` saw the administrator denial.

## Friction

Selective generation previously emitted `Registry` function types as `(...args: never[]) => unknown` and did not map the appointments adapter onto `repository` or construct `BookingCatalog`. Customer-only and appointment-only `tsc` failed until composition emission used the same typed bindings as the template. That generator fix is required for selective apps to pass `npm run check`.

Customer Management did not need Appointment Management internals. Adding the module still required composition, generator prune/emit lists, append-only SQL, and tests.

## Packed generator

`npm run pack:check` passed, including the `customers` variant.

## Unverified

This checkout is not a published npm release. Do not treat Sprint 11 as a registry install of a new `@clearweb/create-rails` version.
