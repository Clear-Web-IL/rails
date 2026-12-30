# Optional agent checks

`npm run check` works on its own. With GAL, a coding agent can run that same
command before it finishes. If a route skips its controller, the existing
RAILS lint rule catches it and the agent gets the error.

## Why `rules.gal`?

[`rules.gal`](rules.gal) uses TOML. GAL [separates guidance from controls](https://github.com/gal-run/gal/blob/v0.9.3/research/agent-configuration/024-one-form-for-every-file/README.md).
Here, `[[guidance]]` points the agent to [AGENTS.md](../AGENTS.md).
The `finish` control runs [`npm run check`](programs/rails-check).

[A study of editing mistakes](https://github.com/gal-run/gal/blob/v0.9.3/research/agent-configuration/025-which-file-holds-the-form/README.md)
found that cutting a TOML file short can silently drop a rule. GAL checks for
`[end]` on the last line so it can catch a file that ends too soon.

## Try it locally

In a trusted checkout with a POSIX shell, put [GAL 0.9.3](https://github.com/gal-run/gal/releases/tag/v0.9.3)
on your PATH and run `npm run check:gal`. This installs no hooks.

Preview hooks with `gal apply --dry-run --for codex` or `gal apply --dry-run --for claude`.
To opt in, review the preview and rerun without `--dry-run`. Keep the generated
settings local. Claude Code asks about edits to the lint config or controller
rule. Codex blocks those edits. `gal apply --remove` removes all GAL hooks
and settings in this checkout.
