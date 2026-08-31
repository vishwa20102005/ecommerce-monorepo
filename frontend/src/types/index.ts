export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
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
