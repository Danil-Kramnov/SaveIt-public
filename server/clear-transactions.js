import pool from './src/config/database.js';

async function clearAutoSyncedTransactions() {
  try {
    const result = await pool.query(
      'DELETE FROM transactions WHERE is_automated = true RETURNING id'
    );
    console.log(`✅ Deleted ${result.rowCount} auto-synced transactions`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

clearAutoSyncedTransactions();
