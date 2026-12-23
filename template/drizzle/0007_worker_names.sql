ALTER TABLE workers ADD COLUMN IF NOT EXISTS name_he text NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE workers
SET name_he = CASE
  WHEN id = 'noa' AND name = 'Noa' THEN 'נועה'
  WHEN id = 'omar' AND name = 'Omar' THEN 'עומר'
  ELSE name_he
END
WHERE name_he = '';
