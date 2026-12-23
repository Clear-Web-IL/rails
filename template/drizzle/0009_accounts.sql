ALTER TABLE identities ALTER COLUMN token_hash DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE identities ADD COLUMN IF NOT EXISTS email text;
--> statement-breakpoint
ALTER TABLE identities ADD COLUMN IF NOT EXISTS password_hash text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS identities_email_unique ON identities (email);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  identity_id text NOT NULL,
  expires_at bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS recoveries (
  token_hash text PRIMARY KEY,
  identity_id text NOT NULL,
  expires_at bigint NOT NULL,
  used_at bigint
);
