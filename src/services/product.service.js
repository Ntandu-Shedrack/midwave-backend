import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';
import { Op } from 'sequelize';
import { getOrCreateVendorForUser } from './vendor.service.js';

export const getAllProducts = async (query = {}) => {
  const {
    category,
    brand,
    vendor,
    search,
    minPrice,
    maxPrice,
    status = 'Active',
    featured,
    sort = 'created_at-desc',
    limit = 10,
    page = 1
  } = query;

  const offset = (page - 1) * limit;
  const whereClause = {};

  // Apply basic filters
  if (status) {
    whereClause.status = status;
  }
  if (featured !== undefined) {
    whereClause.featured = featured === 'true';
  }
  if (vendor) {
    whereClause.vendor_id = vendor;
  }
  if (category) {
    whereClause.category_id = category;
  }
  if (brand) {
    whereClause.brand_id = brand;
  }

  // Price range filters
  if (minPrice || maxPrice) {
    whereClause.price = {};
    if (minPrice) whereClause.price[Op.gte] = parseFloat(minPrice);
    if (maxPrice) whereClause.price[Op.lte] = parseFloat(maxPrice);
  }

  // Search keyword filter
  if (search) {
    whereClause[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
      { sku: { [Op.iLike]: `%${search}%` } }
    ];
  }

  // Sorting parser
  const [sortField, sortOrder] = sort.split('-');
  const allowedSortFields = ['price', 'created_at', 'name'];
  const orderField = allowedSortFields.includes(sortField) ? sortField : 'created_at';
  const orderDirection = ['asc', 'desc'].includes(sortOrder?.toLowerCase())
    ? sortOrder.toUpperCase()
    : 'DESC';

  const { count, rows } = await db.Product.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    order: [[orderField, orderDirection]],
    include: [
      { model: db.Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: db.Brand, as: 'brand', attributes: ['id', 'name', 'slug'] },
      { model: db.Vendor, as: 'vendor', attributes: ['id', 'business_name'] },
      { model: db.ProductImage, as: 'images', attributes: ['id', 'image_url', 'sort_order'] },
      {
        model: db.ProductVariant,
        as: 'variants',
        include: [{ model: db.Inventory, as: 'inventory', attributes: ['quantity_available'] }]
      },
      { model: db.Inventory, as: 'inventory', attributes: ['quantity_available'] }
    ],
    distinct: true
  });

  return {
    products: rows,
    pagination: {
      total: count,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      pages: Math.ceil(count / limit)
    }
  };
};

