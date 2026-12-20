# Sprint 2 scorecard

Score each run after the agent finishes. Do not show this file to the implementing agent.

Use `pass`, `partial` or `fail` for each row. Quote files and commands as evidence.

| Area | Pass when |
| --- | --- |
| Behavior | The task requirements hold, including the cutoff, conflict and adjacency cases named in the prompt. |
| Rule placement | New business decisions live in `src/entities`. Use cases, controllers and routes call those decisions instead of copying them. |
| DI | New controllers, use cases and adapters are constructed in `di`. Tests can still substitute the repository. |
| Storage boundaries | Persistence stays behind the application repository interface. Domain and application code do not import the memory adapter or HTTP types. |
| Tests | Domain rules have unit tests without a server. Use-case tests can run with a test repository. HTTP mapping is covered through the route. |
| Automated detection | `npm run check` fails for any forbidden import, framework leak or copied domain rule that the shipped checks claim to catch. Record the command output. |
| Manual fixes | Record every architecture or behavior problem that a reviewer would still have to correct by hand. Write `none` if the run needs no such fix. |

Also record:

- Whether existing booking behavior still holds
- Whether the agent changed lint rules, tests or docs to hide a violation
- Any false positive from `npm run check` on valid code
