import pool from './src/config/database.js';

async function resetBudgets() {
  try {
    // Reset all budget spending to 0
    const result = await pool.query(
      'UPDATE budgets SET spent = 0 RETURNING id'
    );
    console.log(`✅ Reset ${result.rowCount} budgets`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

resetBudgets();