import { jest } from '@jest/globals';
import dotenv from 'dotenv';
dotenv.config();
import request from 'supertest';
import jwt from 'jsonwebtoken';

jest.unstable_mockModule('../database/models/index.js', () => {
  return {
    default: {
      User: {
        findByPk: jest.fn()
      },
      Cart: {
        findOne: jest.fn(),
        create: jest.fn()
      },
      CartItem: {
        findOne: jest.fn(),
        create: jest.fn(),
        destroy: jest.fn()
      },
      Product: {
        findByPk: jest.fn()
      },
      ProductVariant: {
        findOne: jest.fn()
      },
      Inventory: {
        findOne: jest.fn()
      }
    }
  };
});

jest.unstable_mockModule('../config/redis.js', () => {
  return {
    default: {
      isOpen: false,
      incr: jest.fn(),
      expire: jest.fn()
    },
    connectRedis: jest.fn()
  };
});

const { default: app } = await import('../app.js');
const { default: db } = await import('../database/models/index.js');

describe('Cart API Endpoints', () => {
  let customerToken;

  beforeAll(() => {
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/cart', () => {
    it('should return the user cart', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const mockCart = {
        id: 'cart-123',
        user_id: 'customer-id',
        items: []
      };

      db.Cart.findOne.mockResolvedValue(mockCart);

      const res = await request(app)
        .get('/api/v1/cart')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.cart.id).toBe('cart-123');
    });
  });

  describe('POST /api/v1/cart/items', () => {
    it('should add item to cart when inventory is available', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      db.Cart.findOne.mockResolvedValue({
        id: 'cart-123',
        user_id: 'customer-id',
        items: []
      });

      db.Product.findByPk.mockResolvedValue({
        id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        name: 'Super Product',
        price: 100.00
      });

      db.Inventory.findOne.mockResolvedValue({
        id: 'inv-123',
        quantity_available: 10
      });

      db.CartItem.findOne.mockResolvedValue(null);
      db.CartItem.create.mockResolvedValue({
        id: 'item-123',
        cart_id: 'cart-123',
        product_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        quantity: 2,
        unit_price: 100.00
      });

      const res = await request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          product_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          quantity: 2
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(db.CartItem.create).toHaveBeenCalled();
    });

    it('should block adding when inventory is insufficient', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      db.Cart.findOne.mockResolvedValue({
        id: 'cart-123',
        user_id: 'customer-id',
        items: []
      });

      db.Product.findByPk.mockResolvedValue({
        id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        name: 'Super Product',
        price: 100.00
      });

      db.Inventory.findOne.mockResolvedValue({
        id: 'inv-123',
        quantity_available: 1
      });

      const res = await request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          product_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          quantity: 5
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('Insufficient stock');
    });
  });
});
