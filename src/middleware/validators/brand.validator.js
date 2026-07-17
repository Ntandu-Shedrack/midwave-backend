import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateCreateBrand = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Brand name is required.'),
  body('logo')
    .optional({ nullable: true })
    .trim(),
  body('description')
    .optional({ nullable: true })
    .trim(),
  validateRequest
];

export const validateUpdateBrand = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Brand name cannot be empty.'),
  body('logo')
    .optional({ nullable: true })
    .trim(),
  body('description')
    .optional({ nullable: true })
    .trim(),
  validateRequest
];
