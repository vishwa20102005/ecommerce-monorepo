import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.config.js';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let errors: unknown = undefined;

  if (err instanceof AppError || ('statusCode' in err && typeof (err as AppError).statusCode === 'number')) {
    statusCode = (err as AppError).statusCode;
    message = err.message;
    errors = (err as AppError).errors;
  } else if (err instanceof ZodError || err.name === 'ZodError') {
    statusCode = 400;
    message = (err as ZodError).errors?.[0]?.message || 'Validation Error';
    errors = (err as ZodError).errors;
  } else if (err.name === 'ValidationError') {
    // Mongoose validation error
    statusCode = 422;
    message = 'Validation Error';
    errors = err.message;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  } else {
    // Unhandled exception
    logger.error(`Unhandled Error on ${req.method} ${req.originalUrl}:`, err?.stack || err?.message || err);
  }

  if (env.NODE_ENV === 'development' && statusCode === 500) {
    errors = {
      stack: err.stack,
      rawError: err.message,
    };
  }

  ApiResponse.error(res, message, statusCode, errors);
};
