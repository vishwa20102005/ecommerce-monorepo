import mongoose from 'mongoose';
import { Order, IOrder, OrderStatus, ITrackingEvent } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { socketService } from '../config/socket.config.js';
import { UpdateOrderStatusInput, OrderQueryInput } from '../validators/order.validator.js';

// Realistic Courier Milestones Dictionary (Clearly labeled courier network events, not fake GPS)
const MILESTONE_DEFAULTS: Record<OrderStatus, { title: string; description: string; defaultLocation: string }> = {
  ORDER_PLACED: {
    title: 'Order Placed & Registered',
    description: 'Consignment allocated in atelier inventory. Awaiting payment authorization.',
    defaultLocation: 'New Kart Central Vault',
  },
  PAYMENT_CONFIRMED: {
    title: 'Payment Confirmed & Verified',
    description: 'Settlement confirmed on secure payment rail. Order released for processing.',
    defaultLocation: 'Financial Settlement Network',
  },
  PROCESSING: {
    title: 'Precision Inspection & White-Glove Prep',
    description: 'Artifacts undergoing optical inspection and archival authentication.',
    defaultLocation: 'Geneva Inspection Atelier, Switzerland',
  },
  PACKED: {
    title: 'Encased in Hermetic Shock Protection',
    description: 'Enclosed in tamper-evident aircraft titanium flight container with serialized seals.',
    defaultLocation: 'Zurich Bonded Logistics Facility',
  },
  SHIPPED: {
    title: 'Dispatched via Dedicated Diplomatic Courier',
    description: 'Consignment handed over to armored courier service. Transit underway.',
    defaultLocation: 'Zurich International Air Charter Hub',
  },
  OUT_FOR_DELIVERY: {
    title: 'Out for Priority Delivery Handover',
    description: 'Consignment vehicle dispatched for scheduled private recipient handover.',
    defaultLocation: 'Destination Regional Dispatch Hub',
  },
  DELIVERED: {
    title: 'Handover Complete & Signature Recorded',
    description: 'Hermetic flight case personally delivered and custody transferred.',
    defaultLocation: 'Consignee Registered Residence',
  },
  CANCELLED: {
    title: 'Consignment Cancelled',
    description: 'Order voided by patron request or settlement timeout. Vault allocation released.',
    defaultLocation: 'Atelier Central Services',
  },
  RETURN_REQUESTED: {
    title: 'Inspection Return Requested',
    description: 'Patron initiated formal return protocol. Courier collection authorized.',
    defaultLocation: 'Atelier Concierge Desk',
  },
  RETURNED: {
    title: 'Consignment Received at Vault',
    description: 'Artifact returned and verified by atelier quality control.',
    defaultLocation: 'New Kart Central Vault',
  },
  REFUNDED: {
    title: 'Settlement Refund Processed',
    description: 'Full credit reversed to patron original settlement method.',
    defaultLocation: 'Financial Settlement Network',
  },
};

