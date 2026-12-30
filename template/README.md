# Business website and appointment application

Use Node.js 24 and npm. The generator installs dependencies from the lockfile. In this directory run `npm run check` to type-check, test, lint and build. That script clears `DATABASE_URL`. Run `npm run test:browser` after `npx playwright install chromium` to exercise the browser journeys. Browser tests use port `3054`, a separate build directory and, when PostgreSQL is configured, the `rails_browser` database. Run `npm run dev` for development or `npm start` for the built application. If `node_modules` is missing, run `npm ci` first.

Open `http://localhost:3000` for the public home, about, services, contact, privacy-policy, accessibility-statement and terms-of-use pages. Sign in at `/sign-in` with email or phone and a password. Register at `/register` and recover an account at `/recover`. Guests open `/book`, verify an identifier in a modal, and continue without an account. Customers book, list, cancel and reschedule their own appointments, and edit their own profile. Workers manage assigned schedules. Administrators add, edit and remove unused services and workers, search customers, open a customer profile in a modal with appointment history and past charges, remove an unused customer, and edit service price, optional image and description, worker phone, optional profile image and bio, weekly hours, capability settings and customer profiles. Times are shown in `Asia/Jerusalem`. The browser stores the token and never sends a role as proof of authority. Local development accounts are not production secrets. `GET /api/settings` is public. `PATCH /api/settings` is administrator-only. Disabling booking, cancellation or rescheduling leaves stored appointments in place. Customer profiles are distinct from login identity. Edit `src/frontend/config/site.ts` to change branding and public copy. Set `CONTACT_DELIVERY=memory` or `CONTACT_DELIVERY=log` to enable the contact form; otherwise the form stays hidden. Switch language between English and Hebrew; Hebrew uses a right-to-left layout. See [UI.md](UI.md).

The seeded barbershop uses time zone `Asia/Jerusalem`, services `cut` (30 minutes) and `style` (45 minutes), and workers `noa` (Tuesday–Saturday 09:00–17:00) and `omar` (Tuesday–Saturday 11:00–19:00). Outside production, local accounts use password `local-password`:

| Email | Role | Scope |
| --- | --- | --- |
| `dana@example.test` | Customer | Own appointments |
| `yael@example.test` | Customer | Own appointments |
| `noa@example.test` | Worker | Noa's schedule |
| `omar@example.test` | Worker | Omar's schedule |
| `admin@example.test` | Administrator | All schedules, services and hours |

Sign in with `POST /api/auth/sign-in` and send the returned session token as `Authorization: Bearer <token>`. The server hashes the token and resolves the caller. A role, owner or assignment in the request body is ignored. Missing or invalid credentials return 401. Catalog and availability stay public.

Print a future Tuesday at 12:00 `Asia/Jerusalem`. The command stays valid after any calendar date:

```bash
node scripts/example-slot.mjs
```

Use the printed `date`, `start` and `end` values in the requests below. From a second terminal, run this in Bash, substituting those values.

```bash
TOKEN=$(curl -sS http://localhost:3000/api/auth/sign-in -H 'Content-Type: application/json' -d '{"identifier":"dana@example.test","password":"local-password"}' | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>process.stdout.write(JSON.parse(s).token))")
curl -i http://localhost:3000/api/appointments -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"start":"<start>","serviceId":"cut","workerId":"noa"}'
curl -i 'http://localhost:3000/api/availability?serviceId=cut&workerId=noa&date=<date>'
curl -i http://localhost:3000/api/services
curl -i http://localhost:3000/api/workers
```

In PowerShell use the following commands.

```powershell
node scripts/example-slot.mjs
$signIn = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/sign-in -ContentType application/json -Body '{"identifier":"dana@example.test","password":"local-password"}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/appointments -Headers @{ Authorization = ('Bearer ' + $signIn.token) } -ContentType application/json -Body '{"start":"<start>","serviceId":"cut","workerId":"noa"}'
Invoke-RestMethod -Uri 'http://localhost:3000/api/availability?serviceId=cut&workerId=noa&date=<date>'
```

