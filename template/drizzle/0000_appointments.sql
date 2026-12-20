CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY,
  worker_id text NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  CONSTRAINT appointments_interval_ordered CHECK (start_at < end_at)
);
--> statement-breakpoint
ALTER TABLE appointments
  ADD CONSTRAINT appointments_worker_interval_excl
  EXCLUDE USING gist (
    worker_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  );
