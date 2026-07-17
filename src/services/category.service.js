import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';

export const getAllCategories = async (query = {}) => {
  const { tree } = query;

  if (tree === 'true') {
    // Return hierarchical tree structure (only top-level parent categories with children nested)
    return db.Category.findAll({
      where: { parent_id: null },
      include: [
        {
          model: db.Category,
          as: 'children',
          include: [{ model: db.Category, as: 'children' }] // nested up to 3 levels
        }
      ]
    });
  }

  // Return flat list of categories
  return db.Category.findAll({
    include: [
      { model: db.Category, as: 'parent', attributes: ['id', 'name', 'slug'] }
    ]
  });
};

export const getCategoryById = async (id) => {
  const category = await db.Category.findByPk(id, {
    include: [
      { model: db.Category, as: 'parent', attributes: ['id', 'name', 'slug'] },
      { model: db.Category, as: 'children', attributes: ['id', 'name', 'slug'] }
    ]
  });

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  return category;
};

export const createCategory = async (data) => {
  const { name, parent_id, description, image_url } = data;

  if (parent_id) {
    const parent = await db.Category.findByPk(parent_id);
    if (!parent) {
      throw new AppError('Parent category does not exist.', 400);
    }
  }

  return db.Category.create({
    name,
    parent_id: parent_id || null,
    description,
    image_url
  });
};

export const updateCategory = async (id, data) => {
  const category = await db.Category.findByPk(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const { name, parent_id, description, image_url } = data;

  if (parent_id) {
    if (parent_id === id) {
      throw new AppError('A category cannot be its own parent.', 400);
    }
    const parent = await db.Category.findByPk(parent_id);
    if (!parent) {
      throw new AppError('Parent category does not exist.', 400);
    }
  }

  category.name = name !== undefined ? name : category.name;
  category.parent_id = parent_id !== undefined ? (parent_id || null) : category.parent_id;
  category.description = description !== undefined ? description : category.description;
  category.image_url = image_url !== undefined ? image_url : category.image_url;

  await category.save();
  return category;
};

export const deleteCategory = async (id) => {
  const category = await db.Category.findByPk(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  await category.destroy();
  return true;
};
