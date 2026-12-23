ALTER TABLE business ADD COLUMN IF NOT EXISTS booking_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS cancellation_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS reschedule_enabled boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS change_cutoff_minutes integer NOT NULL DEFAULT 120;
--> statement-breakpoint
ALTER TABLE business ADD COLUMN IF NOT EXISTS worker_mode text NOT NULL DEFAULT 'multiple';
