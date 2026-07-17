import * as productService from '../services/product.service.js';

export const getProducts = async (req, res, next) => {
  try {
    const result = await productService.getAllProducts(req.query);
    res.status(200).json({
      status: 'success',
      results: result.products.length,
      pagination: result.pagination,
      data: { products: result.products }
    });
  } catch (error) {
    next(error);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const product = await productService.getProductById(req.params.id);
    res.status(200).json({
      status: 'success',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body, req.user);
    res.status(201).json({
      status: 'success',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body, req.user);
    res.status(200).json({
      status: 'success',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id, req.user);
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    next(error);
  }
};

// Sub-resources: Variants
export const addVariant = async (req, res, next) => {
  try {
    const variant = await productService.addProductVariant(req.params.productId, req.body, req.user);
    res.status(201).json({
      status: 'success',
      data: { variant }
    });
  } catch (error) {
    next(error);
  }
};

export const updateVariant = async (req, res, next) => {
  try {
    const variant = await productService.updateProductVariant(
      req.params.productId,
      req.params.variantId,
      req.body,
      req.user
    );
    res.status(200).json({
      status: 'success',
      data: { variant }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteVariant = async (req, res, next) => {
  try {
    await productService.deleteProductVariant(req.params.productId, req.params.variantId, req.user);
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    next(error);
  }
};

// Sub-resources: Images
export const addImage = async (req, res, next) => {
  try {
    const image = await productService.addProductImage(req.params.productId, req.body, req.user);
    res.status(201).json({
      status: 'success',
      data: { image }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteImage = async (req, res, next) => {
  try {
    await productService.deleteProductImage(req.params.productId, req.params.imageId, req.user);
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    next(error);
  }
};
