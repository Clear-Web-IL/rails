CREATE TABLE IF NOT EXISTS business (
  id text PRIMARY KEY,
  time_zone text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS services (
  id text PRIMARY KEY,
  name text NOT NULL,
  duration_minutes integer NOT NULL,
  CONSTRAINT services_duration_positive CHECK (duration_minutes > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS workers (
  id text PRIMARY KEY,
  name text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS worker_hours (
  worker_id text NOT NULL,
  weekday integer NOT NULL,
  start_minute integer NOT NULL,
  end_minute integer NOT NULL,
  CONSTRAINT worker_hours_pkey PRIMARY KEY (worker_id, weekday),
  CONSTRAINT worker_hours_weekday CHECK (weekday BETWEEN 1 AND 7),
  CONSTRAINT worker_hours_interval CHECK (
    start_minute >= 0 AND end_minute <= 1440 AND start_minute < end_minute
  )
);
--> statement-breakpoint
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS service_id text;
--> statement-breakpoint
UPDATE appointments SET service_id = 'cut' WHERE service_id IS NULL;
--> statement-breakpoint
ALTER TABLE appointments ALTER COLUMN service_id SET NOT NULL;
--> statement-breakpoint
INSERT INTO business (id, time_zone)
VALUES ('default', 'Asia/Jerusalem')
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
INSERT INTO services (id, name, duration_minutes)
VALUES
  ('cut', 'Cut', 30),
  ('style', 'Cut and style', 45)
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
INSERT INTO workers (id, name)
VALUES
  ('noa', 'Noa'),
  ('omar', 'Omar')
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
INSERT INTO worker_hours (worker_id, weekday, start_minute, end_minute)
VALUES
  ('noa', 2, 540, 1020),
  ('noa', 3, 540, 1020),
  ('noa', 4, 540, 1020),
  ('noa', 5, 540, 1020),
  ('noa', 6, 540, 1020),
  ('omar', 2, 660, 1140),
  ('omar', 3, 660, 1140),
  ('omar', 4, 660, 1140),
  ('omar', 5, 660, 1140),
  ('omar', 6, 660, 1140)
ON CONFLICT (worker_id, weekday) DO NOTHING;
