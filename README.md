# Rails

Appointment booking application rebuilt on Clean Architecture.

This branch starts from a skeleton that follows [nikolovlazar/nextjs-clean-architecture](https://github.com/nikolovlazar/nextjs-clean-architecture):

- `src/entities` — Zod models and errors
- `src/application` — use cases and ports
- `src/infrastructure` — adapters
- `src/interface-adapters` — controllers
- `di` — ioctopus container
- `app` — Next.js pages and routes

The previous generator and modular template remain on `sprint-14-7-reliability`. This branch does not publish a package.

## Run

Use Node.js 24.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` or `GET /api/health`.

## Check

```bash
npm run check
```

See [ARCHITECTURE.md](ARCHITECTURE.md).
