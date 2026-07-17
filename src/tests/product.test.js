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
      Category: {
        findByPk: jest.fn()
      },
      Brand: {
        findByPk: jest.fn()
      },
      Product: {
        findAndCountAll: jest.fn(),
        findByPk: jest.fn(),
        create: jest.fn()
      },
      ProductImage: {
        bulkCreate: jest.fn(),
        create: jest.fn()
      },
      ProductVariant: {
        create: jest.fn()
      },
      Inventory: {
        create: jest.fn()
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

describe('Product API Endpoints', () => {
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

  describe('GET /api/v1/products', () => {
    it('should return a list of active products', async () => {
      db.Product.findAndCountAll.mockResolvedValue({
        count: 1,
        rows: [{ id: 'prod-1', name: 'Super Shoes', price: 99.99, status: 'Active' }]
      });

      const res = await request(app).get('/api/v1/products');

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.products).toHaveLength(1);
    });
  });

  describe('POST /api/v1/products', () => {
    it('should block customers from creating products', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const res = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'New Product' });

      expect(res.statusCode).toBe(403);
    });

    it('should allow Vendors to create products', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'vendor-user-id',
        role: 'Vendor',
        status: 'Active'
      });

      db.Vendor.findOne.mockResolvedValue({
        id: 'vendor-1',
        user_id: 'vendor-user-id',
        status: 'Approved'
      });

      db.Category.findByPk.mockResolvedValue({ id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11' });

      const mockProduct = {
        id: 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        name: 'Cool Shirt',
        sku: 'SHIRT-01',
        price: 19.99,
        vendor_id: 'vendor-1',
        category_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
      };

      db.Product.create.mockResolvedValue(mockProduct);
      db.Product.findByPk.mockResolvedValue(mockProduct);

      const res = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Cool Shirt',
          sku: 'SHIRT-01',
          price: 19.99,
          category_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          description: 'A very cool shirt'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(db.Product.create).toHaveBeenCalled();
      expect(db.Inventory.create).toHaveBeenCalled();
    });
  });
});
