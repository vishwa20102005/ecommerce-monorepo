import rateLimit from 'express-rate-limit';
import { env } from '../config/env.config.js';

/**
 * Standard API rate limiter for general platform traffic
 */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many requests from this telemetry node. Please retry later.',
    timestamp: new Date().toISOString(),
  },
  skip: () => env.NODE_ENV === 'test',
});

/**
 * Strict rate limiter for authentication, OTP generation, and payment attempts
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many authentication attempts. Rate limit engaged for security.',
    timestamp: new Date().toISOString(),
  },
  skip: () => env.NODE_ENV === 'test',
});
