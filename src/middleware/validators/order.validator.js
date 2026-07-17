import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateCreateOrder = [
  body('address_id')
    .isUUID()
    .withMessage('Valid Address ID is required.'),
  body('notes')
    .optional({ nullable: true })
    .trim(),
  body('discount_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount amount must be non-negative.'),
  body('shipping_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Shipping amount must be non-negative.'),
  validateRequest
];
