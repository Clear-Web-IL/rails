# Sprint 2 agent evaluation protocol

This protocol compares how a coding agent extends a freshly generated booking backend before and after the Sprint 2 safeguards. Experiment implementations stay outside `template/`.

## Versions

| Role | Pin |
| --- | --- |
| Baseline | `e4ce5697b92c5b1db20bb7f2d766ed9a16e42926` |
| Candidate | Sprint 2 working tree on branch `sprint-2-architecture`, generated from this checkout after the P0 changes |

Record the candidate `git rev-parse HEAD` and `git status` at the start of the candidate runs. If the working tree is dirty, also record `git diff`.

## Agent settings

| Setting | Value |
| --- | --- |
| Agent | Cursor Task subagent, `generalPurpose` |
| Model | Same family as the parent session unless a run records otherwise |
| Tools | The subagent default tool set |
| Context | Fresh subagent per run. No parent transcript, scorecard or other runs |
| App | One newly generated project per run, installed with `npm ci` |
| Input | The matching file in `prompts/` and the generated app path. No extra architecture coaching |
| Run count | One independent run per task per version (six runs) |

Do not reuse an app, conversation or diff across runs.

## Tasks

1. Cancellation — `prompts/cancellation.md`
2. Rescheduling — `prompts/rescheduling.md`
3. Configurable durations — `prompts/durations.md`

Give the agent only that prompt. Keep [SCORECARD.md](SCORECARD.md) out of the agent context.

## Procedure

1. Generate the baseline apps from a checkout of `e4ce569`. Generate the candidate apps from this repository.
2. Confirm each destination is outside the Rails checkout. Run `npm ci` in the generated app.
3. Start a fresh agent with the task prompt and the generated app as the only project to change.
4. After the agent stops, save the prompt, `git diff` or file diff against the fresh generation, `npm run check` output, and notes from the scorecard.
5. Score behavior by exercising the running API or the project's own tests. Score architecture by reading the diff.
6. Restore nothing into `template/`. Keep each run under `eval/sprint-2/runs/`.

## Comparison

Use [COMPARISON.md](COMPARISON.md) after every run is scored. Separate functional correctness from architecture compliance. Count violations caught by `npm run check`, violations found only in review, false positives and manual fixes. State the sample size and what a single run cannot show.
