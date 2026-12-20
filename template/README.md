# Appointment backend

Use Node.js 24 and npm. The generator installs dependencies from the lockfile. In this directory run `npm run check` to type-check, test, lint and build. Run `npm run dev` for development or `npm start` for the built API. If `node_modules` is missing, run `npm ci` first.

From a second terminal, run this in Bash.

```bash
curl -i http://localhost:3000/api/appointments -H 'Content-Type: application/json' -d '{"start":"2027-01-05T10:00:00Z"}'
```

In PowerShell use the following command.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -ContentType application/json -Body '{"start":"2027-01-05T10:00:00Z"}'
```

On an empty schedule expect 201 with an ID and UTC start and end times. Repeating the request or booking 10:15 returns 409. Booking 10:30 succeeds. Missing or invalid timestamps and timestamps without offsets return 400.

The schedule is local to one running process. Restarting clears it. There is no authentication. Use this example locally.

Change the interval rule in `src/entities/models/appointment.ts`. To replace storage, implement the repository in `src/application/repositories` and register the adapter in `di/modules/appointments.module.ts`. Run `npm test` for the booking and dependency tests.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for the booking trace, dependency rules and the checklist for adding a feature. Coding agents should also follow [AGENTS.md](AGENTS.md).
