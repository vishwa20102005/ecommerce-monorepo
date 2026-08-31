import { CorsOptions } from 'cors';
import { env } from './env.config.js';

const allowedOrigins = Array.from(
  new Set([
    ...env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    env.FRONTEND_URL.trim(),
  ])
).filter(Boolean);

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin or matching allowed list
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      allowedOrigins.includes('*') ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1')
    ) {
      callback(null, true);
    } else {
      callback(new Error(`CORS origin '${origin}' not allowed by policy`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'x-guest-id',
    'x-user-id',
    'x-razorpay-signature',
  ],
  optionsSuccessStatus: 200,
};
