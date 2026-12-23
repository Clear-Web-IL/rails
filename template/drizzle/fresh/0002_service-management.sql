CREATE TABLE IF NOT EXISTS services (
  id text PRIMARY KEY,
  name text NOT NULL,
  duration_minutes integer NOT NULL,
  CONSTRAINT services_duration_positive CHECK (duration_minutes > 0)
);
--> statement-breakpoint
INSERT INTO services (id, name, duration_minutes)
VALUES
  ('cut', 'Cut', 30),
  ('style', 'Cut and style', 45)
ON CONFLICT (id) DO NOTHING;
