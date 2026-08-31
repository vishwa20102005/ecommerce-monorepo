import { db } from '../config/db.config.js';
import { env } from '../config/env.config.js';
import { HealthCheckData } from '../types/index.js';

export class HealthService {
  private static formatUptime(seconds: number): string {
    const days = Math.floor(seconds / (3600 * 24));
    const hours = Math.floor((seconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    parts.push(`${remainingSeconds}s`);

    return parts.join(' ');
  }

  public static getHealth(): HealthCheckData {
    const uptimeSec = process.uptime();
    const memory = process.memoryUsage();
    const dbStatus = db.getStatus();

    const overallStatus: 'UP' | 'DOWN' | 'DEGRADED' =
      dbStatus.status === 'connected' ? 'UP' : 'DEGRADED';

    return {
      status: overallStatus,
      service: 'nova-ecommerce-api',
      version: '1.0.0',
      uptime: Math.floor(uptimeSec),
      uptimeFormatted: this.formatUptime(uptimeSec),
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      memoryUsage: {
        heapUsedMB: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMB: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
        rssMB: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
      },
      database: dbStatus,
    };
  }
}
