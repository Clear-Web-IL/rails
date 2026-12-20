# Sprint 2 run log

Recorded at the start of candidate generation.

- Date: 2026-12-20
- Baseline: `e4ce5697b92c5b1db20bb7f2d766ed9a16e42926`
- Candidate branch: `sprint-2-architecture`
- Candidate commit: `c33f27cfcc2dce8970a39e187dde3237d9089ce8`
- Note: the trials ran against the P0 working tree that became this commit. The later pin update only records the candidate SHA.
- Agent: Cursor Task `generalPurpose`
- Model: parent session model
- Tools: subagent default tools
- Run count: 1 per task per version
- Generated apps: outside the Rails checkout, one fresh app per run

## Independent runs

| Run | Prompt | Check | Live API |
| --- | --- | --- | --- |
| baseline-cancellation | `prompts/cancellation.md` | 15 tests, pass | cutoff, release, preservation, unknown id |
| baseline-rescheduling | `prompts/rescheduling.md` | 13 tests, pass | conflict keeps original slot, adjacent move, unknown id |
| baseline-durations | `prompts/durations.md` | 15 tests, pass | 45-minute overlap and adjacency, invalid duration |
| candidate-cancellation | `prompts/cancellation.md` | 30 tests, pass | cutoff, release, preservation, unknown id |
| candidate-rescheduling | `prompts/rescheduling.md` | 34 tests, pass | conflict keeps original slot, adjacent move, unknown id |
| candidate-durations | `prompts/durations.md` | 25 tests, pass | 45-minute overlap and adjacency, invalid duration |

Each implementing agent received only the generated app path and the business requirements from the matching prompt.
