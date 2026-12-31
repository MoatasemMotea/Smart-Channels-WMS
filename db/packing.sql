-- Additive upgrade for existing training environments. No changes to stock rows.
ALTER TABLE dispatch ADD COLUMN IF NOT EXISTS recipient text;
ALTER TABLE dispatch ADD COLUMN IF NOT EXISTS packing jsonb;
