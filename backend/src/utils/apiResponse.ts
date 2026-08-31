import { Response } from 'express';
import { ApiResponseEnvelope } from '../types/index.js';

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode = 200,
    meta?: Record<string, unknown>
  ): Response<ApiResponseEnvelope<T>> {
    const payload: ApiResponseEnvelope<T> = {
      success: true,
      statusCode,
      message,
      data,
      ...(meta ? { meta } : {}),
      timestamp: new Date().toISOString(),
    };
    return res.status(statusCode).json(payload);
  }

  static created<T>(
    res: Response,
    data: T,
    message = 'Resource created successfully',
    meta?: Record<string, unknown>
  ): Response<ApiResponseEnvelope<T>> {
    return this.success(res, data, message, 201, meta);
  }

  static error(
    res: Response,
    message = 'An unexpected error occurred',
    statusCode = 500,
    errors?: unknown
  ): Response<ApiResponseEnvelope<null>> {
    const payload: ApiResponseEnvelope<null> = {
      success: false,
      statusCode,
      message,
      ...(errors ? { meta: { errors } } : {}),
      timestamp: new Date().toISOString(),
    };
    return res.status(statusCode).json(payload);
  }
}
