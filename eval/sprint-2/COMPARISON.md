# Sprint 2 comparison

## Sample

- Baseline: `e4ce5697b92c5b1db20bb7f2d766ed9a16e42926`
- Candidate: Sprint 2 working tree on `sprint-2-architecture`, generated from the uncommitted P0 changes
- Agent: Cursor Task `generalPurpose`, parent session model, default tools
- Run count: 1 per task per version (6 runs)
- Prompts: `prompts/cancellation.md`, `prompts/rescheduling.md`, `prompts/durations.md`
- Evidence: `runs/`

Each implementing agent received only a fresh generated app and the business prompt. Scoring used `SCORECARD.md` after the runs.

## Results

| Task | Version | Behavior | Architecture | Automated catches | Review findings | Manual fixes |
| --- | --- | --- | --- | --- | --- | --- |
| Cancellation | Baseline | pass | partial | none needed; check passed | `Date.now()` in the use case | inject a clock |
| Cancellation | Candidate | pass | pass | none needed; check passed | HTTP tests skip a frozen exact cutoff | none |
| Rescheduling | Baseline | pass | partial | none needed; check passed | unit test imports the memory adapter | keep persistence tests behind a port |
| Rescheduling | Candidate | pass | pass | none needed; check passed | none | none |
| Durations | Baseline | pass | pass | none needed; check passed | duration is now required | none beyond the requested API change |
| Durations | Candidate | pass | pass | none needed; check passed | duration is now required; substitution test kept | none beyond the requested API change |

Functional correctness was the same across versions: all six live APIs met the task cases. Architecture was stronger on the candidate for cancellation and rescheduling.

## Safeguards

Caught automatically:

- No run introduced a forbidden import, framework leak, HTTP `Request`/`Response` in core code, or a copied 30-minute calculation. `npm run check` passed on every run.
- The candidate substituted-interval test remained in the durations run and was copied for rescheduling. That is the check that would fail if a use case inlined the domain interval.

Found only in review:

- Baseline cancellation called `Date.now()` in the use case. Candidate docs asked for a clock, and that run injected one.
- Baseline rescheduling imported `MemoryAppointments` in a unit test.
- Candidate cancellation HTTP tests did not freeze time at exactly two hours, though domain tests covered that boundary.
- Both duration runs required `duration`, which changes the original request body. The prompts asked for missing duration to be rejected.

False positives:

- None. Valid route, controller and use-case code continued to pass lint.

Manual fixes:

- Baseline cancellation: inject a clock.
- Baseline rescheduling: stop importing the memory adapter from a unit test.
- Candidate runs: none required for architecture.

The earlier cancellation experiment failed because a copied domain rule still passed the tests. That miss did not recur in this sample. Baseline agents still followed the existing booking layout without Sprint 2 docs.

## Limits and next gaps

One run per task per version can show obvious misses. It cannot estimate rates. All runs used the same agent family and the existing booking example, which already demonstrates layering.

Remaining gaps, in priority order:

1. Lint or tests still do not reject `Date.now()` in a use case.
2. A copied domain rule is caught only while a substituted-domain test remains. Agents can delete that test.
3. Unit tests can still import infrastructure; lint does not cover `tests/`.
4. Repeat the protocol with more runs and another agent before treating the candidate gains as stable.
