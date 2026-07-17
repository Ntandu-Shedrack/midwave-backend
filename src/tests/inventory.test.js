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
      Vendor: {
        findOne: jest.fn()
      },
      Inventory: {
        findAndCountAll: jest.fn(),
        findByPk: jest.fn()
      },
      ProductVariant: {
        findByPk: jest.fn()
      },
      sequelize: {
        transaction: jest.fn(async (cb) => cb({}))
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

describe('Inventory API Endpoints', () => {
  let adminToken;
  let vendorToken;
  let customerToken;

  beforeAll(() => {
    adminToken = jwt.sign({ id: 'admin-id' }, process.env.JWT_SECRET);
    vendorToken = jwt.sign({ id: 'vendor-id' }, process.env.JWT_SECRET);
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/inventory', () => {
    it('should block Customers from listing inventory', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const res = await request(app)
        .get('/api/v1/inventory')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(403);
    });

    it('should allow Admin to view inventory', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'admin-id',
        role: 'Admin',
        status: 'Active'
      });

      db.Inventory.findAndCountAll.mockResolvedValue({
        count: 1,
        rows: [
          {
            id: 'inv-1',
            quantity_available: 50,
            reorder_level: 10,
            product: { id: 'prod-1', name: 'Shoes' }
          }
        ]
      });

      const res = await request(app)
        .get('/api/v1/inventory')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.inventory).toHaveLength(1);
    });
  });

  describe('PUT /api/v1/inventory/:id', () => {
    it('should update stock levels as Admin', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'admin-id',
        role: 'Admin',
        status: 'Active'
      });

      const mockInventory = {
        id: 'inv-1',
        quantity_available: 50,
        reorder_level: 10,
        product: { id: 'prod-1', vendor_id: 'vendor-1' },
        save: jest.fn().mockResolvedValue(true)
      };

      db.Inventory.findByPk.mockResolvedValue(mockInventory);

      const res = await request(app)
        .put('/api/v1/inventory/inv-1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ quantity_available: 60 });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(mockInventory.save).toHaveBeenCalled();
    });
  });
});