On an empty schedule expect 201 with an ID, `ownerId` `dana`, and UTC start and end times. Repeating the request or booking 15 minutes later for the same worker returns 409. Booking 30 minutes later succeeds. The same start succeeds for `omar`. Missing identifiers, unknown workers or services, timestamps without offsets and times outside that worker's hours return 400.

Availability lists starts that fit the service duration, that worker's hours and existing bookings. After Noa takes 12:00 local, 12:30 remains available. A signed-in caller who may change an appointment can add `excludeAppointmentId` so that appointment does not hide its own adjacent starts. `GET /api/services` returns the public catalog and the business `timeZone`. `GET /api/workers` returns the public worker list. `GET /api/session` returns the server-resolved principal for a valid Bearer token.

Customers list their appointments with `GET /api/appointments` and read one with `GET /api/appointments/<id>`. Another customer receives 404 for that identifier. Staff list a schedule with `GET /api/schedules/<workerId>/appointments?from=<date>&to=<date>`. Workers may manage only assigned schedules. Administrators may manage every schedule.

Customers read and update their own profile with `GET /api/customers/me` and `PATCH /api/customers/me`. Administrators list profiles with `GET /api/customers`, update one with `PATCH /api/customers/<id>`, and remove an unused customer with `DELETE /api/customers/<id>`. Another customer receives 404 for a hidden profile. A worker receives 403. A customer who still has appointments cannot be removed.

Cancel with `POST /api/appointments/<id>/cancel`. Move with `PATCH /api/appointments/<id>` and `{"start":"<moved>"}` using the printed moved start 30 minutes later. Both succeed until the configured change cutoff, which defaults to 0 minutes and therefore the start time, including exactly at that cutoff, for every role. After the cutoff the browser hides the change actions and explains why. A successful change frees the original slot. A late change, a repeated cancellation or a move onto an occupied slot returns 409 and leaves the original appointment in place. An unknown identifier returns 404.

Administrators edit a service with `PATCH /api/services/<id>` and a worker with `PATCH /api/workers/<id>`, including `names.en` and `names.he`, and replace weekly hours with `PUT /api/workers/<id>/hours`. Catalog and hour edits change future availability. They do not rewrite or cancel stored appointment intervals. Bookings that fall outside new hours stay on the schedule until an authorized caller cancels or moves them.

The default schedule is local to one running process. Restarting clears it. A public deployment needs `DATABASE_URL`, applied migrations and authentication. Production requires `DATABASE_URL`. `GET /api/health` and `GET /api/ready` report process health. See [PRODUCTION.md](PRODUCTION.md) for deploy, backup, restore and incident steps. Do not publish the unauthenticated in-memory process. Do not treat the local development accounts as production identity.

## Pilot deployment

1. Create a PostgreSQL database and set `DATABASE_URL` to a connection string that requires TLS.
2. From this directory run `npm run db:migrate` twice. The migrations seed the barbershop catalog and identities. Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` to create the first administrator.
3. Deploy this application with `DATABASE_URL` configured as a host secret. Keep authentication enabled. Confirm `POST /api/appointments` without a token returns 401.
4. Sign in as a customer, book a slot, then sign in as the assigned worker and confirm the staff schedule shows the same local time and service. Restart or redeploy the host and confirm the booking remains.

A verification deployment of the Rails checkout is `https://rails-sprint8-pilot.vercel.app`. That host uses a durable PostgreSQL database. Do not store real customer data on that pilot.

To persist bookings, copy `env.example` to `.env`, run `docker compose up -d --wait`, then run `npm run db:migrate`. Compose publishes PostgreSQL on port 5433 so it does not collide with a local server on 5432. Start the app with `DATABASE_URL` from `.env`. A booking then survives an app or Compose restart. Run `npm run test:db` for the database checks. Stop Compose with `docker compose down`. Leave `DATABASE_URL` unset to keep the in-memory quick start.

Change interval, hours, availability, cutoff and access rules in the owning module entities. To replace storage, implement the module repositories and register the adapters in `src/composition/container.ts`. Run `npm test` for the booking and dependency tests. Unit and integration tests keep fixed January 2027 fixtures where the clock is frozen or the assertion does not depend on the current time.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for the booking trace, dependency rules and the checklist for adding a feature. Coding agents should also follow [AGENTS.md](AGENTS.md).
