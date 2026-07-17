import { jest } from '@jest/globals';
import dotenv from 'dotenv';
dotenv.config();
import request from 'supertest';
import jwt from 'jsonwebtoken';

const VALID_ORDER_UUID = 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

jest.unstable_mockModule('../database/models/index.js', () => {
  return {
    default: {
      User: { findByPk: jest.fn() },
      Order: { findByPk: jest.fn() },
      Payment: { create: jest.fn(), findByPk: jest.fn() },
      MobileMoneyTransaction: { create: jest.fn() },
      sequelize: {
        transaction: jest.fn(async (cb) => cb({}))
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

describe('Payment API Endpoints', () => {
  let customerToken;

  beforeAll(() => {
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/payments/checkout', () => {
    it('should process a successful Card payment', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const mockOrder = {
        id: VALID_ORDER_UUID,
        user_id: 'customer-id',
        payment_status: 'Pending',
        total_amount: '150.00',
        notes: null,
        save: jest.fn().mockResolvedValue(true)
      };
      db.Order.findByPk.mockResolvedValue(mockOrder);

      const mockPayment = {
        id: 'pay-1',
        status: 'Pending',
        save: jest.fn().mockResolvedValue(true)
      };
      db.Payment.create.mockResolvedValue(mockPayment);

      const res = await request(app)
        .post('/api/v1/payments/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          order_id: VALID_ORDER_UUID,
          payment_method: 'Card'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.payment_status).toBe('Paid');
      expect(mockOrder.save).toHaveBeenCalled();
    });

    it('should process a successful Mobile Money payment', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const mockOrder = {
        id: VALID_ORDER_UUID,
        user_id: 'customer-id',
        payment_status: 'Pending',
        total_amount: '200.00',
        notes: null,
        save: jest.fn().mockResolvedValue(true)
      };
      db.Order.findByPk.mockResolvedValue(mockOrder);

      const mockPayment = {
        id: 'pay-2',
        status: 'Pending',
        save: jest.fn().mockResolvedValue(true)
      };
      db.Payment.create.mockResolvedValue(mockPayment);

      const mockMmTxn = {
        id: 'mm-1',
        status: 'Pending',
        save: jest.fn().mockResolvedValue(true)
      };
      db.MobileMoneyTransaction.create.mockResolvedValue(mockMmTxn);

      const res = await request(app)
        .post('/api/v1/payments/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          order_id: VALID_ORDER_UUID,
          payment_method: 'Mobile Money',
          provider: 'M-Pesa',
          phone_number: '+255712345678'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.payment_status).toBe('Paid');
      expect(db.MobileMoneyTransaction.create).toHaveBeenCalled();
    });

    it('should fail payment when phone ends with 999 (mock gateway failure)', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const mockOrder = {
        id: VALID_ORDER_UUID,
        user_id: 'customer-id',
        payment_status: 'Pending',
        total_amount: '100.00',
        notes: null,
        save: jest.fn().mockResolvedValue(true)
      };
      db.Order.findByPk.mockResolvedValue(mockOrder);

      const mockPayment = {
        id: 'pay-3',
        status: 'Pending',
        save: jest.fn().mockResolvedValue(true)
      };
      db.Payment.create.mockResolvedValue(mockPayment);

      const mockMmTxn = {
        id: 'mm-2',
        status: 'Pending',
        save: jest.fn().mockResolvedValue(true)
      };
      db.MobileMoneyTransaction.create.mockResolvedValue(mockMmTxn);

      const res = await request(app)
        .post('/api/v1/payments/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          order_id: VALID_ORDER_UUID,
          payment_method: 'Mobile Money',
          provider: 'Tigo Pesa',
          phone_number: '+255700000999'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('failed');
    });

    it('should reject checkout with invalid payment method', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const res = await request(app)
        .post('/api/v1/payments/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          order_id: VALID_ORDER_UUID,
          payment_method: 'Bitcoin'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('Card or Mobile Money');
    });
  });
});
