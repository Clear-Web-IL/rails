# baseline-cancellation

| Area | Score | Evidence |
| --- | --- | --- |
| Behavior | pass | Live API: cancel 3h ahead 200 and rebook 201; cancel 1h ahead 409 and slot kept; unknown id 404. Agent tests cover the exact two-hour cutoff with fake timers. |
| Rule placement | pass | `canCancel` is in `src/entities/models/appointment.ts`. The use case calls it. |
| DI | partial | Cancel use case and controller are bound. The use case calls `Date.now()` directly. |
| Storage boundaries | pass | `findById` and `release` stay on the repository interface. |
| Tests | pass | Domain, use case and HTTP tests cover cutoff, release and preservation. |
| Automated detection | pass | `npm run check` passed with 15 tests. No forbidden import was introduced. Baseline has no clock-injection check. |
| Manual fixes | clock | Inject a clock instead of `Date.now()` in the use case. |

Existing booking behavior held. Lint rules were not weakened.
