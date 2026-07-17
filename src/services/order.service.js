import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';
import { getOrCreateCart } from './cart.service.js';

export const createOrderFromCart = async (userId, data) => {
  const { address_id, notes, discount_amount = 0, shipping_amount = 0 } = data;

  // Verify address belongs to user
  const address = await db.Address.findOne({
    where: { id: address_id, user_id: userId }
  });
  if (!address) {
    throw new AppError('Shipping address not found or does not belong to user.', 400);
  }

  // Get cart
  const cart = await getOrCreateCart(userId);
  if (!cart.items || cart.items.length === 0) {
    throw new AppError('Your cart is empty. Cannot checkout.', 400);
  }

  return db.sequelize.transaction(async (t) => {
    let subtotal = 0;

    // Verify stock availability and collect updates
    const inventoryUpdates = [];
    const variantUpdates = [];

    for (const item of cart.items) {
      const itemPrice = item.unit_price;
      subtotal += parseFloat(itemPrice) * item.quantity;

      const inventory = await db.Inventory.findOne({
        where: {
          product_id: item.product_id,
          variant_id: item.variant_id
        },
        transaction: t,
        lock: t.LOCK.UPDATE // Lock inventory rows to prevent race conditions
      });

      if (!inventory || inventory.quantity_available < item.quantity) {
        throw new AppError(
          `Product ${item.product.name} is out of stock or does not have sufficient quantity.`,
          400
        );
      }

      inventory.quantity_available -= item.quantity;
      inventoryUpdates.push(inventory);

      if (item.variant_id) {
        const variant = await db.ProductVariant.findByPk(item.variant_id, {
          transaction: t,
          lock: t.LOCK.UPDATE
        });
        if (variant) {
          variant.stock_quantity -= item.quantity;
          variantUpdates.push(variant);
        }
      }
    }

    // Perform database stock decrements
    for (const inv of inventoryUpdates) {
      await inv.save({ transaction: t });
    }
    for (const vr of variantUpdates) {
      await vr.save({ transaction: t });
    }

    // Calculations
    const parsedDiscount = parseFloat(discount_amount);
    const parsedShipping = parseFloat(shipping_amount);
    const taxRate = 0.18; // 18% VAT
    const taxableAmount = Math.max(0, subtotal - parsedDiscount);
    const tax_amount = taxableAmount * taxRate;
    const total_amount = taxableAmount + tax_amount + parsedShipping;

    // Unique order number: ORD-YYYYMMDD-RAND
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const order_number = `ORD-${dateStr}-${rand}`;

    // Create order
    const order = await db.Order.create(
      {
        order_number,
        user_id: userId,
        address_id,
        subtotal,
        discount_amount: parsedDiscount,
        tax_amount,
        shipping_amount: parsedShipping,
        total_amount,
        payment_status: 'Pending',
        order_status: 'Pending',
        notes
      },
      { transaction: t }
    );

    // Create order items
    const orderItemsPayload = cart.items.map((item) => {
      const itemPrice = parseFloat(item.unit_price);
      return {
        order_id: order.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        product_name: item.product.name,
        sku: item.variant ? item.variant.sku : item.product.sku,
        quantity: item.quantity,
        unit_price: itemPrice,
        total_price: itemPrice * item.quantity
      };
    });

    await db.OrderItem.bulkCreate(orderItemsPayload, { transaction: t });

    // Empty/Clear cart
    await db.CartItem.destroy({
      where: { cart_id: cart.id },
      transaction: t
    });

    return order;
  });
};

export const getAllOrders = async (query = {}, user) => {
  const { payment_status, order_status, limit = 10, page = 1 } = query;
  const offset = (page - 1) * limit;

  const whereClause = {};
  if (payment_status) {
    whereClause.payment_status = payment_status;
  }
  if (order_status) {
    whereClause.order_status = order_status;
  }

  // Role Scope
  if (user.role === 'Customer') {
    whereClause.user_id = user.id;
  } else if (user.role === 'Vendor') {
    const vendor = await db.Vendor.findOne({ where: { user_id: user.id } });
    if (!vendor) {
      throw new AppError('Vendor profile not found.', 404);
    }
    // Only return orders containing vendor's products
    whereClause['$items.product.vendor_id$'] = vendor.id;
  }

  const includeModels = [
    {
      model: db.OrderItem,
      as: 'items',
      include: [
        {
          model: db.Product,
          as: 'product',
          attributes: ['id', 'name', 'vendor_id']
        }
      ]
    }
  ];

  if (user.role !== 'Vendor') {
    includeModels.push({
      model: db.Address,
      as: 'address'
    });
  }

  const { count, rows } = await db.Order.findAndCountAll({
    where: whereClause,
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    include: includeModels,
    order: [['created_at', 'DESC']],
    distinct: true
  });

  return {
    orders: rows,
    pagination: {
      total: count,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      pages: Math.ceil(count / limit)
    }
  };
};

export const getOrderById = async (id, user) => {
  const order = await db.Order.findByPk(id, {
    include: [
      {
        model: db.OrderItem,
        as: 'items',
        include: [
          {
            model: db.Product,
            as: 'product',
            attributes: ['id', 'name', 'vendor_id']
          }
        ]
      },
      {
        model: db.Address,
        as: 'address'
      },
      {
        model: db.User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email']
      },
      {
        model: db.Payment,
        as: 'payment'
      }
    ]
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  // Permissions validation
  if (user.role === 'Customer' && order.user_id !== user.id) {
    throw new AppError('You do not have permission to view this order.', 403);
  }

  if (user.role === 'Vendor') {
    const vendor = await db.Vendor.findOne({ where: { user_id: user.id } });
    if (!vendor) {
      throw new AppError('Vendor profile not found.', 404);
    }
    const hasVendorProduct = order.items.some(
      (item) => item.product && item.product.vendor_id === vendor.id
    );
    if (!hasVendorProduct) {
      throw new AppError('You do not have permission to view this order.', 403);
    }
  }

  return order;
};
