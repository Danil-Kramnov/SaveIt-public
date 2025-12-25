-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    color VARCHAR(20),
    is_system BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, name)
);

-- Seed default categories for existing users
INSERT INTO categories (user_id, name, is_system)
SELECT u.id, cat.name, true
FROM users u
CROSS JOIN (
    VALUES 
        ('Rent'), ('Utilities'), ('Subscriptions'), ('Food'), ('Dining out'),
        ('Transportation'), ('Health/medical'), ('Household'), ('Clothes'),
        ('Travel'), ('Books'), ('Personal'), ('Gifts'), ('Debt repayments'),
        ('Income')
) AS cat(name)
ON CONFLICT (user_id, name) DO NOTHING;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user_id);