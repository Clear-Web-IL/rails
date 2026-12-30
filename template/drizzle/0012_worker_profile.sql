ALTER TABLE workers ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE workers ADD COLUMN IF NOT EXISTS image text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE workers ADD COLUMN IF NOT EXISTS bio text NOT NULL DEFAULT '';
