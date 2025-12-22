import express from 'express';
import { 
  getBudgets, 
  createBudget, 
  updateBudget, 
  deleteBudget 
} from '../controllers/budgetController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/budgets - Get all budgets for user
router.get('/', getBudgets);

// POST /api/budgets - Create new budget
router.post('/', createBudget);

// PUT /api/budgets/:id - Update budget
router.put('/:id', updateBudget);

// DELETE /api/budgets/:id - Delete budget
router.delete('/:id', deleteBudget);

export default router;
