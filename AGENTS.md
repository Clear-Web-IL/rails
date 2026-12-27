# Working on Rails

This branch is a Clean Architecture rebuild of the appointment booking product. Read [ARCHITECTURE.md](ARCHITECTURE.md) before editing.

- Keep the layer folders: `app`, `di`, `src/interface-adapters`, `src/application`, `src/entities`, `src/infrastructure`.
- Define models with Zod in `src/entities/models` and infer types from those schemas.
- Put use cases in `src/application/use-cases`. Put repository and service interfaces beside them.
- Implement repositories and services in `src/infrastructure`.
- Controllers validate input, call use cases, and present results.
- Pages and route handlers call `getInjection` from `di/container.ts`.
- Preserve ESLint Boundaries. Add a failing test before changing a rule.
- After a code change, run `npm run check`.

The previous modular generator is not on this branch. Do not restore it unless asked.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
