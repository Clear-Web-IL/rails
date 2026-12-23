CREATE TABLE IF NOT EXISTS customers (
  id text PRIMARY KEY,
  display_name text NOT NULL,
  phone text NOT NULL DEFAULT ''
);
--> statement-breakpoint
INSERT INTO customers (id, display_name, phone)
VALUES
  ('dana', 'Dana', ''),
  ('yael', 'Yael', '')
ON CONFLICT (id) DO NOTHING;
