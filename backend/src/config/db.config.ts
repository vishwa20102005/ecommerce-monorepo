import mongoose from 'mongoose';
import { env } from './env.config.js';
import { logger } from '../utils/logger.js';

export class Database {
  private static instance: Database;
  private isConnected = false;

  private constructor() {}

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public async connect(): Promise<void> {
    if (this.isConnected) {
      logger.info('Database is already connected');
      return;
    }

    try {
      mongoose.connection.on('connected', () => {
        this.isConnected = true;
        logger.info('MongoDB connected successfully');
      });

      mongoose.connection.on('error', (err) => {
        logger.error('MongoDB connection error', err);
      });

      mongoose.connection.on('disconnected', () => {
        this.isConnected = false;
        logger.warn('MongoDB disconnected');
      });

      let attempts = 0;
      const maxAttempts = env.NODE_ENV === 'production' ? 3 : 1;
      const baseDelayMs = 1000;

      while (attempts < maxAttempts && !this.isConnected) {
        attempts++;
        try {
          await mongoose.connect(env.MONGODB_URI, {
            serverSelectionTimeoutMS: 4000,
            maxPoolSize: 20,
            minPoolSize: 5,
            socketTimeoutMS: 45000,
          });
          this.isConnected = true;
          break;
        } catch (err) {
          if (attempts >= maxAttempts) {
            throw err;
          }
          const delay = baseDelayMs * Math.pow(2, attempts - 1);
          logger.warn(`MongoDB connection attempt ${attempts} failed. Retrying in ${delay}ms...`);
          await new Promise((res) => setTimeout(res, delay));
        }
      }
    } catch (error) {
      logger.warn(
        'Could not connect to MongoDB. Server will continue in degraded mode (offline DB fallback).',
        error instanceof Error ? error.message : error
      );
    }
  }

  public async disconnect(): Promise<void> {
    if (!this.isConnected) return;
    await mongoose.disconnect();
    this.isConnected = false;
    logger.info('MongoDB disconnected cleanly');
  }

  public getStatus(): {
    status: 'connected' | 'disconnected' | 'connecting' | 'disconnecting' | 'disabled';
    host?: string;
    name?: string;
  } {
    const readyState = mongoose.connection.readyState;
    const stateMap: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    return {
      status: stateMap[readyState] || 'disconnected',
      host: mongoose.connection.host || undefined,
      name: mongoose.connection.name || undefined,
    };
  }
}

export const db = Database.getInstance();
