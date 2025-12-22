import express from 'express';
import { 
  getTransactions, 
  createTransaction, 
  deleteTransaction,
  getMonthlyStats
} from '../controllers/transactionController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/transactions - Get all transactions for user
router.get('/', getTransactions);

// POST /api/transactions - Create manual transaction
router.post('/', createTransaction);

// DELETE /api/transactions/:id - Delete transaction
router.delete('/:id', deleteTransaction);

// GET /api/transactions/stats/monthly - Get monthly statistics
router.get('/stats/monthly', getMonthlyStats);

export default router;
