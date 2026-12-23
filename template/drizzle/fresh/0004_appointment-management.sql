CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY,
  worker_id text NOT NULL,
  service_id text NOT NULL,
  owner_id text,
  status text NOT NULL DEFAULT 'booked',
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  CONSTRAINT appointments_interval_ordered CHECK (start_at < end_at),
  CONSTRAINT appointments_status_allowed CHECK (status IN ('booked', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE appointments
  ADD CONSTRAINT appointments_worker_interval_excl
  EXCLUDE USING gist (
    worker_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (status = 'booked');
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS booking_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS cancellation_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS reschedule_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS change_cutoff_minutes integer NOT NULL DEFAULT 120;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS worker_mode text NOT NULL DEFAULT 'multiple';
