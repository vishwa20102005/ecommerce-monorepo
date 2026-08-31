import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

const loginSchema = z.object({
  email: z.string().email('Invalid email address format.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Invalid email address format.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const sendOtpSchema = z.object({
  phone: z.string().min(10, 'Phone number must have at least 10 digits.'),
  purpose: z.enum(['REGISTRATION', 'LOGIN']).optional(),
});

const verifyOtpSchema = z.object({
  phone: z.string().min(10, 'Phone number must have at least 10 digits.'),
  code: z.string().min(4).max(8, 'Verification code must be between 4 and 8 digits.'),
  name: z.string().optional(),
});

export class AuthController {
  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await authService.login(email, password);
      ApiResponse.success(res, result, 'Authentication successful.');
    } catch (error) {
      next(error);
    }
  }

  public async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password } = registerSchema.parse(req.body);
      const result = await authService.register(name, email, password);
      ApiResponse.created(res, result, 'Patron registered successfully in luxury vault.');
    } catch (error) {
      next(error);
    }
  }

  public async sendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { phone, purpose } = sendOtpSchema.parse(req.body);
      const result = await authService.sendOtp(phone, purpose);
      ApiResponse.success(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }

  public async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { phone, code, name } = verifyOtpSchema.parse(req.body);
      const result = await authService.verifyOtp(phone, code, name);
      ApiResponse.success(res, result, 'Verification successful. Welcome to the luxury vault.');
    } catch (error) {
      next(error);
    }
  }

  public async logout(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      ApiResponse.success(res, { loggedOut: true }, 'Session terminated successfully.');
    } catch (error) {
      next(error);
    }
  }

  public async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('No authenticated session found.');
      }
      const user = await authService.getUserById(req.user.userId);
      ApiResponse.success(res, user || req.user, 'Current session retrieved successfully.');
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
