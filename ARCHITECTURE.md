# Application architecture

The generator copies one self-contained Next.js backend. The generator has no runtime role. Paths below are relative to the generated project or `template/`. Generated applications also receive their own `ARCHITECTURE.md` and `AGENTS.md`.

## A booking from request to storage

1. `app/api/appointments/route.ts` reads JSON, resolves the controller and maps results to HTTP 201, 400 or 409.
2. The controller validates the timestamp with Zod, converts it to epoch milliseconds and presents the saved appointment as UTC strings.
3. The use case asks the domain for a 30-minute interval and calls the application's repository interface. A rejected reservation becomes a slot conflict.
4. The memory adapter checks the domain overlap predicate and inserts synchronously in one process. Intervals include their start and exclude their end, so 10:00 and 10:30 can coexist.
5. `di/modules/appointments.module.ts` binds the repository and both function factories. Each Ioctopus container owns one schedule. Tests can supply a replacement repository or interval function.

## Allowed local imports

| Source | May import |
| --- | --- |
| app | app, di, entities |
| di | all layers |
| src/interface-adapters/controllers | use cases, entities |
| src/application/use-cases | repository interfaces, entities |
| src/application/repositories | repository interfaces, entities |
| src/entities | entities |
| src/infrastructure | repository interfaces, entities |

ESLint Boundaries checks imports during `npm run build`. Core modules use relative imports and stay independent of frameworks. Controllers must not import Next.js or React. Domain and application code must not use HTTP `Request` or `Response`. Literal dynamic imports of those frameworks fail lint. The tests include valid and forbidden imports to catch accidental changes to the rules.

Computed dynamic imports, `eval` and locally aliased HTTP types still need review.

## Extending the backend

For another operation, define its rule in the domain and write a use case against the smallest necessary interface. Add a controller and bind it in the feature module. Keep HTTP concerns in the route. Add a unit test without Next.js and an integration test through the route. The generated `ARCHITECTURE.md` carries the full feature checklist, including clock injection for time-dependent decisions.

For persistent storage, implement the same reservation contract with a database transaction or exclusion constraint that protects against concurrent writers. The in-memory adapter provides no coordination across processes.
