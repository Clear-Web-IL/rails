ALTER TABLE appointments ADD COLUMN IF NOT EXISTS owner_id text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS identities (
  id text PRIMARY KEY,
  role text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  CONSTRAINT identities_role_allowed CHECK (role IN ('customer', 'worker', 'administrator'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS staff_assignments (
  identity_id text NOT NULL,
  worker_id text NOT NULL,
  CONSTRAINT staff_assignments_pkey PRIMARY KEY (identity_id, worker_id)
);
--> statement-breakpoint
INSERT INTO identities (id, role, token_hash)
VALUES
  ('dana', 'customer', '5b96d900f812f3b3c919a087cfa3da929bdb45ff2f66b85bc7c6a4389441d5aa'),
  ('yael', 'customer', 'a4ec91ca0a47730e40d0f63e083bd5c7311394d043442ea18c40ae61cc524648'),
  ('noa-staff', 'worker', '0828ce14c8a02c54e12a0da0bf9e01eb8bcaefec1e98a3acd13929135bd85a0f'),
  ('omar-staff', 'worker', '467fb8746832261b6a6936a3eb9ef0a6a95512ebef51ca9c47c05e63c3aa4e71'),
  ('admin', 'administrator', '8aa203921e9b2adba121fbbe07504a30a9c1a647dd4961c1a355947280016649')
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
INSERT INTO staff_assignments (identity_id, worker_id)
VALUES
  ('noa-staff', 'noa'),
  ('omar-staff', 'omar')
ON CONFLICT (identity_id, worker_id) DO NOTHING;
