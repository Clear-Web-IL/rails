# Rails by Clear Web — Roadmap

**Current focus — Sprint 6.5:** align requirements, backlog and release with the completed backend before building authenticated access.

## Goal

Give developers one reusable template for quickly building and deploying appointment-based web apps with enforced Clean Architecture. The [product specification](PRODUCT_SPEC.md) separates the completed backend baseline from planned web application requirements. The [Rails Tasks Board](https://github.com/orgs/Clear-Web-IL/projects/1/views/1) tracks individual acceptance criteria and progress.

## Milestones

| Phase | Sprint | Outcome / acceptance |
| --- | --- | --- |
| Foundation | 1 — Booking backend and generation | Standalone Next.js backend; booking rules testable without server or database; overlapping appointments rejected. |
| Foundation | [2 — Architecture enforcement and AI compatibility](https://github.com/Clear-Web-IL/rails/issues/23) | Generated architecture and agent guidance, enforced boundaries, regression tests and documented evaluation. |
| Foundation | [3 — Developer experience and public alpha](https://github.com/Clear-Web-IL/rails/issues/33) | One npm command generates an app without a Rails clone. |
| Business capabilities | [4 — Persistent scheduling](https://github.com/Clear-Web-IL/rails/issues/34) | PostgreSQL persistence; concurrent overlap prevention; retain memory quick start. |
| Business capabilities | [5 — Services, workers and availability](https://github.com/Clear-Web-IL/rails/issues/52) | Different durations and schedules; valid slots; worker-specific conflicts. |
| Business capabilities | [6 — Cancellation and rescheduling](https://github.com/Clear-Web-IL/rails/issues/53) | Atomic lifecycle changes and cutoff; conflicts preserve existing slots. |
| Alignment | 6.5 — Documentation, planning and backend alpha | Update requirements and agent guidance; expand Sprints 7–8; verify a new public backend alpha with all completed capabilities. |
| Web application | [7 — Staff access and scheduling API](https://github.com/Clear-Web-IL/rails/issues/54) | Server-resolved identity, customer ownership, scoped staff access, staff appointment management, customer appointment/catalog queries and authorized administration APIs. |
| Web application | [8 — Customer booking UI and first deployed demo](https://github.com/Clear-Web-IL/rails/issues/55) | Customers book, view, cancel and reschedule in a browser; staff manage schedules; administrators edit services/hours; secure persistent single-business pilot verified end to end. |

Sprints 1–6 are marked complete in the board; the backend baseline is local-only and is not yet suitable for public customer traffic. Do not equate a closed issue with an independently verified release. Sprint 7 must complete the authorization gates before Sprint 8's public deployment.

## Later direction (not scheduled)

Customizable template delivery, branding and repeatable delivery for different businesses remain longer-term goals. No additional sprint commitments are made here.

## Delivery target

With Node.js ready, aim for a first local booking within five minutes. With hosting accounts ready, aim for a branded demo in one working day per business after the authenticated web application is available. For the pilot, confirm the customer-to-staff journey and lifecycle changes in the deployed environment.
