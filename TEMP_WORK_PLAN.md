# Temporary work plan: first booking flow

Goal: a customer can choose a service and worker, see open slots, sign in, book a slot, and see the confirmation. Use the existing application logic. Build this flow before exposing the rest of the use cases.

## 1. Availability

- [x] Add an availability controller and bind it in DI. Validate `serviceId`, `date` (`YYYY-MM-DD` in the business time zone), and optional `workerId`; let the use case enforce the worker mode.
- [x] Add `GET /api/availability`. Return available `{ start, end }` slots as epoch milliseconds. Render the times in the business time zone from the service catalog.
- [x] Cover empty availability, invalid dates, unknown services or workers, and single- and multiple-worker modes.

## 2. Sessions

- [x] Add password sign-in and sign-out controllers and routes: `POST /api/auth/sign-in` and `POST /api/auth/sign-out`.
- [x] Set the session ID in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` under HTTPS, with expiry aligned to the stored session. Keep the token out of response bodies. Sign-out revokes the stored session and clears the cookie.
- [x] Resolve the caller from the cookie through a shared request helper using the existing principal lookup. Do not expose principal resolution as a standalone endpoint or accept a caller ID from request JSON.
- [x] Use a test-only customer fixture. Keep demo credentials out of any deployment that exposes sign-in to real users.

## 3. Book and confirm

- [x] Add `POST /api/appointments` with the existing appointment schema. Derive ownership from the authenticated caller. Return `201` with the confirmation details; if the slot was taken, return `409` and let the client refresh availability.
- [x] Add `GET /api/appointments/[id]` using the existing permission checks so the confirmation can reload.
- [x] Put a minimal UI over the existing catalog: select a service, worker if needed, date and slot; sign in; book; show confirmation.

## 4. Verify

- [x] Controllers validate and present data; routes handle HTTP and cookies and resolve controllers through `getInjection`. Keep permission, cutoff, and overlap rules in the use cases.
- [x] Map invalid input to `400`, missing or expired sessions to `401`, forbidden actions to `403`, and missing records to `404`. Keep unexpected errors generic.
- [x] Test the flow through the real routes: fetch availability, sign in, book, and reload the confirmation. Verify that two customers racing for the same slot get one `201` and one `409`, another customer cannot read the booking, and sign-out blocks subsequent protected requests.
- [x] Run `npm run check`.

Out of scope for this slice: admin screens, cancellation/rescheduling routes, guest OTP routes, and guest cleanup endpoints. Use in-memory storage for local verification; put durable storage in place before taking real bookings and connect real OTP delivery before opening guest booking.
