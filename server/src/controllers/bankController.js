import bankService from '../services/bankService.js';
import pool from '../config/database.js';

// Create link token for Plaid Link
export const createLinkToken = async (req, res) => {
  try {
    const userId = req.user.id;
    const linkToken = await bankService.createLinkToken(userId);
    
    res.json({ link_token: linkToken });
  } catch (error) {
    console.error('Link token creation error:', error);
    res.status(500).json({ error: 'Failed to create bank connection' });
  }
};

// Exchange public token and connect bank
export const connectBank = async (req, res) => {
  try {
    const { public_token } = req.body;
    const userId = req.user.id;
    
    if (!public_token) {
      return res.status(400).json({ error: 'Public token is required' });
    }

    const { accessToken, itemId, bankName } = await bankService.exchangePublicToken(public_token, userId);
    
    // Fetch and store accounts
    const accounts = await bankService.getAccounts(accessToken);
    
    for (const account of accounts) {
      await pool.query(
        `INSERT INTO bank_accounts (user_id, connection_id, account_id, name, type, subtype, balance, currency)
         VALUES ($1, (SELECT id FROM user_bank_connections WHERE item_id = $2 AND user_id = $1), $3, $4, $5, $6, $7, $8)
         ON CONFLICT (user_id, account_id) DO UPDATE SET balance = $7, last_updated = NOW()`,
        [userId, itemId, account.id, account.name, account.type, account.subtype, account.balance, account.currency]
      );
    }
    
    // Trigger initial transaction sync
    await syncTransactions(userId, accessToken, itemId, bankName);
    
    res.json({ 
      message: 'Bank connected successfully', 
      bank: bankName,
      accounts: accounts.length 
    });
  } catch (error) {
    console.error('Bank connection error:', error);
    res.status(500).json({ error: 'Failed to connect bank account' });
  }
};

// Get connected banks
export const getConnectedBanks = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT 
        bc.id, bc.bank_name, bc.item_id, bc.last_sync, bc.created_at,
        COUNT(ba.id) as account_count,
        SUM(ba.balance) as total_balance
       FROM user_bank_connections bc
       LEFT JOIN bank_accounts ba ON bc.id = ba.connection_id
       WHERE bc.user_id = $1 AND bc.active = true
       GROUP BY bc.id
       ORDER BY bc.created_at DESC`,
      [userId]
    );
    
    const banks = result.rows.map(bank => ({
      id: bank.id,
      name: bank.bank_name,
      itemId: bank.item_id,
      lastSync: bank.last_sync,
      connectedAt: bank.created_at,
      accountCount: parseInt(bank.account_count),
      totalBalance: parseFloat(bank.total_balance) || 0,
    }));

    res.json(banks);
  } catch (error) {
    console.error('Error fetching banks:', error);
    res.status(500).json({ error: 'Failed to fetch connected banks' });
  }
};

// Sync transactions for all connected banks
export const syncAllBanks = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const connections = await pool.query(
      'SELECT id, access_token, item_id, bank_name FROM user_bank_connections WHERE user_id = $1 AND active = true',
      [userId]
    );
    
    let totalTransactions = 0;
    
    for (const connection of connections.rows) {
      const accessToken = bankService.decrypt(connection.access_token);
      const count = await syncTransactions(userId, accessToken, connection.item_id, connection.bank_name);
      totalTransactions += count;
    }
    
    res.json({ 
      message: 'Sync completed', 
      transactionsSynced: totalTransactions 
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ error: 'Failed to sync banks' });
  }
};

// Disconnect a bank
export const disconnectBank = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Get connection details before deleting
    const connection = await pool.query(
      'SELECT id FROM user_bank_connections WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (connection.rows.length === 0) {
      return res.status(404).json({ error: 'Bank connection not found' });
    }

    // Delete all transactions from this bank's accounts
    await pool.query(
      `DELETE FROM transactions 
       WHERE user_id = $1 
       AND account_id IN (
         SELECT account_id FROM bank_accounts WHERE connection_id = $2
       )
       AND is_automated = true`,
      [userId, id]
    );

    // Delete bank accounts
    await pool.query(
      'DELETE FROM bank_accounts WHERE connection_id = $1 AND user_id = $2',
      [id, userId]
    );

    // Delete bank connection
    await pool.query(
      'DELETE FROM user_bank_connections WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    // Recalculate all budgets for this user
    await recalculateBudgets(userId);

    res.json({ message: 'Bank disconnected successfully' });
  } catch (error) {
    console.error('Disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect bank' });
  }
};

// Helper function to sync transactions
async function syncTransactions(userId, accessToken, itemId, bankName) {
  try {
    // Get last 90 days of transactions
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const transactions = await bankService.getTransactions(accessToken, startDate, endDate);

    let count = 0;
    for (const transaction of transactions) {
      // Store transaction
      await pool.query(
        `INSERT INTO transactions 
          (id, user_id, account_id, amount, description, category, date, merchant, is_automated, pending)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
         ON CONFLICT (id) DO UPDATE SET 
           amount = EXCLUDED.amount,
           pending = EXCLUDED.pending,
           account_id = EXCLUDED.account_id`,
        [
          transaction.id,
          userId,
          transaction.accountId,  // Add this!
          transaction.amount,
          transaction.description,
          transaction.category,
          transaction.date,
          transaction.merchant,
          transaction.pending
        ]
      );


      count++;
    }

    // Update last sync time
    await pool.query(
      'UPDATE user_bank_connections SET last_sync = NOW() WHERE item_id = $1 AND user_id = $2',
      [itemId, userId]
    );

    // Recalculate budgets after sync
    await recalculateBudgets(userId);

    return count;
  } catch (error) {
    console.error(`Error syncing transactions for ${bankName}:`, error);
    return 0;
  }
}

// Helper function to recalculate all budget spending
async function recalculateBudgets(userId) {
  try {
    // Reset all budgets to 0
    await pool.query(
      'UPDATE budgets SET spent = 0 WHERE user_id = $1',
      [userId]
    );

    // Recalculate spending for each budget
    const budgets = await pool.query(
      'SELECT id, category, start_date, end_date FROM budgets WHERE user_id = $1',
      [userId]
    );

    for (const budget of budgets.rows) {
      const result = await pool.query(
        `SELECT COALESCE(SUM(ABS(amount)), 0) as total
         FROM transactions
         WHERE user_id = $1 
         AND category = $2
         AND date >= $3
         AND date <= $4
         AND amount < 0
         AND NOT pending`,
        [userId, budget.category, budget.start_date, budget.end_date]
      );

      await pool.query(
        'UPDATE budgets SET spent = $1 WHERE id = $2',
        [parseFloat(result.rows[0].total), budget.id]
      );
    }
  } catch (error) {
    console.error('Error recalculating budgets:', error);
  }
}
