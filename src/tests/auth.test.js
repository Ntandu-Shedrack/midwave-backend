import { jest } from '@jest/globals';
import dotenv from 'dotenv';
dotenv.config();
import request from 'supertest';

jest.unstable_mockModule('../database/models/index.js', () => {
  return {
    default: {
      User: {
        create: jest.fn(),
        findOne: jest.fn(),
        findByPk: jest.fn()
      },
      Vendor: {
        create: jest.fn()
      },
      sequelize: {
        authenticate: jest.fn(),
        transaction: jest.fn(async (cb) => cb({}))
      }
    },
    sequelize: {
      authenticate: jest.fn()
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

describe('Auth API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/auth/signup', () => {
    it('should register a new user successfully', async () => {
      const mockUserInstance = {
        id: 'user-id-123',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        role: 'Customer',
        status: 'Active',
        toJSON() {
          return {
            id: this.id,
            first_name: this.first_name,
            last_name: this.last_name,
            email: this.email,
            role: this.role
          };
        }
      };

      db.User.create.mockResolvedValue(mockUserInstance);

      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
          password: 'Password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.user.email).toBe('john.doe@example.com');
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      expect(db.User.create).toHaveBeenCalledTimes(1);
    });

    it('should block direct admin registration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({
          first_name: 'Admin',
          last_name: 'User',
          email: 'admin@example.com',
          password: 'Password123',
          role: 'Admin'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(res.body.message).toContain('Administrator');
    });

    it('should register a vendor successfully and create a vendor profile', async () => {
      const mockUserInstance = {
        id: 'vendor-id-123',
        first_name: 'Vendor',
        last_name: 'Owner',
        email: 'vendor@example.com',
        role: 'Vendor',
        status: 'Active',
        toJSON() {
          return {
            id: this.id,
            first_name: this.first_name,
            last_name: this.last_name,
            email: this.email,
            role: this.role
          };
        }
      };

      db.User.create.mockResolvedValue(mockUserInstance);
      db.Vendor.create.mockResolvedValue({
        id: 'vendor-profile-id',
        user_id: 'vendor-id-123',
        business_name: 'Test Business',
        tin_number: '123456789'
      });

      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({
          first_name: 'Vendor',
          last_name: 'Owner',
          email: 'vendor@example.com',
          password: 'Password123',
          role: 'Vendor',
          business_name: 'Test Business',
          tin_number: '123456789'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.user.role).toBe('Vendor');
      expect(db.User.create).toHaveBeenCalledTimes(1);
      expect(db.Vendor.create).toHaveBeenCalledTimes(1);
    });

    it('should fail vendor registration if business_name is missing', async () => {
      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({
          first_name: 'Vendor',
          last_name: 'Owner',
          email: 'vendor@example.com',
          password: 'Password123',
          role: 'Vendor',
          tin_number: '123456789'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(res.body.message).toContain('Business name');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login user and return JWT tokens', async () => {
      const mockUserInstance = {
        id: 'user-id-123',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        role: 'Customer',
        status: 'Active',
        validatePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        toJSON() {
          return {
            id: this.id,
            first_name: this.first_name,
            last_name: this.last_name,
            email: this.email,
            role: this.role
          };
        }
      };

      db.User.findOne.mockResolvedValue(mockUserInstance);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'john.doe@example.com',
          password: 'Password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toHaveProperty('accessToken');
      expect(db.User.findOne).toHaveBeenCalledWith({
        where: { email: 'john.doe@example.com' }
      });
    });

    it('should return 401 for invalid credentials', async () => {
      db.User.findOne.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'WrongPassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.status).toBe('fail');
      expect(res.body.message).toContain('Incorrect email or password');
    });
  });

  describe('GET /health', () => {
    it('should return 200 when database is active and Redis is connected', async () => {
      db.sequelize.authenticate.mockResolvedValue();
      const { default: redisClient } = await import('../config/redis.js');
      redisClient.isOpen = true;

      const res = await request(app).get('/health');

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.services.database).toBe('UP');
      expect(res.body.services.redis).toBe('UP');
    });

    it('should return 503 when database is offline', async () => {
      db.sequelize.authenticate.mockRejectedValue(new Error('Connection error'));
      const { default: redisClient } = await import('../config/redis.js');
      redisClient.isOpen = true;

      const res = await request(app).get('/health');

      expect(res.statusCode).toBe(503);
      expect(res.body.status).toBe('error');
      expect(res.body.services.database).toBe('DOWN');
      expect(res.body.services.redis).toBe('UP');
    });
  });
});
