ALTER TABLE appointments ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'booked';
--> statement-breakpoint
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_allowed;
--> statement-breakpoint
ALTER TABLE appointments
  ADD CONSTRAINT appointments_status_allowed
  CHECK (status IN ('booked', 'cancelled'));
--> statement-breakpoint
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_worker_interval_excl;
--> statement-breakpoint
ALTER TABLE appointments
  ADD CONSTRAINT appointments_worker_interval_excl
  EXCLUDE USING gist (
    worker_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (status = 'booked');