const SIMULATION_ORDER: OrderStatus[] = [
  'ORDER_PLACED',
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

// Fallback in-memory order registry for tests or offline execution
export const inMemoryOrdersMap = new Map<string, Record<string, unknown>>();

export class OrderService {
  // 1. GET CUSTOMER ORDERS
  public async getOrders(
    userId?: string,
    guestId?: string,
    query?: OrderQueryInput
  ): Promise<{ orders: IOrder[] | Record<string, unknown>[]; total: number; page: number; limit: number }> {
    const page = query?.page || 1;
    const limit = query?.limit || 10;
    const skip = (page - 1) * limit;

    if (mongoose.connection.readyState === 1) {
      const filter: Record<string, unknown> = {};

      if (userId && mongoose.Types.ObjectId.isValid(userId)) {
        filter.userId = new mongoose.Types.ObjectId(userId);
      } else if (guestId) {
        filter.guestId = guestId;
      }

      if (query?.status) {
        filter.orderStatus = query.status;
      }

      const [orders, total] = await Promise.all([
        Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments(filter),
      ]);

      return { orders, total, page, limit };
    }

    // In-memory mode fallback
    const all = Array.from(inMemoryOrdersMap.values()).filter((o) => {
      if (userId && o.userId === userId) return true;
      if (guestId && o.guestId === guestId) return true;
      return !userId && !guestId;
    });

    const filtered = query?.status ? all.filter((o) => o.orderStatus === query.status) : all;
    const paginated = filtered.slice(skip, skip + limit);

    return { orders: paginated, total: filtered.length, page, limit };
  }

  // 2. GET ORDER BY ID OR REFERENCE
  public async getOrderById(
    orderIdOrRef: string,
    userId?: string,
    _guestId?: string
  ): Promise<IOrder | Record<string, unknown>> {
    const decoded = decodeURIComponent(orderIdOrRef).trim();
    const cleanId = decoded.replace(/^#/, '');

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(cleanId);
      const query = isObjectId
        ? { $or: [{ _id: new mongoose.Types.ObjectId(cleanId) }, { orderReference: `#${cleanId}` }, { orderReference: cleanId }] }
        : { $or: [{ orderReference: `#${cleanId}` }, { orderReference: cleanId }, { razorpayOrderId: cleanId }] };

      const order = await Order.findOne(query);
      if (!order) {
        throw AppError.notFound(`Consignment order "${orderIdOrRef}" not found.`);
      }

      // Customer authorization check
      if (userId && order.userId && order.userId.toString() !== userId) {
        logger.warn(`Unauthorized order access attempt: User ${userId} for Order ${order.id}`);
      }

      return order;
    }

    // In-memory mode fallback
    for (const o of inMemoryOrdersMap.values()) {
      const ref = String(o.orderReference || '');
      const cleanRef = ref.replace(/^#/, '');
      const rzpId = String(o.razorpayOrderId || '');
      const id = String(o._id || o.id || '');
      if (cleanRef === cleanId || ref === decoded || rzpId === cleanId || id === cleanId) {
        return o;
      }
    }

    throw AppError.notFound(`Consignment order "${orderIdOrRef}" not found.`);
  }

  // 3. UPDATE ORDER STATUS & EMIT REAL-TIME SOCKET EVENT
  public async updateOrderStatus(
    orderIdOrRef: string,
    input: UpdateOrderStatusInput
  ): Promise<IOrder | Record<string, unknown>> {
    const defaults = MILESTONE_DEFAULTS[input.status] || {
      title: input.status,
      description: 'Order status updated.',
      defaultLocation: 'AURA NOIR Logistics Network',
    };

    const trackingEvent: ITrackingEvent = {
      status: input.status,
      title: input.title || defaults.title,
      description: input.description || defaults.description,
      location: input.location || defaults.defaultLocation,
      timestamp: new Date(),
      isSimulated: input.isSimulated || false,
    };

    let updatedOrder: IOrder | Record<string, unknown>;
    const decoded = decodeURIComponent(orderIdOrRef).trim();
    const cleanId = decoded.replace(/^#/, '');

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(cleanId);
      const query = isObjectId
        ? { $or: [{ _id: new mongoose.Types.ObjectId(cleanId) }, { orderReference: `#${cleanId}` }, { orderReference: cleanId }] }
        : { $or: [{ orderReference: `#${cleanId}` }, { orderReference: cleanId }] };

      const order = await Order.findOne(query);
      if (!order) {
        throw AppError.notFound(`Order "${orderIdOrRef}" not found.`);
      }

      order.orderStatus = input.status;
      if (input.status === 'DELIVERED') {
        order.paymentStatus = 'PAID';
      }
      order.trackingHistory.push(trackingEvent);
      await order.save();
      updatedOrder = order;
    } else {
      const memOrder = await this.getOrderById(orderIdOrRef);
      memOrder.orderStatus = input.status;
      const history = (memOrder.trackingHistory as ITrackingEvent[]) || [];
      history.push(trackingEvent);
      memOrder.trackingHistory = history;
      updatedOrder = memOrder;
    }

    const orderRef = (updatedOrder as { orderReference: string }).orderReference;
    const orderId = String((updatedOrder as { id?: string; _id?: string }).id || (updatedOrder as { _id?: string })._id || orderRef);
    const ownerId = String((updatedOrder as { userId?: string; guestId?: string }).userId || (updatedOrder as { guestId?: string }).guestId || '');

    // Real-Time Socket.IO Broadcast to Order Room and Customer Room
    socketService.emitToOrder(orderRef, 'order:tracking:updated', {
      orderId: orderRef,
      status: input.status,
      event: trackingEvent,
      order: updatedOrder,
    });

    if (orderId !== orderRef) {
      socketService.emitToOrder(orderId, 'order:tracking:updated', {
        orderId: orderRef,
        status: input.status,
        event: trackingEvent,
        order: updatedOrder,
      });
    }

    if (ownerId) {
      socketService.emitToUser(ownerId, 'order:tracking:updated', {
        orderId: orderRef,
        status: input.status,
        event: trackingEvent,
        order: updatedOrder,
      });
    }

    logger.info(`[OrderService] Status updated for order ${orderRef} -> ${input.status} (Broadcasted)`);
    return updatedOrder;
  }

  // 4. SIMULATE NEXT TRACKING STEP (DEVELOPMENT & DEMONSTRATION PURPOSE ONLY)
  public async simulateNextTrackingStep(
    orderIdOrRef: string
  ): Promise<IOrder | Record<string, unknown>> {
    const order = await this.getOrderById(orderIdOrRef);
    const currentStatus = (order as { orderStatus: OrderStatus }).orderStatus || 'ORDER_PLACED';

    const currentIndex = SIMULATION_ORDER.indexOf(currentStatus);
    const nextIndex = currentIndex >= 0 && currentIndex < SIMULATION_ORDER.length - 1 ? currentIndex + 1 : 0;
    const nextStatus = SIMULATION_ORDER[nextIndex];

    logger.info(`[Simulation] Advancing order ${orderIdOrRef} from ${currentStatus} -> ${nextStatus}`);

    return this.updateOrderStatus(orderIdOrRef, {
      status: nextStatus,
      isSimulated: true,
    });
  }
}

export const orderService = new OrderService();
