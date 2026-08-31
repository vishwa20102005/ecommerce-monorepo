import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.config.js';
import { corsOptions } from './config/cors.config.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authenticate } from './middleware/auth.middleware.js';
import { apiLimiter, authLimiter } from './middleware/rateLimiter.js';
import v1Routes from './routes/index.js';

export const createApp = (): Express => {
  const app = express();

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production',
      crossOriginEmbedderPolicy: false,
    })
  );

  // Cross-Origin Resource Sharing
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  // Request body parsing with rawBody capture for webhook signature verification
  app.use(
    express.json({
      limit: '10mb',
      verify: (req: express.Request & { rawBody?: Buffer }, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Request logging
  if (env.NODE_ENV !== 'test') {
    app.use(morgan('short'));
    app.use(requestLogger);
  }

  // Root welcome / basic ping endpoint
  app.get('/', (_req, res) => {
    res.status(200).json({
      name: 'Nova Commerce Platform API',
      version: '1.0.0',
      status: 'active',
      documentation: `${env.API_PREFIX}/health`,
    });
  });

  // Global JWT & Session Authentication parser
  app.use(authenticate);

  // Rate Limiting
  app.use(env.API_PREFIX, apiLimiter);
  app.use(`${env.API_PREFIX}/auth`, authLimiter);

  // Versioned API routes
  app.use(env.API_PREFIX, v1Routes);

  // 404 Route Handler
  app.use(notFoundHandler);

  // Central Error Handler
  app.use(errorHandler);

  return app;
};
