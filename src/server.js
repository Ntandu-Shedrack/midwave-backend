import dotenv from 'dotenv';
dotenv.config();

import logger from './config/logger.js';

process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(`${err.name}: ${err.message}`);
  logger.error(err.stack);
  process.exit(1);
});

import app from './app.js';
import db from './database/models/index.js';
import { connectRedis } from './config/redis.js';

const port = process.env.PORT || 5000;

const connectWithRetry = async (retries = 5, delay = 5000) => {
  while (retries > 0) {
    try {
      await db.sequelize.authenticate();
      logger.info('Database connection has been established successfully.');
      return;
    } catch (err) {
      retries -= 1;
      logger.error(
        `Database connection failed. Retries remaining: ${retries}. Error: ${err.message}`
      );
      if (retries === 0) {
        throw new Error(
          'Could not connect to the database after multiple retries.'
        );
      }
      await new Promise((res) => setTimeout(res, delay));
    }
  }
};

const startServer = async () => {
  try {
    await connectWithRetry();

    await connectRedis();

    const server = app.listen(port, () => {
      logger.info(
        `Server is running in ${
          process.env.NODE_ENV || 'development'
        } mode on port ${port}`
      );
    });

    process.on('unhandledRejection', (err) => {
      logger.error('UNHANDLED REJECTION! 💥 Shutting down gracefully...');
      logger.error(`${err.name}: ${err.message}`);
      logger.error(err.stack);
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
