ALTER TABLE services ADD COLUMN IF NOT EXISTS price_cents integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE services ADD COLUMN IF NOT EXISTS image text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE services ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE services DROP CONSTRAINT IF EXISTS services_price_nonnegative;
--> statement-breakpoint
ALTER TABLE services ADD CONSTRAINT services_price_nonnegative CHECK (price_cents >= 0);
