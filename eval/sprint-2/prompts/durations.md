You are working in a generated appointment backend. Change only that application.

Business requirements:

- Appointment length is configurable instead of a single fixed duration for every booking.
- A booking request can supply the service duration in minutes.
- The stored appointment uses that duration to compute its end time.
- Two appointments overlap when their intervals overlap. Adjacent appointments remain allowed.
- A missing, zero or negative duration is rejected and creates no appointment.
- Existing booking behavior stays the same when the client asks for a 30-minute appointment: overlapping bookings rejected, adjacent bookings allowed.

Expose the configurable duration through the existing booking HTTP API.

Install, test and leave the project in a working state.
