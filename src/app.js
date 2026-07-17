import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import logger from './config/logger.js';
import errorHandler from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import authRouter from './routes/auth.routes.js';
import categoryRouter from './routes/category.routes.js';
import brandRouter from './routes/brand.routes.js';
import productRouter from './routes/product.routes.js';
import inventoryRouter from './routes/inventory.routes.js';
import cartRouter from './routes/cart.routes.js';
import orderRouter from './routes/order.routes.js';
import paymentRouter from './routes/payment.routes.js';
import AppError from './utils/AppError.js';
import db from './database/models/index.js';
import redisClient from './config/redis.js';

const app = express();

app.use(helmet());

app.use(cors());

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) }
    })
  );
}

app.use('/api', rateLimiter);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

app.get('/health', async (req, res) => {
  let dbStatus = 'UP';
  let redisStatus = 'UP';

  try {
    await db.sequelize.authenticate();
  } catch (error) {
    dbStatus = 'DOWN';
  }

  if (!redisClient.isOpen) {
    redisStatus = 'DOWN';
  }

  const statusCode =
    dbStatus === 'DOWN' || redisStatus === 'DOWN' ? 503 : 200;

  res.status(statusCode).json({
    status: statusCode === 200 ? 'success' : 'error',
    message:
      statusCode === 200
        ? 'API is running smoothly.'
        : 'One or more services are down.',
    services: {
      database: dbStatus,
      redis: redisStatus
    },
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/categories', categoryRouter);
app.use('/api/v1/brands', brandRouter);
app.use('/api/v1/products', productRouter);
app.use('/api/v1/inventory', inventoryRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/payments', paymentRouter);

app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

app.use(errorHandler);

export default app;
