import { Router } from 'express';
import { checkout, getOrders, getOrder } from '../controllers/order.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import { validateCreateOrder } from '../middleware/validators/order.validator.js';

const router = Router();

// Placed orders require Customer role
router.post('/', protect, hasRole('Customer'), validateCreateOrder, checkout);

// Getting orders lists or details supports Customer, Vendor, and Admin roles
router.get('/', protect, hasRole('Customer', 'Vendor', 'Admin'), getOrders);
router.get('/:id', protect, hasRole('Customer', 'Vendor', 'Admin'), getOrder);

export default router;
