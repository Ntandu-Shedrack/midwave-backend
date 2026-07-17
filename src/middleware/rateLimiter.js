import redisClient from '../config/redis.js';
import AppError from '../utils/AppError.js';

export const rateLimiter = async (req, res, next) => {
  const ip = req.ip;
  const limit = 100; // maximum requests allowed
  const windowSize = 60; // window size in seconds (1 minute)

  if (!redisClient.isOpen) {
    return next();
  }

  try {
    const requests = await redisClient.incr(ip);
    if (requests === 1) {
      await redisClient.expire(ip, windowSize);
    }

    if (requests > limit) {
      return next(
        new AppError('Too many requests. Please try again later.', 429)
      );
    }
    next();
  } catch (error) {
    next(error);
  }
};
