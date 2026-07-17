import { Router } from 'express';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addVariant,
  updateVariant,
  deleteVariant,
  addImage,
  deleteImage
} from '../controllers/product.controller.js';
import { protect, hasRole } from '../middleware/auth.js';
import {
  validateCreateProduct,
  validateUpdateProduct,
  validateAddProductVariant,
  validateAddProductImage
} from '../middleware/validators/product.validator.js';

const router = Router();

// Public read operations
router.get('/', getProducts);
router.get('/:id', getProduct);

// Protected write operations: Admins & Vendors only
router.post('/', protect, hasRole('Vendor', 'Admin'), validateCreateProduct, createProduct);
router.put('/:id', protect, hasRole('Vendor', 'Admin'), validateUpdateProduct, updateProduct);
router.delete('/:id', protect, hasRole('Vendor', 'Admin'), deleteProduct);

// Sub-resources: Variants
router.post(
  '/:productId/variants',
  protect,
  hasRole('Vendor', 'Admin'),
  validateAddProductVariant,
  addVariant
);
router.put(
  '/:productId/variants/:variantId',
  protect,
  hasRole('Vendor', 'Admin'),
  validateAddProductVariant,
  updateVariant
);
router.delete(
  '/:productId/variants/:variantId',
  protect,
  hasRole('Vendor', 'Admin'),
  deleteVariant
);

// Sub-resources: Images
router.post(
  '/:productId/images',
  protect,
  hasRole('Vendor', 'Admin'),
  validateAddProductImage,
  addImage
);
router.delete(
  '/:productId/images/:imageId',
  protect,
  hasRole('Vendor', 'Admin'),
  deleteImage
);

export default router;
