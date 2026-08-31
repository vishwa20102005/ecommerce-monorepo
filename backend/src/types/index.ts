import { Request } from 'express';

export interface ApiResponseEnvelope<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  meta?: Record<string, unknown>;
  timestamp: string;
}

export interface HealthCheckData {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  service: string;
  version: string;
  uptime: number;
  uptimeFormatted: string;
  timestamp: string;
  environment: string;
  memoryUsage: {
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
  };
  database: {
    status: 'connected' | 'disconnected' | 'connecting' | 'disconnecting' | 'disabled';
    host?: string;
    name?: string;
  };
}

import { AuthPayload } from '../services/auth.service.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}
