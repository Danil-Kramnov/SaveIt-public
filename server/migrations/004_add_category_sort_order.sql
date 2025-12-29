-- Migration: Add sort_order column to categories table for custom ordering

-- Add sort_order column
ALTER TABLE categories ADD COLUMN sort_order INTEGER;

-- Initialize existing categories with sequential order (per user)
-- System categories first (is_system=true), then alphabetically
WITH numbered_categories AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY is_system DESC, name ASC) as row_num
  FROM categories
)
UPDATE categories
SET sort_order = numbered_categories.row_num
FROM numbered_categories
WHERE categories.id = numbered_categories.id;

-- Add index for performance (common query: ORDER BY sort_order)
CREATE INDEX idx_categories_user_sort ON categories(user_id, sort_order);
