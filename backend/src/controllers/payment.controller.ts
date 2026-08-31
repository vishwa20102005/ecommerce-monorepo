import { Request, Response, NextFunction } from 'express';
import { paymentService } from '../services/payment.service.js';
import {
  createPaymentOrderSchema,
  createCodOrderSchema,
  verifyPaymentSchema,
} from '../validators/payment.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';
import { AppError } from '../utils/appError.js';

export class PaymentController {
  public async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = createPaymentOrderSchema.parse(req.body);

      const orderPayload = await paymentService.createPaymentOrder(input, userId, guestId);

      ApiResponse.success(
        res,
        orderPayload,
        'Razorpay Order generated successfully. Proceed with checkout.',
        201
      );
    } catch (error) {
      next(error);
    }
  }

  public async createCodOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = createCodOrderSchema.parse(req.body);

      const confirmedOrder = await paymentService.createCodOrder(input, userId, guestId);

      ApiResponse.success(
        res,
        confirmedOrder,
        'Cash on delivery order placed successfully.',
        201
      );
    } catch (error) {
      next(error);
    }
  }

  public async verifyPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = verifyPaymentSchema.parse(req.body);

      const confirmedOrder = await paymentService.verifyPayment(input, userId, guestId);

      ApiResponse.success(
        res,
        confirmedOrder,
        'Payment verified and order confirmed successfully.'
      );
    } catch (error) {
      next(error);
    }
  }

  public async handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const signature = req.headers['x-razorpay-signature'] as string;
      if (!signature) {
        throw AppError.badRequest('Missing x-razorpay-signature header');
      }

      const rawBody =
        (req as unknown as { rawBody?: Buffer }).rawBody ||
        JSON.stringify(req.body);

      const result = await paymentService.handleWebhook(rawBody, signature);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const paymentController = new PaymentController();
