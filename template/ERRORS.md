# Error contract

Modules own stable codes. Routes map them once in `app/api/errors.ts`. The browser localizes by `code` and never shows raw internal messages. Do not add a class for every new failure; reuse an existing class or `InvalidAccount(code, field)`.

| Code | HTTP | Recovery | Persisted state |
| --- | --- | --- | --- |
| `invalid_identifier` | 400 | Correct the email or phone | Unchanged |
| `invalid_password` | 400 | Use 8–128 characters | Unchanged |
| `invalid_account` | 400 | Correct the submitted account fields | Unchanged |
| `invalid_credentials` | 401 | Check the identifier and password | Unchanged |
| `otp_invalid` | 401 | Request a new code or retry | Unchanged |
| `invalid_recovery_token` | 401 | Request recovery again | Password unchanged |
| `unauthenticated` | 401 | Sign in again | Unchanged |
| `forbidden` | 403 | Use an authorized account | Unchanged |
| `account_exists` | 409 | Sign in or use another identifier | Existing account unchanged |
| `too_many_requests` | 429 | Wait and try again | Unchanged |
| `otp_unavailable` | 404 | Configure OTP delivery | Unchanged |
| `past_start` | 400 | Choose a later time | Unchanged |
| `invalid_booking` / `invalid_start` / `invalid_availability` | 400 | Correct the booking or query | Unchanged |
| `booking_disabled` | 400 | Wait until booking is enabled | Unchanged |
| `missing_catalog` | 400 | Choose an available service and worker | Unchanged |
| `worker_mode` | 400 | Choose the primary worker | Unchanged |
| `outside_hours` | 400 | Choose a time inside working hours | Unchanged |
| `slot_taken` | 409 | Choose another slot | Original bookings unchanged |
| `change_rejected` / `cancel_rejected` / `reschedule_rejected` | 409 | Leave the appointment | Original appointment unchanged |
| `unknown_appointment` | 404 | Return to the list | Unchanged |
| `unknown_catalog` / `unknown_customer` | 404 | Refresh the catalog or customer list | Unchanged |
| `invalid_service` / `invalid_worker` / `invalid_service_update` / `invalid_worker_update` / `invalid_working_hours` / `invalid_settings_update` / `invalid_customer_profile` | 400 | Correct the form | Previous values unchanged |
| `catalog_in_use` | 409 | Keep the catalog item or customer while appointments still reference it | Catalog or customer unchanged |
| `contact_unconfigured` | 404 | Use phone or email | No delivery |
| `invalid_contact` | 400 | Complete the form | No delivery |
| `contact_rate_limited` | 429 | Wait | No extra delivery |
| `unavailable` | 503 | Try again later | Unchanged |
| `unexpected` | 500 | Try again | Unknown writes are not retried automatically |
| `network` / `timeout` / `malformed` | client | Retry a read; do not assume a write succeeded | Unknown |

Administrators can add services and workers, and they can remove an unused customer. A catalog item or customer that still has appointments cannot be removed. Updates do not rewrite stored appointment intervals. A successful booking, cancellation or move stays successful if the following refresh fails. Recovery of an unknown email returns the same acknowledgement as a known email and is not a delivery receipt. Contact success is shown only when the API reports `delivered: true`.
