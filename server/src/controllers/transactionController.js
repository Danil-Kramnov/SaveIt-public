import pool from '../config/database.js';

// Get all transactions for logged-in user
export const getTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      `SELECT 
        id, amount, description, category, date, 
        merchant, is_automated, created_at
       FROM transactions 
       WHERE user_id = $1
       ORDER BY date DESC, created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const transactions = result.rows.map(t => ({
      id: t.id,
      amount: parseFloat(t.amount),
      description: t.description,
      category: t.category,
      date: t.date,
      merchant: t.merchant,
      type: parseFloat(t.amount) > 0 ? 'income' : 'expense',
      automated: t.is_automated,
      createdAt: t.created_at
    }));

    res.json(transactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

// Create a manual transaction
export const createTransaction = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount, description, category, date, merchant } = req.body;

    // Validate input
    if (!amount || !description || !category) {
      return res.status(400).json({ error: 'Amount, description, and category are required' });
    }

    // Generate unique ID for transaction
    const transactionId = `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const transactionDate = date || new Date().toISOString().split('T')[0];

    const result = await pool.query(
      `INSERT INTO transactions 
        (id, user_id, amount, description, category, date, merchant, is_automated)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false)
       RETURNING id, amount, description, category, date, merchant, created_at`,
      [transactionId, userId, amount, description, category, transactionDate, merchant]
    );

    const transaction = result.rows[0];

    // Update budget spent amount if it's an expense
    if (parseFloat(amount) < 0) {
      await pool.query(
        `UPDATE budgets 
         SET spent = spent + $1 
         WHERE user_id = $2 AND category = $3 
         AND start_date <= $4 AND end_date >= $4`,
        [Math.abs(parseFloat(amount)), userId, category, transactionDate]
      );
    }

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction: {
        id: transaction.id,
        amount: parseFloat(transaction.amount),
        description: transaction.description,
        category: transaction.category,
        date: transaction.date,
        merchant: transaction.merchant,
        type: parseFloat(transaction.amount) > 0 ? 'income' : 'expense'
      }
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
};

// Delete a transaction
export const deleteTransaction = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Get transaction details before deleting
    const transaction = await pool.query(
      'SELECT amount, category, date FROM transactions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (transaction.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const { amount, category, date } = transaction.rows[0];

    // Delete the transaction
    await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    // Update budget spent amount if it was an expense
    if (parseFloat(amount) < 0) {
      await pool.query(
        `UPDATE budgets 
         SET spent = spent - $1 
         WHERE user_id = $2 AND category = $3 
         AND start_date <= $4 AND end_date >= $4`,
        [Math.abs(parseFloat(amount)), userId, category, date]
      );
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
};

// Get monthly statistics
export const getMonthlyStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { year, month } = req.query;
    
    const targetYear = year || new Date().getFullYear();
    const targetMonth = month || new Date().getMonth() + 1;

    const result = await pool.query(
      `SELECT 
        category,
        COUNT(*) as transaction_count,
        SUM(ABS(amount)) as total_amount,
        AVG(ABS(amount)) as avg_amount
       FROM transactions 
       WHERE user_id = $1 
       AND amount < 0 
       AND EXTRACT(MONTH FROM date) = $2 
       AND EXTRACT(YEAR FROM date) = $3
       GROUP BY category
       ORDER BY total_amount DESC`,
      [userId, targetMonth, targetYear]
    );

    const totalExpenses = result.rows.reduce((sum, row) => sum + parseFloat(row.total_amount), 0);

    const categoryStats = result.rows.map(row => ({
      category: row.category,
      amount: parseFloat(row.total_amount),
      count: parseInt(row.transaction_count),
      average: parseFloat(row.avg_amount),
      percentage: totalExpenses > 0 ? (parseFloat(row.total_amount) / totalExpenses) * 100 : 0
    }));

    res.json({
      month: parseInt(targetMonth),
      year: parseInt(targetYear),
      totalExpenses,
      categories: categoryStats
    });
  } catch (error) {
    console.error('Get monthly stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
};
