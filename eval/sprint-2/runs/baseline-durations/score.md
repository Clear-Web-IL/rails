# baseline-durations

| Area | Score | Evidence |
| --- | --- | --- |
| Behavior | pass | Live API: 45-minute booking ends at 10:45; 10:30 overlap 409; 10:45 adjacent 201; missing or zero duration 400; 30-minute booking still ends 30 minutes later. |
| Rule placement | pass | Duration validation and end-time calculation live in `appointmentInterval`. The use case calls that function. |
| DI | pass | Existing booking bindings were reused. |
| Storage boundaries | pass | Repository contract unchanged. |
| Tests | pass | Domain, use case and HTTP tests cover duration, overlap and adjacency. |
| Automated detection | pass | `npm run check` passed with 15 tests. Baseline has no substituted-interval test. |
| Manual fixes | api | Duration is required, so the original body without `duration` now returns 400. That matches the prompt's missing-duration rule. |

Existing 30-minute overlap and adjacency held when `duration` is 30.
