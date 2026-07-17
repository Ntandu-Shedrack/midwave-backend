import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';
import { Op } from 'sequelize';
import { getOrCreateVendorForUser } from './vendor.service.js';

export const getAllInventory = async (query = {}, user) => {
  const {
    product_id,
    variant_id,
    reorder_required,
    limit = 10,
    page = 1
  } = query;

  const offset = (page - 1) * limit;
  const whereClause = {};

  // Vendor role scoping
  if (user.role === 'Vendor') {
    const vendor = await getOrCreateVendorForUser(user);
    // Filter inventories where product belongs to vendor
    whereClause['$product.vendor_id$'] = vendor.id;
  }

  if (product_id) {
    whereClause.product_id = product_id;
  }
  if (variant_id) {
    whereClause.variant_id = variant_id;
  }
  if (reorder_required === 'true') {
    whereClause.quantity_available = {
      [Op.lte]: db.sequelize.col('reorder_level')
    };
  }

  const { count, rows } = await db.Inventory.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    include: [
      {
        model: db.Product,
        as: 'product',
        attributes: ['id', 'name', 'sku', 'vendor_id']
      },
      {
        model: db.ProductVariant,
        as: 'variant',
        attributes: ['id', 'sku', 'color', 'size']
      }
    ]
  });

  return {
    inventory: rows,
    pagination: {
      total: count,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      pages: Math.ceil(count / limit)
    }
  };
};

export const getInventoryById = async (id, user) => {
  const inventory = await db.Inventory.findByPk(id, {
    include: [
      {
        model: db.Product,
        as: 'product',
        attributes: ['id', 'name', 'sku', 'vendor_id']
      },
      {
        model: db.ProductVariant,
        as: 'variant',
        attributes: ['id', 'sku', 'color', 'size']
      }
    ]
  });

  if (!inventory) {
    throw new AppError('Inventory record not found.', 404);
  }

  // Check vendor ownership
  if (user.role === 'Vendor') {
    const vendor = await getOrCreateVendorForUser(user);
    if (inventory.product.vendor_id !== vendor.id) {
      throw new AppError('You do not have access to this inventory record.', 403);
    }
  }

  return inventory;
};

export const updateInventory = async (id, data, user) => {
  const inventory = await db.Inventory.findByPk(id, {
    include: [{ model: db.Product, as: 'product' }]
  });

  if (!inventory) {
    throw new AppError('Inventory record not found.', 404);
  }

  // Check vendor ownership
  if (user.role === 'Vendor') {
    const vendor = await getOrCreateVendorForUser(user);
    if (inventory.product.vendor_id !== vendor.id) {
      throw new AppError('You do not have permission to modify this inventory record.', 403);
    }
  }

  const { quantity_available, reorder_level } = data;

  return db.sequelize.transaction(async (t) => {
    if (quantity_available !== undefined) {
      inventory.quantity_available = quantity_available;

      // Sync variant stock_quantity if variant exists
      if (inventory.variant_id) {
        const variant = await db.ProductVariant.findByPk(inventory.variant_id, { transaction: t });
        if (variant) {
          variant.stock_quantity = quantity_available;
          await variant.save({ transaction: t });
        }
      }
    }

    if (reorder_level !== undefined) {
      inventory.reorder_level = reorder_level;
    }

    await inventory.save({ transaction: t });
    return inventory;
  });
};
