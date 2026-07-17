import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateCreateCategory = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required.'),
  body('parent_id')
    .optional({ nullable: true, checkFalsy: true })
    .isUUID()
    .withMessage('Parent category ID must be a valid UUID.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
  body('image_url')
    .optional({ nullable: true })
    .trim(),
  validateRequest
];

export const validateUpdateCategory = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category name cannot be empty.'),
  body('parent_id')
    .optional({ nullable: true, checkFalsy: true })
    .isUUID()
    .withMessage('Parent category ID must be a valid UUID.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
  body('image_url')
    .optional({ nullable: true })
    .trim(),
  validateRequest
];
