import { jest } from '@jest/globals';
import dotenv from 'dotenv';
dotenv.config();
import request from 'supertest';
import jwt from 'jsonwebtoken';

const VALID_ADDRESS_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

jest.unstable_mockModule('../database/models/index.js', () => {
  return {
    default: {
      User: { findByPk: jest.fn() },
      Vendor: { findOne: jest.fn() },
      Address: { findOne: jest.fn() },
      Cart: { findOne: jest.fn(), create: jest.fn() },
      CartItem: { destroy: jest.fn() },
      Product: {},
      ProductVariant: { findByPk: jest.fn() },
      Inventory: { findOne: jest.fn() },
      Order: {
        create: jest.fn(),
        findAndCountAll: jest.fn(),
        findByPk: jest.fn()
      },
      OrderItem: { bulkCreate: jest.fn() },
      Payment: {},
      sequelize: {
        transaction: jest.fn(async (cb) => cb({ LOCK: { UPDATE: 'UPDATE' } }))
      }
    }
  };
});

jest.unstable_mockModule('../config/redis.js', () => {
  return {
    default: { isOpen: false, incr: jest.fn(), expire: jest.fn() },
    connectRedis: jest.fn()
  };
});

const { default: app } = await import('../app.js');
const { default: db } = await import('../database/models/index.js');

describe('Order API Endpoints', () => {
  let customerToken;
  let adminToken;

  beforeAll(() => {
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
    adminToken = jwt.sign({ id: 'admin-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/orders (Checkout)', () => {
    it('should reject checkout with an empty cart', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });
      db.Address.findOne.mockResolvedValue({
        id: VALID_ADDRESS_UUID,
        user_id: 'customer-id'
      });
      db.Cart.findOne.mockResolvedValue({
        id: 'cart-123',
        user_id: 'customer-id',
        items: []
      });

      const res = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ address_id: VALID_ADDRESS_UUID });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('empty');
    });

    it('should create an order from cart items', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });
      db.Address.findOne.mockResolvedValue({
        id: VALID_ADDRESS_UUID,
        user_id: 'customer-id'
      });

      const mockItems = [
        {
          id: 'ci-1',
          product_id: 'p-1',
          variant_id: null,
          quantity: 2,
          unit_price: '50.00',
          product: { id: 'p-1', name: 'Cool Shoes', sku: 'SHOE-01', vendor_id: 'v-1' },
          variant: null
        }
      ];

      db.Cart.findOne
        .mockResolvedValueOnce({ id: 'cart-123', user_id: 'customer-id', items: mockItems }) // createOrderFromCart call
        .mockResolvedValueOnce({ id: 'cart-123', user_id: 'customer-id', items: [] });      // final getOrCreateCart

      db.Inventory.findOne.mockResolvedValue({
        id: 'inv-1',
        quantity_available: 10,
        save: jest.fn().mockResolvedValue(true)
      });

      db.Order.create.mockResolvedValue({
        id: 'order-1',
        order_number: 'ORD-20260706-1234',
        user_id: 'customer-id',
        total_amount: '118.00'
      });
      db.OrderItem.bulkCreate.mockResolvedValue([]);
      db.CartItem.destroy.mockResolvedValue(1);

      const res = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ address_id: VALID_ADDRESS_UUID });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.order.order_number).toMatch(/^ORD-/);
      expect(db.Order.create).toHaveBeenCalled();
      expect(db.OrderItem.bulkCreate).toHaveBeenCalled();
    });
  });

  describe('GET /api/v1/orders', () => {
    it('should return orders for a Customer (scoped to own orders)', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });
      db.Order.findAndCountAll.mockResolvedValue({
        count: 1,
        rows: [{ id: 'order-1', order_number: 'ORD-20260706-1234', user_id: 'customer-id' }]
      });

      const res = await request(app)
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.orders).toHaveLength(1);
    });

    it('should block unauthenticated access', async () => {
      const res = await request(app).get('/api/v1/orders');
      expect(res.statusCode).toBe(401);
    });
  });
});
