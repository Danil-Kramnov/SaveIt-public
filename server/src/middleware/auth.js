import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

// This function runs on every protected route
export const authenticateToken = async (req, res, next) => {
  try {
    // Get the token from the Authorization header
    // Header looks like: "Authorization: Bearer eyJhbGc..."
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    // If no token provided, reject the request
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    // Verify the token is valid and not expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get the user from the database using the ID from the token
    const result = await pool.query(
      'SELECT id, email, first_name, last_name FROM users WHERE id = $1',
      [decoded.userId]
    );

    // If user doesn't exist, reject
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Attach user info to the request for route handlers
    req.user = result.rows[0];
    
    // Continue to the route handler
    next();
  } catch (error) {
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(403).json({ error: 'Invalid token' });
  }
};
