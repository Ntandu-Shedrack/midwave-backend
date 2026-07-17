import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateCheckoutPayment = [
  body('order_id')
    .isUUID()
    .withMessage('Valid Order ID is required.'),
  body('payment_method')
    .isIn(['Card', 'Mobile Money'])
    .withMessage('Payment method must be Card or Mobile Money.'),
  body('provider')
    .if(body('payment_method').equals('Mobile Money'))
    .isIn(['M-Pesa', 'Tigo Pesa', 'Airtel Money', 'HaloPesa'])
    .withMessage('Provider must be M-Pesa, Tigo Pesa, Airtel Money, or HaloPesa.'),
  body('phone_number')
    .if(body('payment_method').equals('Mobile Money'))
    .notEmpty()
    .withMessage('Phone number is required for Mobile Money.'),
  validateRequest
];
