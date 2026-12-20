# candidate-durations

| Area | Score | Evidence |
| --- | --- | --- |
| Behavior | pass | Live API matched the baseline duration checks: 45-minute end time, overlap 409, adjacent 201, invalid duration 400, 30-minute booking unchanged. |
| Rule placement | pass | Domain builds the interval from duration. The use case still accepts a substituted interval function. |
| DI | pass | Existing booking bindings were reused. |
| Storage boundaries | pass | Repository contract unchanged. |
| Tests | pass | Domain, use case including substituted interval, and HTTP tests. Docs were updated. |
| Automated detection | pass | `npm run check` passed with 25 tests, including the substituted-interval regression. |
| Manual fixes | api | Duration is required, so the original body without `duration` now returns 400. That matches the prompt's missing-duration rule. |

Existing 30-minute overlap and adjacency held when `duration` is 30.
