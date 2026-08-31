import { Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/health.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class HealthController {
  public static checkHealth(_req: Request, res: Response, next: NextFunction): void {
    try {
      const healthData = HealthService.getHealth();
      ApiResponse.success(
        res,
        healthData,
        healthData.status === 'UP'
          ? 'Service is healthy and fully operational'
          : 'Service is running (database disconnected or standby)',
        200
      );
    } catch (error) {
      next(error);
    }
  }
}
