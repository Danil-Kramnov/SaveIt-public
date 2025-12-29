import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

// Helper function to generate JWT tokens
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Register a new user
export const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName, currency = 'EUR' } = req.body;

    // Check if email is already registered
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash the password (never store plain text passwords)
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create the user in the database
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, currency)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, currency, created_at`,
      [email.toLowerCase(), passwordHash, firstName, lastName, currency]
    );

    const user = result.rows[0];

    const defaultCategories = [
      'Rent', 'Utilities', 'Subscriptions', 'Food', 'Dining out',
      'Transportation', 'Health/medical', 'Household', 'Clothes',
      'Travel', 'Books', 'Personal', 'Gifts', 'Debt repayments', 'Income'
    ];

    for (const categoryName of defaultCategories) {
      await pool.query(
        'INSERT INTO categories (user_id, name, is_system) VALUES ($1, $2, true)',
        [user.id, categoryName]
      );
    }

    // Create default budgets for the new user
const defaultBudgets = [
  { category: 'Rent', amount: 450 },
  { category: 'Utilities', amount: 100 },
  { category: 'Subscriptions', amount: 50 },
  { category: 'Food', amount: 250 },
  { category: 'Dining out', amount: 50 },
  { category: 'Transportation', amount: 20 },
  { category: 'Health/medical', amount: 50 },
  { category: 'Household', amount: 20 },
  { category: 'Clothes', amount: 0 },
  { category: 'Travel', amount: 0 },
  { category: 'Books', amount: 0 },
  { category: 'Personal', amount: 20 },
  { category: 'Gifts', amount: 0 },
  { category: 'Debt repayments', amount: 0 },
  { category: 'Savings', amount: 200 },
];
    // Calculate current month's start and end dates
    const startDate = new Date();
    startDate.setDate(1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    // Insert each default budget
    for (const budget of defaultBudgets) {
      await pool.query(
        `INSERT INTO budgets (user_id, category, amount, period, start_date, end_date)
         VALUES ($1, $2, $3, 'monthly', $4, $5)`,
        [user.id, budget.category, budget.amount, startDate, endDate]
      );
    }

    // Generate JWT token
    const token = generateToken(user.id);

    // Send response
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        currency: user.currency,
      },
      token,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

// Login existing user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const result = await pool.query(
      'SELECT id, email, password_hash, first_name, last_name, currency FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = generateToken(user.id);

    // Send response
    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        currency: user.currency,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

// Get current user information
export const getCurrentUser = async (req, res) => {
  try {
    // req.user is set by the authenticateToken middleware
    const result = await pool.query(
      `SELECT 
        u.id, u.email, u.first_name, u.last_name, u.currency, u.created_at,
        COUNT(DISTINCT bc.id) as connected_banks,
        COUNT(DISTINCT t.id) as total_transactions
       FROM users u
       LEFT JOIN user_bank_connections bc ON u.id = bc.user_id AND bc.active = true
       LEFT JOIN transactions t ON u.id = t.user_id
       WHERE u.id = $1
       GROUP BY u.id`,
      [req.user.id]
    );

    const user = result.rows[0];

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      currency: user.currency,
      createdAt: user.created_at,
      connectedBanks: parseInt(user.connected_banks),
      totalTransactions: parseInt(user.total_transactions),
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user information' });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName } = req.body;
    const userId = req.user.id;

    // Update user's name in database
    const result = await pool.query(
      `UPDATE users 
       SET first_name = $1, last_name = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, email, first_name, last_name`,
      [firstName, lastName, userId]
    );

    const user = result.rows[0];

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

// Change user password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get current password hash from database
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    const user = result.rows[0];

    // Verify the current password is correct
    const validPassword = await bcrypt.compare(currentPassword, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash the new password
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update the password in database
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newPasswordHash, userId]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
};
