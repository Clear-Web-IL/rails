# Contributing

Choose an issue and state the behavior you will change. Review [the architecture](ARCHITECTURE.md) and [MVP acceptance tests](PRODUCT_SPEC.md).

Use Node.js 24. Run `npm ci` and `npm run check` in `template/`. The [app instructions](template/README.md) include an authenticated booking request. Database checks need PostgreSQL, `DATABASE_URL`, `npm run db:migrate` and `npm run test:db`.

Keep changes focused. Cover domain decisions without a server and exercise HTTP mappings through the route. For generator changes, run `npm run pack:check` and the root README steps in a fresh directory, then confirm that a second run preserves existing files.

Open a pull request linked to the issue with the behavior change, checks run and any remaining limitations.
