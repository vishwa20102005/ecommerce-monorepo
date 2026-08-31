import { Request, Response, NextFunction } from 'express';
import { wishlistService } from '../services/wishlist.service.js';
import { addToWishlistSchema } from '../validators/wishlist.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';

export class WishlistController {
  public async getWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const wishlist = await wishlistService.getWishlist(userId, guestId);
      ApiResponse.success(res, wishlist, 'Wishlist retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public async addToWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { productId } = addToWishlistSchema.parse(req.body);
      const wishlist = await wishlistService.addToWishlist(productId, userId, guestId);
      ApiResponse.success(res, wishlist, 'Product added to curated registry', 201);
    } catch (error) {
      next(error);
    }
  }

  public async removeFromWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { productId } = req.params;
      const wishlist = await wishlistService.removeFromWishlist(productId, userId, guestId);
      ApiResponse.success(res, wishlist, 'Product removed from wishlist');
    } catch (error) {
      next(error);
    }
  }

  public async moveToCart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { productId } = req.params;
      const result = await wishlistService.moveToCart(productId, userId, guestId);
      ApiResponse.success(res, result, 'Artifact transferred to consignment bag');
    } catch (error) {
      next(error);
    }
  }
}

export const wishlistController = new WishlistController();
