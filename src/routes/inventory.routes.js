import { Router } from 'express';
import {
  getInventoryList,
  getInventoryDetail,
  updateInventoryItem
} from '../controllers/inventory.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import { validateUpdateInventory } from '../middleware/validators/inventory.validator.js';

const router = Router();

// Only Vendors and Admins can query or adjust inventory
router.use(protect, hasRole('Vendor', 'Admin'));

router.get('/', getInventoryList);
router.get('/:id', getInventoryDetail);
router.put('/:id', validateUpdateInventory, updateInventoryItem);

export default router;
