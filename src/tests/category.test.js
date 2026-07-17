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
      Category: {
        findAll: jest.fn(),
        findByPk: jest.fn(),
        create: jest.fn()
      },
      sequelize: {
        transaction: jest.fn()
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

describe('Category API Endpoints', () => {
  let adminToken;
  let customerToken;

  beforeAll(() => {
    adminToken = jwt.sign({ id: 'admin-id' }, process.env.JWT_SECRET);
    customerToken = jwt.sign({ id: 'customer-id' }, process.env.JWT_SECRET);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/categories', () => {
    it('should return a list of categories', async () => {
      const mockCategories = [
        { id: 'cat-1', name: 'Electronics', slug: 'electronics', parent_id: null }
      ];
      db.Category.findAll.mockResolvedValue(mockCategories);

      const res = await request(app).get('/api/v1/categories');

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.categories).toHaveLength(1);
      expect(db.Category.findAll).toHaveBeenCalled();
    });
  });

  describe('POST /api/v1/categories', () => {
    it('should block unauthorized users', async () => {
      const res = await request(app)
        .post('/api/v1/categories')
        .send({ name: 'Laptops' });

      expect(res.statusCode).toBe(401);
    });

    it('should block non-admin users', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'customer-id',
        role: 'Customer',
        status: 'Active'
      });

      const res = await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Laptops' });

      expect(res.statusCode).toBe(403);
    });

    it('should allow Admin to create a new category', async () => {
      db.User.findByPk.mockResolvedValue({
        id: 'admin-id',
        role: 'Admin',
        status: 'Active'
      });

      const mockCategory = {
        id: 'cat-2',
        name: 'Laptops',
        slug: 'laptops',
        parent_id: null
      };

      db.Category.create.mockResolvedValue(mockCategory);

      const res = await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Laptops' });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.category.name).toBe('Laptops');
      expect(db.Category.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Laptops' })
      );
    });
  });
});