export const getProductById = async (id) => {
  const product = await db.Product.findByPk(id, {
    include: [
      { model: db.Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: db.Brand, as: 'brand', attributes: ['id', 'name', 'slug'] },
      { model: db.Vendor, as: 'vendor', attributes: ['id', 'business_name', 'user_id'] },
      { model: db.ProductImage, as: 'images', order: [['sort_order', 'ASC']] },
      {
        model: db.ProductVariant,
        as: 'variants',
        include: [{ model: db.Inventory, as: 'inventory' }]
      },
      { model: db.Inventory, as: 'inventory' }
    ]
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  return product;
};

// Check vendor ownership
const checkProductOwnership = async (product, user) => {
  if (user.role === 'Admin') return;
  const vendor = await getOrCreateVendorForUser(user);
  if (product.vendor_id !== vendor.id) {
    throw new AppError('You do not have permission to modify this product.', 403);
  }
};

export const createProduct = async (data, user) => {
  // Determine vendor_id
  let vendorId = data.vendor_id;

  console.log("vendor ID", data.vendor_id)
  if (user.role === 'Vendor') {
    const vendor = await getOrCreateVendorForUser(user);
    if (vendor.status !== 'Approved') {
      throw new AppError('Your vendor account is not approved yet.', 403);
    }
    vendorId = vendor.id;
  } else if (!vendorId) {
    throw new AppError('vendor_id is required for Admin to create a product.', 400);
  }

  // Verify category & brand
  const category = await db.Category.findByPk(data.category_id);
  if (!category) {
    throw new AppError('Category does not exist.', 400);
  }

  if (data.brand_id) {
    const brand = await db.Brand.findByPk(data.brand_id);
    if (!brand) {
      throw new AppError('Brand does not exist.', 400);
    }
  }

  // Transaction-safe creation
  return db.sequelize.transaction(async (t) => {
    const product = await db.Product.create(
      {
        vendor_id: vendorId,
        category_id: data.category_id,
        brand_id: data.brand_id,
        name: data.name,
        sku: data.sku,
        description: data.description,
        short_description: data.short_description,
        price: data.price,
        sale_price: data.sale_price,
        cost_price: data.cost_price,
        weight: data.weight,
        status: data.status || 'Draft',
        featured: data.featured || false
      },
      { transaction: t }
    );

    // Initial Inventory (if no variants) or create nested images & variants
    if (data.images && data.images.length > 0) {
      const imagesPayload = data.images.map((img) => ({
        product_id: product.id,
        image_url: img.image_url,
        sort_order: img.sort_order || 0
      }));
      await db.ProductImage.bulkCreate(imagesPayload, { transaction: t });
    }

    if (data.variants && data.variants.length > 0) {
      for (const variant of data.variants) {
        const newVariant = await db.ProductVariant.create(
          {
            product_id: product.id,
            sku: variant.sku,
            color: variant.color,
            size: variant.size,
            price: variant.price || product.price,
            sale_price: variant.sale_price || product.sale_price,
            stock_quantity: variant.stock_quantity || 0
          },
          { transaction: t }
        );

        // Initialize Inventory for each variant
        await db.Inventory.create(
          {
            product_id: product.id,
            variant_id: newVariant.id,
            quantity_available: variant.stock_quantity || 0,
            reorder_level: 10
          },
          { transaction: t }
        );
      }
    } else {
      // Default to product-level stock quantity (or 0)
      await db.Inventory.create(
        {
          product_id: product.id,
          variant_id: null,
          quantity_available: data.stock_quantity || 0,
          reorder_level: 10
        },
        { transaction: t }
      );
    }

    return getProductById(product.id);
  });
};

export const updateProduct = async (id, data, user) => {
  const product = await db.Product.findByPk(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  if (data.category_id) {
    const category = await db.Category.findByPk(data.category_id);
    if (!category) {
      throw new AppError('Category does not exist.', 400);
    }
  }

  if (data.brand_id) {
    const brand = await db.Brand.findByPk(data.brand_id);
    if (!brand) {
      throw new AppError('Brand does not exist.', 400);
    }
  }

  // Update fields
  const fields = [
    'category_id',
    'brand_id',
    'name',
    'sku',
    'description',
    'short_description',
    'price',
    'sale_price',
    'cost_price',
    'weight',
    'status',
    'featured'
  ];

  fields.forEach((field) => {
    if (data[field] !== undefined) {
      product[field] = data[field];
    }
  });

  await product.save();
  return getProductById(product.id);
};

export const deleteProduct = async (id, user) => {
  const product = await db.Product.findByPk(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);
  await product.destroy(); // Soft delete
  return true;
};

// Variants API sub-resource operations
export const addProductVariant = async (productId, data, user) => {
  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  return db.sequelize.transaction(async (t) => {
    const variant = await db.ProductVariant.create(
      {
        product_id: productId,
        sku: data.sku,
        color: data.color,
        size: data.size,
        price: data.price || product.price,
        sale_price: data.sale_price || product.sale_price,
        stock_quantity: data.stock_quantity || 0
      },
      { transaction: t }
    );

    // Initial Inventory
    await db.Inventory.create(
      {
        product_id: productId,
        variant_id: variant.id,
        quantity_available: data.stock_quantity || 0,
        reorder_level: 10
      },
      { transaction: t }
    );

    return variant;
  });
};

export const updateProductVariant = async (productId, variantId, data, user) => {
  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  const variant = await db.ProductVariant.findOne({
    where: { id: variantId, product_id: productId }
  });
  if (!variant) {
    throw new AppError('Product variant not found.', 404);
  }

  const fields = ['sku', 'color', 'size', 'price', 'sale_price', 'stock_quantity'];
  fields.forEach((field) => {
    if (data[field] !== undefined) {
      variant[field] = data[field];
    }
  });

  await variant.save();
  return variant;
};

export const deleteProductVariant = async (productId, variantId, user) => {
  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  const variant = await db.ProductVariant.findOne({
    where: { id: variantId, product_id: productId }
  });
  if (!variant) {
    throw new AppError('Product variant not found.', 404);
  }

  await variant.destroy(); // Soft delete
  return true;
};

// Images API sub-resource operations
export const addProductImage = async (productId, data, user) => {
  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  return db.ProductImage.create({
    product_id: productId,
    image_url: data.image_url,
    sort_order: data.sort_order || 0
  });
};

export const deleteProductImage = async (productId, imageId, user) => {
  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await checkProductOwnership(product, user);

  const image = await db.ProductImage.findOne({
    where: { id: imageId, product_id: productId }
  });
  if (!image) {
    throw new AppError('Product image not found.', 404);
  }

  await image.destroy();
  return true;
};
