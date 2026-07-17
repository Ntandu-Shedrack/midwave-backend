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
      Brand: {
        findAndCountAll: jest.fn(),
        findByPk: jest.fn(),
        create: jest.fn()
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

describe('Brand API Endpoints', () => {
  let adminToken;
  let customerToken;

  beforeAll(() => {
    adminToken = jwt.sign({ id: 'admin-id' }, process.env.JWT_SECRET);
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/brands', () => {
    it('should return a list of brands', async () => {
      db.Brand.findAndCountAll.mockResolvedValue({
        count: 1,
        rows: [{ id: 'brand-1', name: 'Nike', slug: 'nike' }]
      });

      const res = await request(app).get('/api/v1/brands');

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.brands).toHaveLength(1);
      expect(db.Brand.findAndCountAll).toHaveBeenCalled();
    });
  });

  describe('POST /api/v1/brands', () => {
    it('should block non-admin users', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const res = await request(app)
        .post('/api/v1/brands')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Nike' });

      expect(res.statusCode).toBe(403);
    });

    it('should allow Admin to create a brand', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'admin-id',
        role: 'Admin',
        status: 'Active'
      });

      db.Brand.create.mockResolvedValue({
        id: 'brand-2',
        name: 'Adidas',
        slug: 'adidas'
      });

      const res = await request(app)
        .post('/api/v1/brands')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Adidas' });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.brand.name).toBe('Adidas');
    });
  });
});
