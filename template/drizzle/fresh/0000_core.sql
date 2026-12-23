CREATE TABLE IF NOT EXISTS business (
  id text PRIMARY KEY,
  time_zone text NOT NULL,
  booking_enabled boolean NOT NULL DEFAULT true,
  cancellation_enabled boolean NOT NULL DEFAULT true,
  reschedule_enabled boolean NOT NULL DEFAULT true,
  change_cutoff_minutes integer NOT NULL DEFAULT 120,
  worker_mode text NOT NULL DEFAULT 'multiple'
);
