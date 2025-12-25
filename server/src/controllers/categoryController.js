import pool from '../config/database.js';

// Get all categories for user (system + custom)
export const getCategories = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT id, name, icon, color, is_system, created_at
       FROM categories 
       WHERE user_id = $1
       ORDER BY is_system DESC, name ASC`,
      [userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
};

// Create custom category
export const createCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, icon, color } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    
    // Check if category already exists
    const existing = await pool.query(
      'SELECT id FROM categories WHERE user_id = $1 AND LOWER(name) = LOWER($2)',
      [userId, name]
    );
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Category already exists' });
    }
    
    const result = await pool.query(
      `INSERT INTO categories (user_id, name, icon, color, is_system)
       VALUES ($1, $2, $3, $4, false)
       RETURNING *`,
      [userId, name, icon, color]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
};

// Update category
export const updateCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { name, icon, color } = req.body;
    
    // Check if it's a system category
    const category = await pool.query(
      'SELECT is_system FROM categories WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    
    if (category.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    if (category.rows[0].is_system) {
      return res.status(403).json({ error: 'Cannot edit system categories' });
    }
    
    const result = await pool.query(
      `UPDATE categories 
       SET name = COALESCE($1, name), 
           icon = COALESCE($2, icon),
           color = COALESCE($3, color)
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [name, icon, color, id, userId]
    );
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
};

// Delete category
export const deleteCategory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    // Check if it's a system category
    const category = await pool.query(
      'SELECT is_system, name FROM categories WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    
    if (category.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    if (category.rows[0].is_system) {
      return res.status(403).json({ error: 'Cannot delete system categories' });
    }
    
    // Check if category is in use
    const inUse = await pool.query(
      'SELECT COUNT(*) as count FROM transactions WHERE user_id = $1 AND category = $2',
      [userId, category.rows[0].name]
    );
    
    if (parseInt(inUse.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category that has transactions. Reassign transactions first.' 
      });
    }
    
    await pool.query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
};