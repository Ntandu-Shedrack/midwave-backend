import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateUpdateInventory = [
  body('quantity_available')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Quantity available must be a non-negative integer.'),
  body('reorder_level')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Reorder level must be a non-negative integer.'),
  validateRequest
];
