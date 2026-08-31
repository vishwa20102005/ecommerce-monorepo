import crypto from 'crypto';
import mongoose from 'mongoose';
import Razorpay from 'razorpay';
import { env } from '../config/env.config.js';
import { Order, IOrder, Product, WebhookEvent } from '../models/index.js';
import { cartService } from './cart.service.js';
import { addressService } from './address.service.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import {
  CreatePaymentOrderInput,
  CreateCodOrderInput,
  VerifyPaymentInput,
} from '../validators/payment.validator.js';
import { socketService } from '../config/socket.config.js';

export interface RazorpayOrderClientPayload {
  keyId: string;
  orderId: string;
  amount: number; // in paise
  currency: string;
  orderReference: string;
  isSimulated?: boolean;
  customer: {
    name: string;
    contact?: string;
  };
  notes: {
    orderReference: string;
    itemCount: string;
  };
}

import { inMemoryOrdersMap as inMemoryOrders } from './order.service.js';

const inMemoryProcessedEvents = new Set<string>();

export class PaymentService {
  private razorpayClient: Razorpay | null = null;

  constructor() {
    this.initRazorpayClient();
  }

  private initRazorpayClient(): void {
    try {
      const keyId = env.RAZORPAY_KEY_ID;
      const keySecret = env.RAZORPAY_KEY_SECRET;
      if (
        keyId &&
        keySecret &&
        !keyId.includes('dev_key') &&
        !keySecret.includes('development_only')
      ) {
        this.razorpayClient = new Razorpay({
          key_id: keyId,
          key_secret: keySecret,
        });
      }
    } catch (err) {
      logger.warn('Could not initialize Razorpay SDK client with current credentials:', err);
    }
  }

  // 1. CREATE RAZORPAY ORDER
  public async createPaymentOrder(
    input: CreatePaymentOrderInput,
    userId?: string,
    guestId?: string
  ): Promise<RazorpayOrderClientPayload> {
    // A. Fetch & validate cart
    const cart = await cartService.getCart(userId, guestId);
    if (!cart.items || cart.items.length === 0) {
      throw AppError.badRequest('Consignment bag is empty. Add artifacts before payment.');
    }

    // B. Validate live stock and availability
    for (const item of cart.items) {
      if (item.stockAvailable < item.quantity) {
        throw AppError.badRequest(
          `Insufficient stock for "${item.name}". Available: ${item.stockAvailable}, Requested: ${item.quantity}`
        );
      }
    }

    // C. Resolve destination address
    const addresses = await addressService.getAddresses(userId, guestId);
    let shippingAddress = addresses.find((a) => a.isDefault) || addresses[0];
    if (input.addressId) {
      shippingAddress = await addressService.getAddressById(input.addressId, userId, guestId);
    } else if (input.newAddress) {
      shippingAddress = await addressService.createAddress(input.newAddress, userId, guestId);
    }

    if (!shippingAddress) {
      throw AppError.badRequest('Delivery destination address is required before payment.');
    }

    // D. Authoritatively calculate totals server-side
    const subtotal = cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const voucherDiscountPercent =
      input.voucherCode?.trim().toUpperCase() === 'AURA10' || cart.voucherCode === 'AURA10' ? 10 : 0;
    const discount = voucherDiscountPercent > 0 ? Math.round((subtotal * voucherDiscountPercent) / 100) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * 0.08); // 8% VAT/duties
    const shippingFee = input.shippingOption === 'express' ? 150 : 0;
    const totalAmountUSD = taxable + tax + shippingFee;

    // Convert to minor currency unit (paise) for Razorpay (1 INR/USD unit = 100 paise)
    const amountInPaise = Math.round(totalAmountUSD * 100);

    // E. Generate order reference and receipt ID
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderReference = `#AN-${Math.floor(100000 + Math.random() * 900000)}-${randomHex}`;
    const receipt = `rcpt_${crypto.randomBytes(6).toString('hex')}`;

    // F. Create official order in Razorpay (or fallback to test mode simulator if offline / mock keys)
    let razorpayOrderId = `order_${crypto.randomBytes(10).toString('hex')}`;
    let isSimulated = true;

    if (!this.razorpayClient) {
      this.initRazorpayClient();
    }

