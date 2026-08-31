import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from .env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/ecommerce_db'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

  // URLs and Production Origins
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  SOCKET_URL: z.string().default('http://localhost:5000'),

  // Authentication & OTP
  JWT_SECRET: z.string().default('aura_noir_jwt_secret_dev_key_2026'),
  OTP_EXPIRATION_SECONDS: z.coerce.number().default(300),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 minutes
  RATE_LIMIT_MAX: z.coerce.number().default(500),

  // Razorpay Configuration
  RAZORPAY_KEY_ID: z
    .string()
    .default(process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_aura_noir_dev_key'),
  RAZORPAY_KEY_SECRET: z.string().default(process.env.RAZORPAY_KEY_SECRET || 'aura_noir_secret_key_development_only'),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(process.env.RAZORPAY_WEBHOOK_SECRET || 'aura_noir_webhook_secret_dev'),

  // Product Image Storage Architecture & Cloudinary
  IMAGE_STORAGE_PROVIDER: z.enum(['local', 's3', 'cloudinary']).default('local'),
  IMAGE_STORAGE_BUCKET: z.string().default('aura-noir-vault-assets'),
  IMAGE_STORAGE_PUBLIC_URL: z.string().default('https://images.unsplash.com'),
  CLOUDINARY_CLOUD_NAME: z.string().default('demo'),
  CLOUDINARY_API_KEY: z.string().default('123456789012345'),
  CLOUDINARY_API_SECRET: z.string().default('cloudinary_secret_dev'),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.format());
    throw new Error('Invalid environment configuration');
  }
  return parsed.data;
};

export const env = parseEnv();
export type Env = z.infer<typeof envSchema>;
