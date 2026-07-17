import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateAddToCart = [
  body('product_id')
    .isUUID()
    .withMessage('Valid Product ID is required.'),
  body('variant_id')
    .optional({ nullable: true })
    .isUUID()
    .withMessage('Variant ID must be a valid UUID.'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be an integer of at least 1.'),
  validateRequest
];

export const validateUpdateCartItem = [
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be an integer of at least 1.'),
  validateRequest
];
