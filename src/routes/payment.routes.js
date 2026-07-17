import { Router } from 'express';
import { processCheckout, getPayment } from '../controllers/payment.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import { validateCheckoutPayment } from '../middleware/validators/payment.validator.js';

const router = Router();

router.post('/checkout', protect, hasRole('Customer'), validateCheckoutPayment, processCheckout);
router.get('/:id', protect, hasRole('Customer', 'Admin'), getPayment);

export default router;
