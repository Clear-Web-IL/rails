# Contributing

Choose an issue and state the behavior you will change. Review [the architecture](ARCHITECTURE.md), [the product specification](PRODUCT_SPEC.md), [the roadmap](ROADMAP.md) and [the module architecture](MODULE_ARCHITECTURE.md). Current paths and layer rules are the modular monolith, including Customer Management. This checkout also generates selective module graphs; reuse `resolveSelection` and do not add a second validator.

Use Node.js 24. Run `npm ci` and `npm run check` in `template/`. Browser journeys use `npx playwright install chromium` and `npm run test:browser`. The [app instructions](template/README.md) include an authenticated booking request and the local UI. Database checks need PostgreSQL, `DATABASE_URL`, `npm run db:migrate` and `npm run test:db`.

Keep changes focused. Cover domain decisions without a server and exercise HTTP mappings through the route. For generator changes, run `npm run pack:check` and the root README steps in a fresh directory, then confirm that a second run preserves existing files.

Open a pull request linked to the issue with the behavior change, checks run and any remaining limitations.

## CI package verification

Every PR and push to main retains generated-app checks, architecture, unit/integration, browser and PostgreSQL tests, plus a packed-generator smoke test on Linux (`npm run pack:check -- --smoke`). Smoke mode installs the actual tarball, generates the default app, verifies booking and duplicate rejection, overwrite protection and invalid module graphs, but skips the four extra variant installs/builds. Exhaustive `npm run pack:check` on Linux and Windows is reserved for the Release generator workflow (release tags or an explicit manual release verification). Routine manual CI runs use Linux smoke mode. Run full verification locally when changing generator-critical files. The scheduled macOS test stays unchanged.

## Releases

Keep a `v*` git tag for every published `@clearweb/create-rails` version. Point the tag at the commit that was packed and published. The tag name must be `v` plus the `package.json` version. The tag must be annotated.

Bump the version, merge that commit to `main`, then create and push the annotated tag. The Release generator workflow first calls the full CI suite, including exhaustive packed-generation checks on Linux and Windows; any required failure blocks the publication job. It then checks metadata and provenance, dry-runs publication, and publishes only from that matching annotated tag on reviewed `main`. A branch dispatch may dry-run but must not publish. An existing npm version is an idempotent skip only when its `gitHead` matches the peeled release commit. Missing provenance, a mismatch or a registry error fails the workflow. After publish, confirm the exact version, `alpha` dist-tag and `gitHead`. Verify a clean registry install before recording the release in the README.

Do not tag current `main` while `package.json` still names a version that is already published. Do not retag or republish `0.1.0-alpha.2`, `0.1.0-alpha.3` or `0.1.0-alpha.4`. `v0.1.0-alpha.4` belongs on `3ff4aca`, the commit npm recorded for that package. `v0.1.0-alpha.3` belongs on `789cdf7`, the commit npm recorded for that package. `v0.1.0-alpha.2` belongs on `5eae156`, the commit npm recorded for that package. `v0.1.0-alpha.1` belongs on `d1326de`, the Sprint 3 generator commit; npm recorded an earlier unrelated `gitHead` for that first publish.

Live smoke checks and runnable examples use a future working date from `template/scripts/example-slot.mjs`. Frozen-clock tests may keep fixed January 2027 fixtures.

## Module migration decisions

Generated applications are independent source snapshots. Sprint 9 preserved the full authenticated baseline's original migration history and populated data, with append-only migrations. Sprint 10 generates fresh dependency-ordered module-selective migrations with an explicitly separate history if needed. There are no destructive resets, automatic upgrades or in-place module add/remove. Sprint 9 implemented one reusable framework-independent manifest and graph validator; Sprint 10 reuses it and never adds a second validator.
