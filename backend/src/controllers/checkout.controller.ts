import { Request, Response, NextFunction } from 'express';
import { checkoutService } from '../services/checkout.service.js';
import {
  checkoutValidationSchema,
  checkoutPrepareSchema,
} from '../validators/checkout.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';

export class CheckoutController {
  public async validateCheckout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { shippingOption, voucherCode } = checkoutValidationSchema.parse(req.body);

      const summary = await checkoutService.validateCheckout(
        userId,
        guestId,
        shippingOption,
        voucherCode
      );

      ApiResponse.success(
        res,
        summary,
        'Consignment inventory and authoritative pricing verified'
      );
    } catch (error) {
      next(error);
    }
  }

  public async prepareCheckout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = checkoutPrepareSchema.parse(req.body);

      const session = await checkoutService.prepareCheckoutSession(input, userId, guestId);

      ApiResponse.success(
        res,
        session,
        'Checkout authorization prepared. Ready for settlement.'
      );
    } catch (error) {
      next(error);
    }
  }
}

export const checkoutController = new CheckoutController();
