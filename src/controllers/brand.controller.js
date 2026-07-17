import * as brandService from '../services/brand.service.js';

export const getBrands = async (req, res, next) => {
  try {
    const result = await brandService.getAllBrands(req.query);
    res.status(200).json({
      status: 'success',
      results: result.brands.length,
      pagination: result.pagination,
      data: { brands: result.brands }
    });
  } catch (error) {
    next(error);
  }
};

export const getBrand = async (req, res, next) => {
  try {
    const brand = await brandService.getBrandById(req.params.id);
    res.status(200).json({
      status: 'success',
      data: { brand }
    });
  } catch (error) {
    next(error);
  }
};

export const createBrand = async (req, res, next) => {
  try {
    const brand = await brandService.createBrand(req.body);
    res.status(201).json({
      status: 'success',
      data: { brand }
    });
  } catch (error) {
    next(error);
  }
};

export const updateBrand = async (req, res, next) => {
  try {
    const brand = await brandService.updateBrand(req.params.id, req.body);
    res.status(200).json({
      status: 'success',
      data: { brand }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBrand = async (req, res, next) => {
  try {
    await brandService.deleteBrand(req.params.id);
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    next(error);
  }
};
