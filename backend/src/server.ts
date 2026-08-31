import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.config.js';
import { db } from './config/db.config.js';
import { socketService } from './config/socket.config.js';
import { logger } from './utils/logger.js';

const startServer = async (): Promise<void> => {
  try {
    const app = createApp();
    const server = http.createServer(app);

    // Initialize Socket.IO with the HTTP server
    socketService.init(server);

    // Connect to database (gracefully continues if offline)
    await db.connect();

    // Listen on configured port
    server.listen(env.PORT, () => {
      logger.info(`Server listening on port ${env.PORT} in ${env.NODE_ENV} mode`);
      logger.info(`API Base URL: http://localhost:${env.PORT}${env.API_PREFIX}`);
      logger.info(`Health check: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
    });

    // Graceful shutdown handling
    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);

      server.close(async () => {
        logger.info('HTTP server closed');
        await db.disconnect();
        process.exit(0);
      });

      // Force close after 10s if stuck
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