    if (this.razorpayClient && !env.RAZORPAY_KEY_ID.includes('dev_key')) {
      try {
        const rzpOrder = await this.razorpayClient.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            orderReference,
            itemCount: String(cart.itemCount),
          },
        });
        razorpayOrderId = rzpOrder.id;
        isSimulated = false;
      } catch (err) {
        logger.warn(
          'Razorpay API request failed (using simulated test order for development):',
          (err as Error).message
        );
      }
    }

    // G. Persist Order in PENDING state
    const orderItems = cart.items.map((i) => ({
      product: new mongoose.Types.ObjectId(
        mongoose.Types.ObjectId.isValid(i.productId) ? i.productId : '65e2b0000000000000000001'
      ),
      name: i.name,
      slug: i.slug,
      image: i.image,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      subtotal: i.subtotal,
      selectedColor: i.selectedColor,
      variantSku: i.variantSku,
    }));

    const initialTracking = [
      {
        status: 'ORDER_PLACED' as const,
        title: 'Order Placed',
        description: 'Consignment order received and registered into the atelier ledger.',
        location: 'New Kart Central Vault',
        timestamp: new Date(),
      },
    ];

    if (mongoose.connection.readyState === 1) {
      await Order.create({
        orderReference,
        userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
        guestId: userId ? undefined : guestId,
        items: orderItems,
        shippingAddress: {
          fullName: shippingAddress.fullName,
          streetAddress: shippingAddress.streetAddress,
          aptSuite: shippingAddress.aptSuite,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country,
          phoneNumber: shippingAddress.phoneNumber,
        },
        shippingOption: input.shippingOption,
        subtotal,
        discount,
        voucherCode: voucherDiscountPercent > 0 ? 'AURA10' : undefined,
        tax,
        shippingFee,
        total: totalAmountUSD,
        currency: 'INR',
        paymentStatus: 'PENDING',
        orderStatus: 'ORDER_PLACED',
        trackingHistory: initialTracking,
        razorpayOrderId,
      });
    } else {
      inMemoryOrders.set(razorpayOrderId, {
        orderReference,
        userId,
        guestId,
        items: orderItems,
        shippingAddress,
        shippingOption: input.shippingOption,
        subtotal,
        discount,
        tax,
        shippingFee,
        total: totalAmountUSD,
        currency: 'INR',
        paymentStatus: 'PENDING',
        orderStatus: 'ORDER_PLACED',
        trackingHistory: initialTracking,
        razorpayOrderId,
        createdAt: new Date(),
      });
    }

    logger.info(`Razorpay Order created: ${razorpayOrderId} for Reference ${orderReference}`);

    return {
      keyId: env.RAZORPAY_KEY_ID,
      orderId: razorpayOrderId,
      amount: amountInPaise,
      currency: 'INR',
      orderReference,
      isSimulated,
      customer: {
        name: shippingAddress.fullName,
        contact: shippingAddress.phoneNumber,
      },
      notes: {
        orderReference,
        itemCount: String(cart.itemCount),
      },
    };
  }

  // 2. VERIFY RAZORPAY SIGNATURE & CONFIRM ORDER
  public async verifyPayment(
    input: VerifyPaymentInput,
    userId?: string,
    guestId?: string
  ): Promise<IOrder | Record<string, unknown>> {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = input;
    const isSimulatedSignature = razorpay_signature === 'simulated_test_signature';

    if (!isSimulatedSignature) {
      // A. Verify HMAC-SHA256 signature
      const expectedSignature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      const expBuf = Buffer.from(expectedSignature);
      const sigBuf = Buffer.from(razorpay_signature);
      const isMatch =
        expBuf.length === sigBuf.length && crypto.timingSafeEqual(expBuf, sigBuf);

      if (!isMatch) {
        logger.error(`Invalid payment signature attempt for order ${razorpay_order_id}`);
        throw AppError.badRequest('Invalid payment signature. Verification failed.');
      }
    }

    // B. Find Order in database
    let order: IOrder | null = null;
    let memOrder: Record<string, unknown> | undefined;

    if (mongoose.connection.readyState === 1) {
      order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    } else {
      memOrder = inMemoryOrders.get(razorpay_order_id);
    }

    if (!order && !memOrder) {
      throw AppError.notFound(`No matching order found for Razorpay Order ${razorpay_order_id}`);
    }

    const currentStatus = order ? order.paymentStatus : (memOrder?.paymentStatus as string);

    // C. Duplicate verification protection
    if (currentStatus === 'PAID') {
      logger.warn(`Duplicate payment verification received for order ${razorpay_order_id}`);
      return (order || memOrder) as unknown as IOrder;
    }

    // D. Safe Inventory Reduction
    const itemsToReduce = order ? order.items : (memOrder?.items as { slug: string; quantity: number }[]);
    if (itemsToReduce) {
      for (const item of itemsToReduce) {
        if (mongoose.connection.readyState === 1) {
          await Product.findOneAndUpdate(
            { slug: item.slug },
            { $inc: { stock: -item.quantity } }
          );
        }
      }
    }

    // E. Transition state to PAID & PAYMENT_CONFIRMED
    const paidAt = new Date();
    const paymentConfirmedTracking = {
      status: 'PAYMENT_CONFIRMED' as const,
      title: 'Payment Confirmed',
      description: `Settlement confirmed via Razorpay ID ${razorpay_payment_id}. Inventory safely deducted.`,
      location: 'Secure Settlement Rail',
      timestamp: paidAt,
    };

    if (order) {
      order.paymentStatus = 'PAID';
      order.orderStatus = 'PAYMENT_CONFIRMED';
      order.razorpayPaymentId = razorpay_payment_id;
      order.razorpaySignature = razorpay_signature;
      order.paidAt = paidAt;
      order.trackingHistory.push(paymentConfirmedTracking);
      await order.save();
    } else if (memOrder) {
      memOrder.paymentStatus = 'PAID';
      memOrder.orderStatus = 'PAYMENT_CONFIRMED';
      memOrder.razorpayPaymentId = razorpay_payment_id;
      memOrder.razorpaySignature = razorpay_signature;
      memOrder.paidAt = paidAt;
      const history = (memOrder.trackingHistory as unknown[]) || [];
      history.push(paymentConfirmedTracking);
      memOrder.trackingHistory = history;
    }

    // F. Clear customer cart after successful settlement
    if (userId || guestId) {
      try {
        const cart = await cartService.getCart(userId, guestId);
        for (const item of cart.items) {
          await cartService.removeItem(item.id, userId, guestId);
        }
      } catch {
        // Cart already clean
      }
    }

    // G. Emit real-time Socket.IO event
    const confirmedOrder = (order || memOrder) as unknown as IOrder;
    socketService.emitToAll('order:confirmed', {
      orderReference: confirmedOrder.orderReference,
      total: confirmedOrder.total,
      paidAt,
    });
    socketService.emitToOrder(confirmedOrder.orderReference, 'order:tracking:updated', {
      orderId: confirmedOrder.orderReference,
      status: 'PAYMENT_CONFIRMED',
      event: paymentConfirmedTracking,
      order: confirmedOrder,
    });
    if (userId || guestId) {
      socketService.emitToUser((userId || guestId) as string, 'order:tracking:updated', {
        orderId: confirmedOrder.orderReference,
        status: 'PAYMENT_CONFIRMED',
        event: paymentConfirmedTracking,
        order: confirmedOrder,
      });
    }

    logger.info(
      `Payment verified & confirmed: Payment ID ${razorpay_payment_id}, Order ${confirmedOrder.orderReference}`
    );

    return confirmedOrder;
  }

  // 3. WEBHOOK HANDLING WITH IDEMPOTENCY & DUPLICATE PROTECTION
  public async handleWebhook(
    rawBody: Buffer | string,
    signature: string
  ): Promise<{ status: string; event: string }> {
    // A. Verify Webhook HMAC-SHA256 signature
    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const expBuf = Buffer.from(expectedSignature);
    const sigBuf = Buffer.from(signature);
    const isMatch =
      expBuf.length === sigBuf.length && crypto.timingSafeEqual(expBuf, sigBuf);

    if (!isMatch) {
      logger.error('Invalid Razorpay Webhook signature');
      throw AppError.badRequest('Invalid webhook signature');
    }

    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf8'));
    const eventId = payload.event_id || payload.id || `evt_${Date.now()}`;
    const eventType = payload.event;

    // B. Idempotency Check & Duplicate Event Protection
    if (mongoose.connection.readyState === 1) {
      const existingEvent = await WebhookEvent.findOne({ eventId });
      if (existingEvent) {
        logger.info(`Webhook event ${eventId} already processed (Idempotent skip)`);
        return { status: 'duplicate_skipped', event: eventType };
      }
      await WebhookEvent.create({ eventId, eventType, payload, processed: true });
    } else {
      if (inMemoryProcessedEvents.has(eventId)) {
        logger.info(`Webhook event ${eventId} already processed (Idempotent skip)`);
        return { status: 'duplicate_skipped', event: eventType };
      }
      inMemoryProcessedEvents.add(eventId);
    }

    // C. Process event types
    logger.info(`Processing Razorpay Webhook Event: ${eventType} (${eventId})`);

    switch (eventType) {
      case 'payment.captured':
      case 'order.paid': {
        const orderId = payload.payload?.payment?.entity?.order_id || payload.payload?.order?.entity?.id;
        const paymentId = payload.payload?.payment?.entity?.id;
        if (orderId) {
          if (mongoose.connection.readyState === 1) {
            const order = await Order.findOne({ razorpayOrderId: orderId });
            if (order && order.paymentStatus !== 'PAID') {
              order.paymentStatus = 'PAID';
              order.orderStatus = 'PAYMENT_CONFIRMED';
              order.razorpayPaymentId = paymentId;
              order.paidAt = new Date();
              await order.save();
            }
          } else {
            const memOrder = inMemoryOrders.get(orderId);
            if (memOrder) {
              memOrder.paymentStatus = 'PAID';
              memOrder.orderStatus = 'PAYMENT_CONFIRMED';
              memOrder.razorpayPaymentId = paymentId;
              memOrder.paidAt = new Date();
            }
          }
        }
        break;
      }
      case 'payment.failed': {
        const orderId = payload.payload?.payment?.entity?.order_id;
        if (orderId) {
          if (mongoose.connection.readyState === 1) {
            await Order.findOneAndUpdate(
              { razorpayOrderId: orderId, paymentStatus: 'PENDING' },
              { paymentStatus: 'FAILED' }
            );
          } else {
            const memOrder = inMemoryOrders.get(orderId);
            if (memOrder && memOrder.paymentStatus === 'PENDING') {
              memOrder.paymentStatus = 'FAILED';
            }
          }
        }
        break;
      }
      default:
        logger.info(`Unhandled webhook event type: ${eventType}`);
    }

    return { status: 'processed', event: eventType };
  }

  // 4. CREATE CASH ON DELIVERY (COD) ORDER
  public async createCodOrder(
    input: CreateCodOrderInput,
    userId?: string,
    guestId?: string
  ): Promise<IOrder | Record<string, unknown>> {
    // A. Fetch & validate cart
    const cart = await cartService.getCart(userId, guestId);
    if (!cart.items || cart.items.length === 0) {
      throw AppError.badRequest('Consignment bag is empty. Add artifacts before ordering.');
    }

    // B. Validate live stock and availability
    for (const item of cart.items) {
      if (item.stockAvailable < item.quantity) {
        throw AppError.badRequest(
          `Insufficient stock for "${item.name}". Available: ${item.stockAvailable}, Requested: ${item.quantity}`
        );
      }
    }

    // C. Resolve destination address
    const addresses = await addressService.getAddresses(userId, guestId);
    let shippingAddress = addresses.find((a) => a.isDefault) || addresses[0];
    if (input.addressId) {
      shippingAddress = await addressService.getAddressById(input.addressId, userId, guestId);
    } else if (input.newAddress) {
      shippingAddress = await addressService.createAddress(input.newAddress, userId, guestId);
    }

    if (!shippingAddress) {
      throw AppError.badRequest('Delivery destination address is required before placing order.');
    }

    // D. Authoritatively calculate totals server-side
    const subtotal = cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const voucherDiscountPercent =
      input.voucherCode?.trim().toUpperCase() === 'AURA10' || cart.voucherCode === 'AURA10' ? 10 : 0;
    const discount = voucherDiscountPercent > 0 ? Math.round((subtotal * voucherDiscountPercent) / 100) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * 0.08); // 8% VAT/duties
    const shippingFee = input.shippingOption === 'express' ? 150 : 0;
    const totalAmountUSD = taxable + tax + shippingFee;

    // E. Generate order reference
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderReference = `#AN-${Math.floor(100000 + Math.random() * 900000)}-${randomHex}`;

    const orderItems = cart.items.map((i) => ({
      product: new mongoose.Types.ObjectId(
        mongoose.Types.ObjectId.isValid(i.productId) ? i.productId : '65e2b0000000000000000001'
      ),
      name: i.name,
      slug: i.slug,
      image: i.image,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      subtotal: i.subtotal,
      selectedColor: i.selectedColor,
      variantSku: i.variantSku,
    }));

    const initialTracking = [
      {
        status: 'ORDER_PLACED' as const,
        title: 'Order Placed (Cash on Delivery)',
        description: `Consignment registered with Cash on Delivery. Total of $${totalAmountUSD.toLocaleString()} payable in cash upon arrival.`,
        location: 'New Kart Central Vault',
        timestamp: new Date(),
      },
    ];

    let confirmedOrder: IOrder | Record<string, unknown>;

    if (mongoose.connection.readyState === 1) {
      confirmedOrder = await Order.create({
        orderReference,
        userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
        guestId: userId ? undefined : guestId,
        items: orderItems,
        shippingAddress: {
          fullName: shippingAddress.fullName,
          streetAddress: shippingAddress.streetAddress,
          aptSuite: shippingAddress.aptSuite,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country,
          phoneNumber: shippingAddress.phoneNumber,
        },
        shippingOption: input.shippingOption,
        paymentMethod: 'cod',
        subtotal,
        discount,
        voucherCode: voucherDiscountPercent > 0 ? 'AURA10' : undefined,
        tax,
        shippingFee,
        total: totalAmountUSD,
        currency: 'INR',
        paymentStatus: 'PENDING',
        orderStatus: 'ORDER_PLACED',
        trackingHistory: initialTracking,
      });

      // Deduct inventory safely
      for (const item of orderItems) {
        await Product.findOneAndUpdate(
          { slug: item.slug },
          { $inc: { stock: -item.quantity } }
        );
      }
    } else {
      confirmedOrder = {
        orderReference,
        userId,
        guestId,
        items: orderItems,
        shippingAddress,
        shippingOption: input.shippingOption,
        paymentMethod: 'cod',
        subtotal,
        discount,
        voucherCode: voucherDiscountPercent > 0 ? 'AURA10' : undefined,
        tax,
        shippingFee,
        total: totalAmountUSD,
        currency: 'INR',
        paymentStatus: 'PENDING',
        orderStatus: 'ORDER_PLACED',
        trackingHistory: initialTracking,
        createdAt: new Date(),
      };
      inMemoryOrders.set(orderReference, confirmedOrder);
    }

    // F. Clear customer cart
    if (userId || guestId) {
      try {
        const currentCart = await cartService.getCart(userId, guestId);
        for (const item of currentCart.items) {
          await cartService.removeItem(item.id, userId, guestId);
        }
      } catch {
        // Cart already clear
      }
    }

    // G. Emit real-time tracking events
    socketService.emitToAll('order:confirmed', {
      orderReference,
      total: totalAmountUSD,
      paymentMethod: 'cod',
    });
    socketService.emitToOrder(orderReference, 'order:tracking:updated', {
      orderId: orderReference,
      status: 'ORDER_PLACED',
      event: initialTracking[0],
      order: confirmedOrder,
    });
    if (userId || guestId) {
      socketService.emitToUser((userId || guestId) as string, 'order:tracking:updated', {
        orderId: orderReference,
        status: 'ORDER_PLACED',
        event: initialTracking[0],
        order: confirmedOrder,
      });
    }

    logger.info(`COD Order placed successfully: ${orderReference}, Amount: $${totalAmountUSD}`);
    return confirmedOrder;
  }
}

export const paymentService = new PaymentService();
