-- Migration: Add sort_order column to categories table for custom ordering

-- Add sort_order column (only if it doesn't exist)
ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order INTEGER;

-- Initialize existing categories with sequential order (per user)
-- System categories first (is_system=true), then alphabetically
-- Only update rows where sort_order is NULL
WITH numbered_categories AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY is_system DESC, name ASC) as row_num
  FROM categories
  WHERE sort_order IS NULL
)
UPDATE categories
SET sort_order = numbered_categories.row_num
FROM numbered_categories
WHERE categories.id = numbered_categories.id;

-- Add index for performance (only if it doesn't exist)
CREATE INDEX IF NOT EXISTS idx_categories_user_sort ON categories(user_id, sort_order);
