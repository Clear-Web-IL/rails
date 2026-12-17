# Rails by Clear Web — Roadmap

**Current focus — Phase 1, milestone 1.** We’re designing the booking backend. Next, we’ll turn it into a project developers can generate with one command.

## Goal

Give developers one reusable template for quickly building and deploying appointment-based web apps.

Phase 1 is the backend-only MVP. The [product specification](PRODUCT_SPEC.md) defines its acceptance tests. Phases 2–4 describe the proposed path to a complete web app.

## Milestones

| Phase | Milestone | What success looks like |
| --- | --- | --- |
| **1. Foundation** | 1. Booking backend | Clean Architecture keeps booking rules testable without a web server or database. The API rejects overlapping appointments. |
| | 2. Project generation | One command generates a standalone backend that runs and passes its tests outside the Rails repository. |
| **2. Business capabilities** | 3. Persistent scheduling | Bookings survive restarts. Simultaneous requests for the same worker and time produce only one confirmed booking. |
| | 4. Business configuration | Developers configure services, durations, workers and opening hours without rewriting booking rules. |
| **3. Web application** | 5. Customer booking | Customers can find available times, book, reschedule and cancel in a browser. |
| | 6. Staff scheduling | Authorized staff can manage services, working hours and appointments from a shared schedule. |
| **4. Template delivery** | 7. Customizable template | A developer generates the frontend and backend together, applies branding and deploys the app. |
| | 8. Repeatable delivery | A developer uses the same template release to deliver independent apps for a solo barber and a multi-worker studio. |

## Delivery target

With hosting accounts ready, a developer new to Rails can reach a first local booking in 15 minutes and deploy a branded demo in one working day per business. The demo is complete when a customer books online and staff see the appointment on their schedule.
