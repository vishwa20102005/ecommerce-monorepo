import { Request, Response, NextFunction } from 'express';
import { addressService } from '../services/address.service.js';
import { addressSchema } from '../validators/address.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';

export class AddressController {
  public async getAddresses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const addresses = await addressService.getAddresses(userId, guestId);
      ApiResponse.success(res, addresses, 'Addresses retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public async createAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const input = addressSchema.parse(req.body);
      const address = await addressService.createAddress(input, userId, guestId);
      ApiResponse.success(res, address, 'Address added successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public async updateAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;
      const input = addressSchema.partial().parse(req.body);
      const address = await addressService.updateAddress(id, input, userId, guestId);
      ApiResponse.success(res, address, 'Address updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async deleteAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;
      await addressService.deleteAddress(id, userId, guestId);
      ApiResponse.success(res, null, 'Address deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  public async setDefaultAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;
      const address = await addressService.setDefaultAddress(id, userId, guestId);
      ApiResponse.success(res, address, 'Default delivery address updated');
    } catch (error) {
      next(error);
    }
  }
}

export const addressController = new AddressController();
