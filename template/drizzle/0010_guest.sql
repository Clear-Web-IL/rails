ALTER TABLE identities ADD COLUMN IF NOT EXISTS guest boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE identities ADD COLUMN IF NOT EXISTS last_seen_at bigint;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS guest_booking_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS guest_retention_days integer NOT NULL DEFAULT 30;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS identity_identifiers (
  id text PRIMARY KEY,
  identity_id text NOT NULL,
  kind text NOT NULL,
  value text NOT NULL,
  verified_at bigint,
  CONSTRAINT identity_identifiers_kind_allowed CHECK (kind IN ('email', 'phone'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS identity_identifiers_value_unique ON identity_identifiers (kind, value);
--> statement-breakpoint
INSERT INTO identity_identifiers (id, identity_id, kind, value, verified_at)
SELECT id || '-email', id, 'email', email, 0
FROM identities
WHERE email IS NOT NULL
ON CONFLICT DO NOTHING;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS otp_challenges (
  id text PRIMARY KEY,
  kind text NOT NULL,
  value text NOT NULL,
  purpose text NOT NULL,
  code_hash text NOT NULL,
  expires_at bigint NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  consumed_at bigint
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS identity_verifications (
  token_hash text PRIMARY KEY,
  kind text NOT NULL,
  value text NOT NULL,
  purpose text NOT NULL,
  expires_at bigint NOT NULL,
  used_at bigint
);
