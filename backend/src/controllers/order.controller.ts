import { Request, Response, NextFunction } from 'express';
import { orderService } from '../services/order.service.js';
import { orderQuerySchema, updateOrderStatusSchema } from '../validators/order.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getSessionIdentifiers } from '../utils/authHelper.js';

export class OrderController {
  public async getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const query = orderQuerySchema.parse(req.query);

      const result = await orderService.getOrders(userId, guestId, query);

      ApiResponse.success(
        res,
        result.orders,
        'Customer consignment orders retrieved successfully.',
        200,
        {
          page: result.page,
          limit: result.limit,
          total: result.total,
        }
      );
    } catch (error) {
      next(error);
    }
  }

  public async getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, guestId } = getSessionIdentifiers(req);
      const { id } = req.params;

      const order = await orderService.getOrderById(id, userId, guestId);

      ApiResponse.success(
        res,
        order,
        'Consignment order details and telemetry retrieved successfully.'
      );
    } catch (error) {
      next(error);
    }
  }

  public async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const input = updateOrderStatusSchema.parse(req.body);

      const updated = await orderService.updateOrderStatus(id, input);

      ApiResponse.success(
        res,
        updated,
        `Consignment order status updated to ${input.status} and broadcasted via real-time WebSocket.`
      );
    } catch (error) {
      next(error);
    }
  }

  public async simulateStep(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const simulated = await orderService.simulateNextTrackingStep(id);

      ApiResponse.success(
        res,
        simulated,
        'Order milestone advanced in simulated test mode.'
      );
    } catch (error) {
      next(error);
    }
  }
}

export const orderController = new OrderController();
