You are working in a generated appointment backend. Change only that application.

Business requirements:

- A client can move an existing appointment to a new start time.
- The moved appointment still lasts 30 minutes.
- If the new time overlaps another appointment, the move is rejected and the original appointment keeps its original slot.
- A move onto a free adjacent slot succeeds.
- An unknown appointment identifier is rejected.
- Existing booking behavior stays the same: overlapping bookings rejected, adjacent bookings allowed.

Expose rescheduling through the HTTP API.

Install, test and leave the project in a working state.
