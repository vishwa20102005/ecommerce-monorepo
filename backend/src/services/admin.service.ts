import mongoose from 'mongoose';
import {
  Product,
  Category,
  Order,
  User,
  AuditLog,
  IProduct,
  IOrder,
  ICategory,
  OrderStatus,
  ITrackingEvent,
} from '../models/index.js';
import { inMemoryProducts } from './product.service.js';
import { inMemoryOrdersMap } from './order.service.js';
import { inMemoryUsers } from './auth.service.js';
import { socketService } from '../config/socket.config.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

export const inMemoryAuditLogs: Record<string, unknown>[] = [];

export class AdminService {
  // AUDIT LOGGING HELPER
  public async logAction(
    adminEmail: string,
    action: string,
    resourceType: 'PRODUCT' | 'ORDER' | 'CATEGORY' | 'USER' | 'SYSTEM',
    resourceId?: string,
    details: Record<string, unknown> = {},
    ipAddress?: string
  ): Promise<void> {
    const entry = {
      adminEmail,
      action,
      resourceType,
      resourceId,
      details,
      ipAddress: ipAddress || '127.0.0.1',
      createdAt: new Date(),
    };

    inMemoryAuditLogs.unshift(entry);

    if (mongoose.connection.readyState === 1) {
      try {
        await AuditLog.create(entry);
      } catch (err) {
        logger.error('Failed to persist audit log in DB:', err);
      }
    }
    logger.info(`[AuditLog] ${adminEmail} performed ${action} on ${resourceType}:${resourceId || 'N/A'}`);
  }

  // 1. DASHBOARD OVERVIEW & KPIS
  public async getDashboardStats(): Promise<{
    totalUsers: number;
    totalProducts: number;
    totalOrders: number;
    revenueSummary: {
      totalRevenue: number;
      settledRevenue: number;
      averageOrderValue: number;
    };
    recentOrders: unknown[];
    lowStockProducts: unknown[];
  }> {
    if (mongoose.connection.readyState === 1) {
      const [totalUsers, totalProducts, totalOrders, orders, lowStockProducts] = await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
        Order.countDocuments(),
        Order.find().sort({ createdAt: -1 }),
        Product.find({ stock: { $lte: 5 } }).select('name slug stock price images'),
      ]);

      const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID');
      const settledRevenue = paidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
      const averageOrderValue = paidOrders.length > 0 ? Math.round(settledRevenue / paidOrders.length) : 0;

