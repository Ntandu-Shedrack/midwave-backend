import { Router } from 'express';
import {
  getCart,
  addItem,
  updateItem,
  removeItem,
  emptyCart
} from '../controllers/cart.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import {
  validateAddToCart,
  validateUpdateCartItem
} from '../middleware/validators/cart.validator.js';

const router = Router();

router.use(protect, hasRole('Customer'));

router.get('/', getCart);
router.post('/items', validateAddToCart, addItem);
router.put('/items/:itemId', validateUpdateCartItem, updateItem);
router.delete('/items/:itemId', removeItem);
router.delete('/', emptyCart);

export default router;
