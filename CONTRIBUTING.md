# Contributing

Choose an issue and state the behavior you will change. Review [the architecture](ARCHITECTURE.md) and [MVP acceptance tests](PRODUCT_SPEC.md).

Use Node.js 24. Run `npm ci` and `npm run check` in `template/`. Browser journeys use `npx playwright install chromium` and `npm run test:browser`. The [app instructions](template/README.md) include an authenticated booking request and the local UI. Database checks need PostgreSQL, `DATABASE_URL`, `npm run db:migrate` and `npm run test:db`.

Keep changes focused. Cover domain decisions without a server and exercise HTTP mappings through the route. For generator changes, run `npm run pack:check` and the root README steps in a fresh directory, then confirm that a second run preserves existing files.

Open a pull request linked to the issue with the behavior change, checks run and any remaining limitations.

## Releases

Keep a `v*` git tag for every published `@clearweb/create-rails` version. Point the tag at the commit that was packed and published. The tag name must be `v` plus the `package.json` version.

Bump the version, merge that commit to `main`, then create and push the annotated tag. The Release generator workflow checks metadata, packs the generator, dry-runs publication, and publishes unless that version is already on npm. Verify a clean registry install before recording the release in the README.

Do not tag current `main` while `package.json` still names a version that is already published. Sprint 7 and the Sprint 8 UI are in this repository and are not a published package. `v0.1.0-alpha.2` belongs on `5eae156`, the commit npm recorded for that package. `v0.1.0-alpha.1` belongs on `d1326de`, the Sprint 3 generator commit; npm recorded an earlier unrelated `gitHead` for that first publish.
