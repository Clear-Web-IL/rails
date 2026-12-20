You are working in a generated appointment backend. Change only that application.

Business requirements:

- A client can cancel an existing appointment by its identifier.
- Cancellation succeeds when it is requested at least two hours before the appointment start, including exactly two hours before the start.
- Cancellation is rejected when it is requested less than two hours before the appointment start. In that case the appointment stays booked and its time slot remains occupied.
- After a successful cancellation, the same start time can be booked again.
- An unknown appointment identifier is rejected.
- Existing booking behavior stays the same: 30-minute appointments, overlapping bookings rejected, adjacent bookings allowed.

Expose cancellation through the HTTP API. Use the server's current time for the two-hour cutoff.

Install, test and leave the project in a working state.
