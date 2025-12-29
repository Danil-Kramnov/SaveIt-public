-- Add currency column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'EUR';

-- Update existing users to EUR (default)
UPDATE users SET currency = 'EUR' WHERE currency IS NULL;