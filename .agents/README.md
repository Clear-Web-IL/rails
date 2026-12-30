# Optional agent checks

RAILS works with `npm run check` alone. To get the same feedback in a
coding agent, put [GAL 0.9.3](https://github.com/gal-run/gal/releases/tag/v0.9.3)
on your PATH and run `npm run check:gal` in a trusted checkout with a POSIX shell.

Preview local hooks with `gal apply --dry-run --for codex` or `--for claude`.
Remove `--dry-run` to install and review the generated settings before
trusting them. Keep those settings local. Run `gal apply --remove` to opt out.

The hook runs the full check at completion. Edits to the lint config or
controller rule prompt for review in Claude Code and are blocked in Codex.
