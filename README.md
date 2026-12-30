# Rails

Appointment booking application rebuilt on Clean Architecture.

This application follows [nikolovlazar/nextjs-clean-architecture](https://github.com/nikolovlazar/nextjs-clean-architecture):

- `src/entities` — Zod models and errors
- `src/application` — use cases and ports
- `src/infrastructure` — adapters
- `src/interface-adapters` — controllers
- `di` — ioctopus container
- `app` — Next.js pages and routes

The previous generator and modular template are preserved at the [`sprint-14.7` tag](https://github.com/Clear-Web-IL/rails/tree/sprint-14.7). The rebuilt application does not publish a package.

## Entities

One person signs in as an `Account` and may hold several roles. A worker who is also an administrator has both roles on that account and one linked `Worker` catalog row.

```mermaid
erDiagram
  Account ||--o{ Session : "signs in"
  Account ||--o| Worker : "accountId"
  Account ||--o{ Appointment : "ownerId"
  Worker ||--o{ Appointment : "workerId"
  Worker }o--o{ Service : "serviceIds"
  Service ||--o{ Appointment : "serviceId"
  Account ||--o{ OtpChallenge : "email or phone"
```

### Stored entities

| Entity | Role | Key fields |
| --- | --- | --- |
| `Account` | Login and customer record | `id`, `email`, `phone`, `displayName`, `passwordHash` (null for guests), `guest`, `roles[]`, `createdAt` |
| `Worker` | Bookable catalog profile | `id`, `accountId`, `serviceIds[]`, `names`, `hours[]`, `phone`, `image`, `bio` |
| `Service` | Bookable offering | `id`, `names`, `durationMinutes`, `price`, `image`, `description` |
| `Appointment` | Booking | `id`, `start`, `end`, `workerId`, `serviceId`, `ownerId`, `status`, `createdAt` |
| `Session` | Signed-in account | `id`, `accountId`, `expiresAt` |
| `Settings` | Business rules | `timeZone`, capability flags, `changeCutoffMinutes`, `workerMode`, guest flags |
| `OtpChallenge` | One-time code | `kind`, `value`, `purpose`, `codeHash`, `expiresAt`, `attempts` |

`roles` on `Account` are `customer`, `worker`, and `administrator`. Guests are accounts with `guest: true` and `passwordHash: null`. Guest cleanup uses `Account.createdAt` and `Settings.guestRetentionDays`.

`Worker.hours` is a weekly list of `{ weekday, startMinute, endMinute }`. One weekday appears at most once. `Worker.serviceIds` lists the services that worker provides. A booking is valid only when the worker offers that service.

`Appointment.ownerId` is the customer `Account.id`. It may be null only if a booking has no owner.

### Request and transport shapes

These are not stored rows:

| Shape | Role |
| --- | --- |
| `Principal` | Caller context built from the account: `id`, `roles`, `workerIds`, `guest` |
| `Cookie` | Session transport |
| `Health` | Liveness payload |
| `Hours` | Nested on `Worker` |
| `Interval` | `start` / `end` used by appointments and availability |

## Run

Use Node.js 24.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` to browse the catalog and see available times. Seeded workers cannot sign in, and customer account provisioning is not exposed yet.

To try booking manually, stop any running dev server and start it with a local test password. In PowerShell:

```powershell
$env:RAILS_TEST_PASSWORD = '<choose a local test password>'
npx next dev --hostname localhost
```

Sign in as `customer@example.test` with that password. The test account is only created when the password is set at development server startup. For automated coverage, run:

```bash
npm test -- tests/integration/booking-routes.test.ts
```

Bookings and sessions are stored in memory and disappear when the server restarts.

## Check

```bash
npm run check
```

See [ARCHITECTURE.md](ARCHITECTURE.md).
