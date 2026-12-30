CREATE TABLE IF NOT EXISTS workers (
  id text PRIMARY KEY,
  name text NOT NULL,
  name_he text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT ''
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
CREATE TABLE IF NOT EXISTS staff_assignments (
  identity_id text NOT NULL,
  worker_id text NOT NULL,
  CONSTRAINT staff_assignments_pkey PRIMARY KEY (identity_id, worker_id)
);
--> statement-breakpoint
INSERT INTO workers (id, name, name_he)
VALUES
  ('noa', 'Noa', 'נועה'),
  ('omar', 'Omar', 'עומר')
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
--> statement-breakpoint
INSERT INTO staff_assignments (identity_id, worker_id)
VALUES
  ('noa-staff', 'noa'),
  ('omar-staff', 'omar')
ON CONFLICT (identity_id, worker_id) DO NOTHING;
