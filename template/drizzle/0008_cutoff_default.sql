ALTER TABLE business ALTER COLUMN change_cutoff_minutes SET DEFAULT 0;
--> statement-breakpoint
UPDATE business
SET change_cutoff_minutes = 0
WHERE change_cutoff_minutes = 120;
