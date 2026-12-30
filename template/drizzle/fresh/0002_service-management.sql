CREATE TABLE IF NOT EXISTS services (
  id text PRIMARY KEY,
  name text NOT NULL,
  name_he text NOT NULL DEFAULT '',
  duration_minutes integer NOT NULL,
  price_cents integer NOT NULL DEFAULT 0,
  image text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  CONSTRAINT services_duration_positive CHECK (duration_minutes > 0),
  CONSTRAINT services_price_nonnegative CHECK (price_cents >= 0)
);
--> statement-breakpoint
INSERT INTO services (id, name, name_he, duration_minutes)
VALUES
  ('cut', 'Cut', 'תספורת', 30),
  ('style', 'Cut and style', 'תספורת ועיצוב', 45)
ON CONFLICT (id) DO NOTHING;
