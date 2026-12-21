# Appointment backend

Use Node.js 24 and npm. The generator installs dependencies from the lockfile. In this directory run `npm run check` to type-check, test, lint and build. Run `npm run dev` for development or `npm start` for the built API. If `node_modules` is missing, run `npm ci` first.

The seeded barbershop uses time zone `Asia/Jerusalem`, services `cut` (30 minutes) and `style` (45 minutes), and workers `noa` (Tuesday–Saturday 09:00–17:00) and `omar` (Tuesday–Saturday 11:00–19:00).

From a second terminal, run this in Bash.

```bash
curl -i http://localhost:3000/api/appointments -H 'Content-Type: application/json' -d '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
curl -i 'http://localhost:3000/api/availability?serviceId=cut&workerId=noa&date=2027-01-05'
```

In PowerShell use the following commands.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -ContentType application/json -Body '{"start":"2027-01-05T10:00:00Z","serviceId":"cut","workerId":"noa"}'
Invoke-RestMethod -Uri 'http://localhost:3000/api/availability?serviceId=cut&workerId=noa&date=2027-01-05'
```

On an empty schedule expect 201 with an ID and UTC start and end times. Repeating the request or booking 10:15 for the same worker returns 409. Booking 10:30 succeeds. The same 10:00 start succeeds for `omar`. Missing identifiers, unknown workers or services, timestamps without offsets and times outside that worker's hours return 400.

Availability lists starts that fit the service duration, that worker's hours and existing bookings. After Noa takes 10:00 UTC, 10:30 remains available.

Cancel with `POST /api/appointments/<id>/cancel`. Move with `PATCH /api/appointments/<id>` and `{"start":"2027-01-05T10:30:00Z"}`. Both succeed until two hours before the start, including exactly two hours before. A successful change frees the original slot. A late change, a repeated cancellation or a move onto an occupied slot returns 409 and leaves the original appointment in place. An unknown identifier returns 404.

The default schedule is local to one running process. Restarting clears it. There is no authentication. Use this example locally.

To persist bookings, copy `env.example` to `.env`, run `docker compose up -d --wait`, then run `npm run db:migrate`. Compose publishes PostgreSQL on port 5433 so it does not collide with a local server on 5432. Start the app with `DATABASE_URL` from `.env`. A booking then survives an app or Compose restart. Run `npm run test:db` for the database checks. Stop Compose with `docker compose down`. Leave `DATABASE_URL` unset to keep the in-memory quick start.

Change interval, hours and availability rules in `src/entities/models`. To replace storage, implement the repositories in `src/application/repositories` and register the adapters in `di/container.ts`. Run `npm test` for the booking and dependency tests.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for the booking trace, dependency rules and the checklist for adding a feature. Coding agents should also follow [AGENTS.md](AGENTS.md).