      return {
        totalUsers,
        totalProducts,
        totalOrders,
        revenueSummary: {
          totalRevenue,
          settledRevenue,
          averageOrderValue,
        },
        recentOrders: orders.slice(0, 8),
        lowStockProducts,
      };
    }

    // In-Memory Fallback
    const totalUsers = inMemoryUsers.size;
    const totalProducts = inMemoryProducts.length;
    const allOrders = Array.from(inMemoryOrdersMap.values());
    const totalOrders = allOrders.length;

    const paidOrders = allOrders.filter((o) => o.paymentStatus === 'PAID');
    const settledRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const totalRevenue = allOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const averageOrderValue = paidOrders.length > 0 ? Math.round(settledRevenue / paidOrders.length) : 0;

    const lowStockProducts = inMemoryProducts.filter((p) => (Number(p.stock) || 0) <= 5);

    return {
      totalUsers,
      totalProducts,
      totalOrders,
      revenueSummary: {
        totalRevenue,
        settledRevenue,
        averageOrderValue,
      },
      recentOrders: allOrders.slice(0, 8),
      lowStockProducts,
    };
  }

  // 2. ANALYTICS
  public async getAnalytics(): Promise<{
    statusBreakdown: Record<string, number>;
    paymentBreakdown: Record<string, number>;
    topProducts: unknown[];
  }> {
    const orders = mongoose.connection.readyState === 1
      ? await Order.find()
      : Array.from(inMemoryOrdersMap.values());

    const statusBreakdown: Record<string, number> = {};
    const paymentBreakdown: Record<string, number> = {};

    for (const o of orders) {
      const s = String(o.orderStatus || 'ORDER_PLACED');
      const p = String(o.paymentStatus || 'PENDING');
      statusBreakdown[s] = (statusBreakdown[s] || 0) + 1;
      paymentBreakdown[p] = (paymentBreakdown[p] || 0) + 1;
    }

    const products = mongoose.connection.readyState === 1
      ? await Product.find().sort({ rating: -1 }).limit(5)
      : inMemoryProducts.slice(0, 5);

    return {
      statusBreakdown,
      paymentBreakdown,
      topProducts: products,
    };
  }

  // 3. PRODUCT MANAGEMENT
  public async createProduct(
    data: Record<string, unknown>,
    adminEmail: string,
    ipAddress?: string
  ): Promise<IProduct | Record<string, unknown>> {
    const slug = String(data.slug || String(data.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'));

    let created: IProduct | Record<string, unknown>;
    if (mongoose.connection.readyState === 1) {
      const exists = await Product.findOne({ slug });
      if (exists) throw AppError.badRequest(`Product with slug "${slug}" already exists.`);
      created = await Product.create({ ...data, slug });
    } else {
      const newProduct = {
        _id: `prod_${Date.now()}`,
        id: `prod_${Date.now()}`,
        ...data,
        slug,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryProducts.unshift(newProduct);
      created = newProduct;
    }

    await this.logAction(adminEmail, 'PRODUCT_CREATE', 'PRODUCT', slug, { name: data.name, price: data.price }, ipAddress);
    return created;
  }

  public async updateProduct(
    idOrSlug: string,
    data: Record<string, unknown>,
    adminEmail: string,
    ipAddress?: string
  ): Promise<IProduct | Record<string, unknown>> {
    let updated: IProduct | Record<string, unknown> | null = null;

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
      const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug };
      updated = await Product.findOneAndUpdate(query, data, { new: true });
    } else {
      const idx = inMemoryProducts.findIndex((p) => p.slug === idOrSlug || p.id === idOrSlug || p._id === idOrSlug);
      if (idx !== -1) {
        inMemoryProducts[idx] = { ...inMemoryProducts[idx], ...data, updatedAt: new Date() };
        updated = inMemoryProducts[idx];
      }
    }

    if (!updated) throw AppError.notFound(`Product "${idOrSlug}" not found.`);

    await this.logAction(adminEmail, 'PRODUCT_UPDATE', 'PRODUCT', idOrSlug, data, ipAddress);
    return updated;
  }

  public async deleteProduct(
    idOrSlug: string,
    adminEmail: string,
    ipAddress?: string
  ): Promise<void> {
    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
      const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug };
      const res = await Product.findOneAndDelete(query);
      if (!res) throw AppError.notFound(`Product "${idOrSlug}" not found.`);
    } else {
      const idx = inMemoryProducts.findIndex((p) => p.slug === idOrSlug || p.id === idOrSlug || p._id === idOrSlug);
      if (idx === -1) throw AppError.notFound(`Product "${idOrSlug}" not found.`);
      inMemoryProducts.splice(idx, 1);
    }

    await this.logAction(adminEmail, 'PRODUCT_DELETE', 'PRODUCT', idOrSlug, {}, ipAddress);
  }

  public async updateStock(
    idOrSlug: string,
    stock: number,
    adminEmail: string,
    ipAddress?: string
  ): Promise<IProduct | Record<string, unknown>> {
    if (stock < 0) throw AppError.badRequest('Stock quantity cannot be negative.');

    const updated = await this.updateProduct(idOrSlug, { stock }, adminEmail, ipAddress);
    await this.logAction(adminEmail, 'STOCK_UPDATE', 'PRODUCT', idOrSlug, { stock }, ipAddress);
    return updated;
  }

  // 4. CATEGORY MANAGEMENT
  public async createCategory(
    data: Record<string, unknown>,
    adminEmail: string,
    ipAddress?: string
  ): Promise<ICategory | Record<string, unknown>> {
    const slug = String(data.slug || String(data.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'));

    let created: ICategory | Record<string, unknown>;
    if (mongoose.connection.readyState === 1) {
      created = await Category.create({ ...data, slug });
    } else {
      created = { ...data, slug, _id: `cat_${Date.now()}` };
    }

    await this.logAction(adminEmail, 'CATEGORY_CREATE', 'CATEGORY', slug, { name: data.name }, ipAddress);
    return created;
  }

  // 5. ORDER MANAGEMENT & RETURNS ARCHITECTURE
  public async getOrders(filters: { status?: OrderStatus; search?: string; page?: number; limit?: number }): Promise<{
    orders: unknown[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    if (mongoose.connection.readyState === 1) {
      const query: Record<string, unknown> = {};
      if (filters.status) query.orderStatus = filters.status;
      if (filters.search) {
        query.$or = [
          { orderReference: { $regex: filters.search, $options: 'i' } },
          { 'shippingAddress.fullName': { $regex: filters.search, $options: 'i' } },
        ];
      }

      const [orders, total] = await Promise.all([
        Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments(query),
      ]);

      return { orders, total, page, limit };
    }

    // In-memory
    let all = Array.from(inMemoryOrdersMap.values());
    if (filters.status) {
      all = all.filter((o) => o.orderStatus === filters.status);
    }
    if (filters.search) {
      const s = filters.search.toLowerCase();
      all = all.filter(
        (o) =>
          String(o.orderReference || '').toLowerCase().includes(s) ||
          String((o.shippingAddress as { fullName?: string })?.fullName || '').toLowerCase().includes(s)
      );
    }

    return {
      orders: all.slice(skip, skip + limit),
      total: all.length,
      page,
      limit,
    };
  }

  public async updateOrderStatus(
    orderIdOrRef: string,
    status: OrderStatus,
    details: { title?: string; description?: string; location?: string },
    adminEmail: string,
    ipAddress?: string
  ): Promise<IOrder | Record<string, unknown>> {
    const cleanId = decodeURIComponent(orderIdOrRef).trim().replace(/^#/, '');

    const trackingEvent: ITrackingEvent = {
      status,
      title: details.title || `Status updated to ${status}`,
      description: details.description || `Milestone updated by authorized atelier concierge (${adminEmail}).`,
      location: details.location || 'AURA NOIR Central Vault',
      timestamp: new Date(),
      isSimulated: false,
    };

    let updated: IOrder | Record<string, unknown>;

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(cleanId);
      const query = isObjectId
        ? { $or: [{ _id: cleanId }, { orderReference: `#${cleanId}` }, { orderReference: cleanId }] }
        : { $or: [{ orderReference: `#${cleanId}` }, { orderReference: cleanId }] };

      const order = await Order.findOne(query);
      if (!order) throw AppError.notFound(`Order "${orderIdOrRef}" not found.`);

      order.orderStatus = status;
      order.trackingHistory.push(trackingEvent);
      await order.save();
      updated = order;
    } else {
      let found: Record<string, unknown> | null = null;
      for (const o of inMemoryOrdersMap.values()) {
        const ref = String(o.orderReference || '').replace(/^#/, '');
        if (ref === cleanId || String(o._id || o.id) === cleanId) {
          found = o;
          break;
        }
      }
      if (!found) throw AppError.notFound(`Order "${orderIdOrRef}" not found.`);

      found.orderStatus = status;
      const history = (found.trackingHistory as ITrackingEvent[]) || [];
      history.push(trackingEvent);
      found.trackingHistory = history;
      updated = found;
    }

    const orderRef = String((updated as { orderReference: string }).orderReference);
    const userId = String((updated as { userId?: string }).userId || (updated as { guestId?: string }).guestId || '');

    // Real-Time Socket.IO Notification
    socketService.emitToOrder(orderRef, 'order:tracking:updated', {
      orderId: orderRef,
      status,
      event: trackingEvent,
      order: updated,
    });
    if (userId) {
      socketService.emitToUser(userId, 'order:tracking:updated', {
        orderId: orderRef,
        status,
        event: trackingEvent,
        order: updated,
      });
    }

    await this.logAction(adminEmail, 'ORDER_STATUS_UPDATE', 'ORDER', orderRef, { status, details }, ipAddress);
    return updated;
  }

  public async cancelOrder(
    orderIdOrRef: string,
    reason: string,
    adminEmail: string,
    ipAddress?: string
  ): Promise<IOrder | Record<string, unknown>> {
    return this.updateOrderStatus(
      orderIdOrRef,
      'CANCELLED',
      {
        title: 'Consignment Cancelled by Atelier Concierge',
        description: `Order cancelled. Reason: ${reason}`,
        location: 'AURA NOIR Concierge Operations',
      },
      adminEmail,
      ipAddress
    );
  }

  public async manageReturn(
    orderIdOrRef: string,
    action: 'APPROVE' | 'RECEIVE' | 'REFUND',
    adminEmail: string,
    ipAddress?: string
  ): Promise<IOrder | Record<string, unknown>> {
    const statusMap: Record<string, OrderStatus> = {
      APPROVE: 'RETURN_REQUESTED',
      RECEIVE: 'RETURNED',
      REFUND: 'REFUNDED',
    };

    const targetStatus = statusMap[action];
    const detailsMap = {
      APPROVE: {
        title: 'Return Collection Authorized',
        description: 'Patron return protocol authorized. Diplomatic courier collection initiated.',
      },
      RECEIVE: {
        title: 'Artifact Received at Vault',
        description: 'Consignment returned and verified by atelier quality control.',
      },
      REFUND: {
        title: 'Refund Credit Reversed',
        description: 'Full settlement refunded to patron original payment rail.',
      },
    };

    return this.updateOrderStatus(
      orderIdOrRef,
      targetStatus,
      detailsMap[action],
      adminEmail,
      ipAddress
    );
  }

  // 6. USER / CUSTOMER MANAGEMENT
  public async getCustomers(filters: { search?: string; status?: string }): Promise<unknown[]> {
    if (mongoose.connection.readyState === 1) {
      const query: Record<string, unknown> = { role: 'CUSTOMER' };
      if (filters.status) query.status = filters.status;
      if (filters.search) {
        query.$or = [
          { name: { $regex: filters.search, $options: 'i' } },
          { email: { $regex: filters.search, $options: 'i' } },
        ];
      }
      return User.find(query).select('-passwordHash').sort({ createdAt: -1 });
    }

    // In-memory
    let users = Array.from(inMemoryUsers.values()).filter((u) => u.role === 'CUSTOMER');
    if (filters.status) users = users.filter((u) => u.status === filters.status);
    if (filters.search) {
      const s = filters.search.toLowerCase();
      users = users.filter((u) => String(u.name).toLowerCase().includes(s) || String(u.email).toLowerCase().includes(s));
    }
    return users;
  }

  public async getCustomerOrders(userId: string): Promise<unknown[]> {
    if (mongoose.connection.readyState === 1) {
      return Order.find({ userId }).sort({ createdAt: -1 });
    }
    return Array.from(inMemoryOrdersMap.values()).filter((o) => o.userId === userId || o.guestId === userId);
  }

  public async updateCustomerStatus(
    userId: string,
    status: 'ACTIVE' | 'SUSPENDED',
    adminEmail: string,
    ipAddress?: string
  ): Promise<unknown> {
    let updated: unknown = null;

    if (mongoose.connection.readyState === 1) {
      updated = await User.findByIdAndUpdate(userId, { status }, { new: true }).select('-passwordHash');
    } else {
      for (const u of inMemoryUsers.values()) {
        if (u.id === userId || u._id === userId) {
          u.status = status;
          updated = u;
          break;
        }
      }
    }

    if (!updated) throw AppError.notFound(`Customer "${userId}" not found.`);

    await this.logAction(adminEmail, 'USER_STATUS_UPDATE', 'USER', userId, { status }, ipAddress);
    return updated;
  }

  // 7. AUDIT LOGS
  public async getAuditLogs(page = 1, limit = 50): Promise<{
    logs: unknown[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;

    if (mongoose.connection.readyState === 1) {
      const [logs, total] = await Promise.all([
        AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
        AuditLog.countDocuments(),
      ]);
      return { logs, total, page, limit };
    }

    return {
      logs: inMemoryAuditLogs.slice(skip, skip + limit),
      total: inMemoryAuditLogs.length,
      page,
      limit,
    };
  }
}

export const adminService = new AdminService();
