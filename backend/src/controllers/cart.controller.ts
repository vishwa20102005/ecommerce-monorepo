import { Request, Response, NextFunction } from 'express';
import { cartService } from '../services/cart.service.js';
import {
  addToCartSchema,
  updateCartItemSchema,
  applyVoucherSchema,
  mergeCartSchema,
} from '../validators/cart.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';

export class CartController {
  public async getCart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const cart = await cartService.getCart(userId, guestId);
      ApiResponse.success(res, cart, 'Cart retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public async addItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = addToCartSchema.parse(req.body);
      const cart = await cartService.addItem(input, userId, guestId);
      ApiResponse.success(res, cart, 'Item added to consignment bag', 201);
    } catch (error) {
      next(error);
    }
  }

  public async updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;
      const { quantity } = updateCartItemSchema.parse(req.body);
      const cart = await cartService.updateItemQuantity(id, quantity, userId, guestId);
      ApiResponse.success(res, cart, 'Item quantity updated');
    } catch (error) {
      next(error);
    }
  }

  public async removeItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;
      const cart = await cartService.removeItem(id, userId, guestId);
      ApiResponse.success(res, cart, 'Item removed from consignment bag');
    } catch (error) {
      next(error);
    }
  }

  public async applyVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { code } = applyVoucherSchema.parse(req.body);
      const cart = await cartService.applyVoucher(code, userId, guestId);
      ApiResponse.success(res, cart, 'Privilege voucher applied successfully');
    } catch (error) {
      next(error);
    }
  }

  public async mergeCart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = (req.headers['x-user-id'] as string) || req.body.userId;
      const { guestId } = mergeCartSchema.parse(req.body);
      const cart = await cartService.mergeCart(guestId, userId);
      ApiResponse.success(res, cart, 'Guest cart merged into user account');
    } catch (error) {
      next(error);
    }
  }
}

export const cartController = new CartController();
