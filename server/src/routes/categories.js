import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  updateCategoryOrder
} from '../controllers/categoryController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/categories - Get all categories
router.get('/', getCategories);

// POST /api/categories - Create category
router.post('/', createCategory);

// PUT /api/categories/reorder - Reorder categories
router.put('/reorder', updateCategoryOrder);

// PUT /api/categories/:id - Update category
router.put('/:id', updateCategory);

// DELETE /api/categories/:id - Delete category
router.delete('/:id', deleteCategory);

export default router;