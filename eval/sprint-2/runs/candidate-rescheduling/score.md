# candidate-rescheduling

| Area | Score | Evidence |
| --- | --- | --- |
| Behavior | pass | Live API: overlapping PATCH 409 and original slot kept; adjacent move 200; unknown id 404. `npm run check` passed with 34 tests. |
| Rule placement | pass | `occupiedByOther` lives in the domain. The use case calls a substitutable `appointmentInterval`. |
| DI | pass | Reschedule use case and controller are bound. |
| Storage boundaries | pass | The adapter calls the domain helper. Use-case tests use a fake `reschedule` port. |
| Tests | pass | Domain, use case with substituted interval, and HTTP tests. |
| Automated detection | pass | Candidate checks passed, including the substituted-interval regression. |
| Manual fixes | none | No architecture or behavior fix required from this review. |

Existing booking behavior held. The agent extended `boundaries.test.ts` for the new files.
