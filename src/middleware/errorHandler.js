import logger from '../config/logger.js';

const sendErrorDev = (err, req, res) => {
  return res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

const sendErrorProd = (err, req, res) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  logger.error('ERROR 💥', err);
  return res.status(500).json({
    status: 'error',
    message: 'Something went very wrong!',
  });
};

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, req, res);
  } else {
    let error = { ...err };
    error.message = err.message;
    error.isOperational = err.isOperational;

    if (err.name === 'SequelizeValidationError') {
      error.message = err.errors.map((el) => el.message).join('. ');
      error.statusCode = 400;
      error.isOperational = true;
    }
    if (err.name === 'SequelizeUniqueConstraintError') {
      error.message = err.errors.map((el) => el.message).join('. ');
      error.statusCode = 400;
      error.isOperational = true;
    }
    if (err.name === 'JsonWebTokenError') {
      error.message = 'Invalid token. Please log in again.';
      error.statusCode = 401;
      error.isOperational = true;
    }
    if (err.name === 'TokenExpiredError') {
      error.message = 'Your token has expired. Please log in again.';
      error.statusCode = 401;
      error.isOperational = true;
    }

    sendErrorProd(error, req, res);
  }
};

export default errorHandler;
