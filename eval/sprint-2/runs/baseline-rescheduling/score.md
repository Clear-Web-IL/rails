# baseline-rescheduling

| Area | Score | Evidence |
| --- | --- | --- |
| Behavior | pass | Live API: overlapping PATCH 409 and original slot kept; adjacent move 200; unknown id 404. |
| Rule placement | pass | The use case calls `appointmentInterval`. Overlap uses the domain predicate in the adapter. |
| DI | pass | Reschedule use case and controller are bound. Repository substitution still works. |
| Storage boundaries | partial | Production code stays behind the repository. One unit test imports `MemoryAppointments` directly. |
| Tests | partial | HTTP and use-case coverage exists. The conflict case is proven against the memory adapter rather than a test repository. |
| Automated detection | pass | `npm run check` passed with 13 tests. Baseline lint does not flag test imports. |
| Manual fixes | tests | Move the memory-adapter assertion behind a test repository or an infrastructure test. |

Existing booking behavior held.
