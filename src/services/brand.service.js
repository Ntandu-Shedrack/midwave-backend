import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';
import { Op } from 'sequelize';

export const getAllBrands = async (query = {}) => {
  const { search, limit = 10, page = 1 } = query;
  const offset = (page - 1) * limit;

  const whereClause = {};
  if (search) {
    whereClause.name = { [Op.iLike]: `%${search}%` };
  }

  const { count, rows } = await db.Brand.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    order: [['name', 'ASC']]
  });

  return {
    brands: rows,
    pagination: {
      total: count,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      pages: Math.ceil(count / limit)
    }
  };
};

export const getBrandById = async (id) => {
  const brand = await db.Brand.findByPk(id);
  if (!brand) {
    throw new AppError('Brand not found.', 404);
  }
  return brand;
};

export const createBrand = async (data) => {
  const { name, logo, description } = data;
  return db.Brand.create({ name, logo, description });
};

export const updateBrand = async (id, data) => {
  const brand = await db.Brand.findByPk(id);
  if (!brand) {
    throw new AppError('Brand not found.', 404);
  }

  const { name, logo, description } = data;
  brand.name = name !== undefined ? name : brand.name;
  brand.logo = logo !== undefined ? logo : brand.logo;
  brand.description = description !== undefined ? description : brand.description;

  await brand.save();
  return brand;
};

export const deleteBrand = async (id) => {
  const brand = await db.Brand.findByPk(id);
  if (!brand) {
    throw new AppError('Brand not found.', 404);
  }
  await brand.destroy();
  return true;
};
