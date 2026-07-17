import { Router } from 'express';
import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/category.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import {
  validateCreateCategory,
  validateUpdateCategory
} from '../middleware/validators/category.validator.js';

const router = Router();

router.get('/', getCategories);
router.get('/:id', getCategory);

// Protected Admin-only write operations
router.post('/', protect, hasRole('Admin'), validateCreateCategory, createCategory);
router.put('/:id', protect, hasRole('Admin'), validateUpdateCategory, updateCategory);
router.delete('/:id', protect, hasRole('Admin'), deleteCategory);

export default router;
