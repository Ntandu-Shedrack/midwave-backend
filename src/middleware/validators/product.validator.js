import { body } from 'express-validator';
import validateRequest from '../validators.js';

export const validateCreateProduct = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required.'),
  body('sku')
    .trim()
    .notEmpty()
    .withMessage('Product SKU is required.'),
  body('category_id')
    .isUUID()
    .withMessage('Valid Category ID is required.'),
  body('brand_id')
    .optional({ nullable: true, checkFalsy: true })
    .isUUID()
    .withMessage('Brand ID must be a valid UUID.'),
  body('vendor_id')
    .optional()
    .isUUID()
    .withMessage('Vendor ID must be a valid UUID.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Product description is required.'),
  body('short_description')
    .optional({ nullable: true })
    .trim(),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number.'),
  body('sale_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Sale price must be a positive number.'),
  body('cost_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Cost price must be a positive number.'),
  body('weight')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number.'),
  body('status')
    .optional()
    .isIn(['Draft', 'Active', 'Archived'])
    .withMessage('Status must be Draft, Active, or Archived.'),
  body('featured')
    .optional()
    .isBoolean()
    .withMessage('Featured must be a boolean.'),
  body('images')
    .optional()
    .isArray()
    .withMessage('Images must be an array of image objects.'),
  body('images.*.image_url')
    .if(body('images').exists())
    .notEmpty()
    .withMessage('Image URL is required for each image.'),
  body('images.*.sort_order')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer.'),
  body('variants')
    .optional()
    .isArray()
    .withMessage('Variants must be an array of variant objects.'),
  body('variants.*.sku')
    .if(body('variants').exists())
    .notEmpty()
    .withMessage('SKU is required for each variant.'),
  body('variants.*.color')
    .optional({ nullable: true }),
  body('variants.*.size')
    .optional({ nullable: true }),
  body('variants.*.price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Variant price must be a positive number.'),
  body('variants.*.sale_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Variant sale price must be a positive number.'),
  body('variants.*.stock_quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Variant stock quantity must be a non-negative integer.'),
  validateRequest
];

export const validateUpdateProduct = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product name cannot be empty.'),
  body('sku')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product SKU cannot be empty.'),
  body('category_id')
    .optional()
    .isUUID()
    .withMessage('Category ID must be a valid UUID.'),
  body('brand_id')
    .optional({ nullable: true, checkFalsy: true })
    .isUUID()
    .withMessage('Brand ID must be a valid UUID.'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product description cannot be empty.'),
  body('short_description')
    .optional({ nullable: true })
    .trim(),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number.'),
  body('sale_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Sale price must be a positive number.'),
  body('cost_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Cost price must be a positive number.'),
  body('weight')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number.'),
  body('status')
    .optional()
    .isIn(['Draft', 'Active', 'Archived'])
    .withMessage('Status must be Draft, Active, or Archived.'),
  body('featured')
    .optional()
    .isBoolean()
    .withMessage('Featured must be a boolean.'),
  validateRequest
];

export const validateAddProductVariant = [
  body('sku')
    .trim()
    .notEmpty()
    .withMessage('Variant SKU is required.'),
  body('color')
    .optional({ nullable: true }),
  body('size')
    .optional({ nullable: true }),
  body('price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Variant price must be a positive number.'),
  body('sale_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Variant sale price must be a positive number.'),
  body('stock_quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Variant stock quantity must be a non-negative integer.'),
  validateRequest
];

export const validateAddProductImage = [
  body('image_url')
    .notEmpty()
    .withMessage('Image URL is required.'),
  body('sort_order')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer.'),
  validateRequest
];
