import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { adminService } from '../services/admin.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { orderStatusEnum } from '../validators/order.validator.js';
import { OrderStatus } from '../models/index.js';

const createProductSchema = z.object({
  name: z.string().min(2),
  slug: z.string().optional(),
  description: z.string().min(10),
  brand: z.string().default('AURA NOIR'),
  category: z.string().min(1),
  price: z.number().positive(),
  discountPrice: z.number().optional(),
  images: z.array(z.string()).min(1),
  stock: z.number().int().nonnegative(),
  specifications: z.record(z.string()).optional().default({}),
  variants: z.array(z.any()).optional().default([]),
  featured: z.boolean().optional().default(false),
});

const updateStockSchema = z.object({
  stock: z.number().int().nonnegative('Stock cannot be negative.'),
});

const updateOrderStatusSchema = z.object({
  status: orderStatusEnum,
  title: z.string().optional(),
  description: z.string().optional(),
  location: z.string().optional(),
});

const cancelOrderSchema = z.object({
  reason: z.string().min(3).default('Customer requested cancellation'),
});

const returnActionSchema = z.object({
  action: z.enum(['APPROVE', 'RECEIVE', 'REFUND']),
});

const userStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export class AdminController {
  // 1. STATS & ANALYTICS
  public async getStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await adminService.getDashboardStats();
      ApiResponse.success(res, stats, 'Dashboard executive KPIs retrieved successfully.');
    } catch (error) {
      next(error);
    }
  }

  public async getAnalytics(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const analytics = await adminService.getAnalytics();
      ApiResponse.success(res, analytics, 'Sales and order analytics retrieved successfully.');
    } catch (error) {
      next(error);
    }
  }

  // 2. PRODUCT MANAGEMENT
  public async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = createProductSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const product = await adminService.createProduct(data, adminEmail, ip);
      ApiResponse.created(res, product, 'Artifact created and logged in catalog.');
    } catch (error) {
      next(error);
    }
  }

  public async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const product = await adminService.updateProduct(id, req.body, adminEmail, ip);
      ApiResponse.success(res, product, 'Artifact metadata updated successfully.');
    } catch (error) {
      next(error);
    }
  }

  public async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      await adminService.deleteProduct(id, adminEmail, ip);
      ApiResponse.success(res, null, 'Artifact decommissioned from catalog.');
    } catch (error) {
      next(error);
    }
  }

  public async updateStock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { stock } = updateStockSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const product = await adminService.updateStock(id, stock, adminEmail, ip);
      ApiResponse.success(res, product, `Stock updated to ${stock} units.`);
    } catch (error) {
      next(error);
    }
  }

  // 3. CATEGORY
  public async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;
      const cat = await adminService.createCategory(req.body, adminEmail, ip);
      ApiResponse.created(res, cat, 'Category registered in catalog.');
    } catch (error) {
      next(error);
    }
  }

  // 4. ORDERS & RETURNS
  public async getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, search, page, limit } = req.query;
      const result = await adminService.getOrders({
        status: status as OrderStatus | undefined,
        search: search as string,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
      });

      ApiResponse.success(res, result.orders, 'Orders retrieved successfully.', 200, {
        total: result.total,
        page: result.page,
        limit: result.limit,
      });
    } catch (error) {
      next(error);
    }
  }

  public async updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { status, title, description, location } = updateOrderStatusSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const order = await adminService.updateOrderStatus(
        id,
        status,
        { title, description, location },
        adminEmail,
        ip
      );
      ApiResponse.success(res, order, `Order status updated to ${status} and broadcasted.`);
    } catch (error) {
      next(error);
    }
  }

  public async cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { reason } = cancelOrderSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const order = await adminService.cancelOrder(id, reason, adminEmail, ip);
      ApiResponse.success(res, order, 'Order cancelled successfully.');
    } catch (error) {
      next(error);
    }
  }

  public async manageReturn(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { action } = returnActionSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const order = await adminService.manageReturn(id, action, adminEmail, ip);
      ApiResponse.success(res, order, `Return ${action} executed successfully.`);
    } catch (error) {
      next(error);
    }
  }

  // 5. USER MANAGEMENT
  public async getCustomers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { search, status } = req.query;
      const customers = await adminService.getCustomers({
        search: search as string,
        status: status as string,
      });
      ApiResponse.success(res, customers, 'Customers retrieved successfully.');
    } catch (error) {
      next(error);
    }
  }

  public async getCustomerOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const orders = await adminService.getCustomerOrders(id);
      ApiResponse.success(res, orders, 'Customer orders retrieved.');
    } catch (error) {
      next(error);
    }
  }

  public async updateCustomerStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = userStatusSchema.parse(req.body);
      const adminEmail = req.user?.email || 'admin@auranoir.luxury';
      const ip = req.ip;

      const user = await adminService.updateCustomerStatus(id, status, adminEmail, ip);
      ApiResponse.success(res, user, `Customer status updated to ${status}.`);
    } catch (error) {
      next(error);
    }
  }

  // 6. AUDIT LOGS
  public async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = req.query;
      const result = await adminService.getAuditLogs(
        page ? Number(page) : 1,
        limit ? Number(limit) : 50
      );
      ApiResponse.success(res, result.logs, 'Audit ledger retrieved.', 200, {
        total: result.total,
        page: result.page,
        limit: result.limit,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
