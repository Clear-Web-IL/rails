ALTER TABLE services ADD COLUMN IF NOT EXISTS name_he text NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE services
SET name_he = CASE
  WHEN id = 'cut' AND name = 'Cut' THEN 'תספורת'
  WHEN id = 'style' AND name = 'Cut and style' THEN 'תספורת ועיצוב'
  ELSE name_he
END
WHERE name_he = '';
