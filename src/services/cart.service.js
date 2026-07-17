import db from '../database/models/index.js';
import AppError from '../utils/AppError.js';

export const getOrCreateCart = async (userId) => {
  let cart = await db.Cart.findOne({
    where: { user_id: userId },
    include: [
      {
        model: db.CartItem,
        as: 'items',
        include: [
          {
            model: db.Product,
            as: 'product',
            attributes: ['id', 'name', 'sku', 'price', 'sale_price']
          },
          {
            model: db.ProductVariant,
            as: 'variant',
            attributes: ['id', 'sku', 'color', 'size', 'price', 'sale_price']
          }
        ]
      }
    ]
  });

  if (!cart) {
    cart = await db.Cart.create({ user_id: userId });
    cart.items = [];
  }

  return cart;
};

export const addToCart = async (userId, data) => {
  const { product_id, variant_id, quantity = 1 } = data;

  const cart = await getOrCreateCart(userId);

  // Verify product
  const product = await db.Product.findByPk(product_id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  let price = product.sale_price || product.price;

  // Verify variant if provided
  if (variant_id) {
    const variant = await db.ProductVariant.findOne({
      where: { id: variant_id, product_id }
    });
    if (!variant) {
      throw new AppError('Product variant not found or does not belong to this product.', 400);
    }
    price = variant.sale_price || variant.price || price;
  }

  // Check inventory stock limits
  const inventory = await db.Inventory.findOne({
    where: {
      product_id,
      variant_id: variant_id || null
    }
  });

  if (!inventory) {
    throw new AppError('Inventory record not found for this product/variant.', 400);
  }

  // Find if item already exists in the cart
  let cartItem = await db.CartItem.findOne({
    where: {
      cart_id: cart.id,
      product_id,
      variant_id: variant_id || null
    }
  });

  const targetQuantity = cartItem ? cartItem.quantity + quantity : quantity;

  if (inventory.quantity_available < targetQuantity) {
    throw new AppError(`Insufficient stock. Only ${inventory.quantity_available} units available.`, 400);
  }

  if (cartItem) {
    cartItem.quantity = targetQuantity;
    cartItem.unit_price = price;
    await cartItem.save();
  } else {
    cartItem = await db.CartItem.create({
      cart_id: cart.id,
      product_id,
      variant_id: variant_id || null,
      quantity,
      unit_price: price
    });
  }

  return getOrCreateCart(userId);
};

export const updateCartItem = async (userId, itemId, quantity) => {
  const cart = await getOrCreateCart(userId);

  const cartItem = await db.CartItem.findOne({
    where: { id: itemId, cart_id: cart.id }
  });

  if (!cartItem) {
    throw new AppError('Cart item not found in your cart.', 404);
  }

  // Check inventory stock limits
  const inventory = await db.Inventory.findOne({
    where: {
      product_id: cartItem.product_id,
      variant_id: cartItem.variant_id
    }
  });

  if (!inventory) {
    throw new AppError('Inventory record not found.', 400);
  }

  if (inventory.quantity_available < quantity) {
    throw new AppError(`Insufficient stock. Only ${inventory.quantity_available} units available.`, 400);
  }

  cartItem.quantity = quantity;
  await cartItem.save();

  return getOrCreateCart(userId);
};

export const removeFromCart = async (userId, itemId) => {
  const cart = await getOrCreateCart(userId);

  const cartItem = await db.CartItem.findOne({
    where: { id: itemId, cart_id: cart.id }
  });

  if (!cartItem) {
    throw new AppError('Cart item not found in your cart.', 404);
  }

  await cartItem.destroy();
  return getOrCreateCart(userId);
};

export const clearCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  await db.CartItem.destroy({ where: { cart_id: cart.id } });
  return getOrCreateCart(userId);
};
