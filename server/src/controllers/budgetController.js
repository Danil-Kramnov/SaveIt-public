import pool from '../config/database.js';

// Get all budgets for logged-in user
export const getBudgets = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT 
        id, category, amount, spent, period, 
        start_date, end_date, created_at
       FROM budgets 
       WHERE user_id = $1
       ORDER BY category`,
      [userId]
    );

    // Calculate remaining for each budget
    const budgets = result.rows.map(budget => ({
      id: budget.id,
      category: budget.category,
      amount: parseFloat(budget.amount),
      spent: parseFloat(budget.spent),
      remaining: parseFloat(budget.amount) - parseFloat(budget.spent),
      period: budget.period,
      startDate: budget.start_date,
      endDate: budget.end_date,
      percentage: parseFloat(budget.amount) > 0 
          ? (parseFloat(budget.spent) / parseFloat(budget.amount)) * 100 
          : 0
    }));

    res.json(budgets);
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
};

// Create a new budget
export const createBudget = async (req, res) => {
  try {
    const userId = req.user.id;
    const { category, amount, period } = req.body;

    // Validate input
    if (!category || !amount || !period) {
      return res.status(400).json({ error: 'Category, amount, and period are required' });
    }

    // Calculate start and end dates based on period
    const startDate = new Date();
    startDate.setDate(1); // First day of current month
    
    let endDate = new Date();
    if (period === 'monthly') {
      endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    } else if (period === 'weekly') {
      endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'yearly') {
      endDate = new Date(startDate.getFullYear(), 11, 31);
    }

    const result = await pool.query(
      `INSERT INTO budgets (user_id, category, amount, period, start_date, end_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, category, amount, spent, period, start_date, end_date`,
      [userId, category, amount, period, startDate, endDate]
    );

    const budget = result.rows[0];

    res.status(201).json({
      message: 'Budget created successfully',
      budget: {
        id: budget.id,
        category: budget.category,
        amount: parseFloat(budget.amount),
        spent: parseFloat(budget.spent),
        remaining: parseFloat(budget.amount) - parseFloat(budget.spent),
        period: budget.period,
        startDate: budget.start_date,
        endDate: budget.end_date
      }
    });
  } catch (error) {
    console.error('Create budget error:', error);
    res.status(500).json({ error: 'Failed to create budget' });
  }
};

// Update a budget
export const updateBudget = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { amount, category } = req.body;

    const result = await pool.query(
      `UPDATE budgets 
       SET amount = COALESCE($1, amount), 
           category = COALESCE($2, category),
           updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING id, category, amount, spent, period, start_date, end_date`,
      [amount, category, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    const budget = result.rows[0];

    res.json({
      message: 'Budget updated successfully',
      budget: {
        id: budget.id,
        category: budget.category,
        amount: parseFloat(budget.amount),
        spent: parseFloat(budget.spent),
        remaining: parseFloat(budget.amount) - parseFloat(budget.spent),
        period: budget.period
      }
    });
  } catch (error) {
    console.error('Update budget error:', error);
    res.status(500).json({ error: 'Failed to update budget' });
  }
};

// Delete a budget
export const deleteBudget = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
};
