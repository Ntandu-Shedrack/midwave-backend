import { Router } from 'express';
import {
  getBrands,
  getBrand,
  createBrand,
  updateBrand,
  deleteBrand
} from '../controllers/brand.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import {
  validateCreateBrand,
  validateUpdateBrand
} from '../middleware/validators/brand.validator.js';

const router = Router();

router.get('/', getBrands);
router.get('/:id', getBrand);

// Protected Admin-only write operations
router.post('/', protect, hasRole('Admin'), validateCreateBrand, createBrand);
router.put('/:id', protect, hasRole('Admin'), validateUpdateBrand, updateBrand);
router.delete('/:id', protect, hasRole('Admin'), deleteBrand);

export default router;
