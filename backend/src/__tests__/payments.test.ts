import { describe, it, expect } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { createApp } from '../app.js';
import { env } from '../config/env.config.js';

describe('Razorpay Payment Gateway Endpoints', () => {
  const app = createApp();
  const guestHeader = { 'x-guest-id': 'guest-payment-test-session' };
  let razorpayOrderId: string;
  let razorpayPaymentId: string;
  let validSignature: string;

  describe('Order Creation (POST /api/v1/payments/create-order)', () => {
    it('should reject order creation when cart is empty', async () => {
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set({ 'x-guest-id': 'empty-cart-guest' })
        .send({
          shippingOption: 'standard',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/consignment bag is empty/i);
    });

    it('should create a Razorpay order with server-computed totals and live stock validation', async () => {
      // 1. Add item to cart
      await request(app)
        .post('/api/v1/cart/items')
        .set(guestHeader)
        .send({
          productId: 'aether-chrono-apex',
          quantity: 1,
          selectedColor: 'Obsidian Black',
        });

      // 2. Add an address
      const addrRes = await request(app)
        .post('/api/v1/addresses')
        .set(guestHeader)
        .send({
          fullName: 'Julian Kensington',
          streetAddress: '740 Park Ave',
          city: 'New York',
          state: 'NY',
          postalCode: '10021',
          country: 'United States',
          isDefault: true,
        });

      const addressId = addrRes.body.data.id || addrRes.body.data._id;

      // 3. Create payment order
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set(guestHeader)
        .send({
          addressId,
          shippingOption: 'standard',
          voucherCode: 'AURA10',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderId');
      expect(res.body.data).toHaveProperty('amount');
      expect(res.body.data).toHaveProperty('currency', 'INR');
      expect(res.body.data).toHaveProperty('orderReference');
      expect(res.body.data.amount).toBeGreaterThan(0);

      razorpayOrderId = res.body.data.orderId;
      razorpayPaymentId = `pay_${crypto.randomBytes(8).toString('hex')}`;

      // Compute valid HMAC-SHA256 signature
      validSignature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');
    });
  });

  describe('Signature Verification (POST /api/v1/payments/verify)', () => {
    it('should reject payment verification when signature is invalid or tampered', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set(guestHeader)
        .send({
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: 'invalid_tampered_signature_12345',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/invalid payment signature/i);
    });

    it('should verify payment successfully with valid HMAC-SHA256 signature and mark order PAID', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set(guestHeader)
        .send({
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: validSignature,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.paymentStatus).toBe('PAID');
      expect(res.body.data.orderStatus).toBe('PAYMENT_CONFIRMED');
    });

    it('should handle duplicate payment verification idempotently', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set(guestHeader)
        .send({
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: validSignature,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.paymentStatus).toBe('PAID');
    });
  });

  describe('Webhook Processing (POST /api/v1/payments/webhook)', () => {
    it('should reject webhook requests with missing or invalid signature', async () => {
      const payload = { event: 'payment.captured', id: 'evt_test_1' };
      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set({ 'x-razorpay-signature': 'bad_sig' })
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).not.toBe('ok');
    });

    it('should process valid webhook event with HMAC-SHA256 signature', async () => {
      const eventId = `evt_${Date.now()}`;
      const payload = {
        id: eventId,
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_webhook_test_1',
              order_id: razorpayOrderId,
              status: 'captured',
            },
          },
        },
      };

      const payloadString = JSON.stringify(payload);
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(payloadString)
        .digest('hex');

      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set({
          'Content-Type': 'application/json',
          'x-razorpay-signature': signature,
        })
        .send(payload);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('processed');
    });

    it('should protect against duplicate webhook events (idempotency)', async () => {
      const eventId = `evt_duplicate_idempotent_check`;
      const payload = {
        id: eventId,
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_duplicate_1',
              order_id: razorpayOrderId,
              status: 'captured',
            },
          },
        },
      };

      const payloadString = JSON.stringify(payload);
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(payloadString)
        .digest('hex');

      // First delivery
      const res1 = await request(app)
        .post('/api/v1/payments/webhook')
        .set({
          'Content-Type': 'application/json',
          'x-razorpay-signature': signature,
        })
        .send(payload);

      expect(res1.status).toBe(200);
      expect(res1.body.status).toBe('processed');

      // Second delivery (duplicate)
      const res2 = await request(app)
        .post('/api/v1/payments/webhook')
        .set({
          'Content-Type': 'application/json',
          'x-razorpay-signature': signature,
        })
        .send(payload);

      expect(res2.status).toBe(200);
      expect(res2.body.status).toBe('duplicate_skipped');
    });
  });

  describe('Cash On Delivery (POST /api/v1/payments/cod-order)', () => {
    it('should place a Cash On Delivery order and return confirmed order with PENDING paymentStatus', async () => {
      const codGuest = { 'x-guest-id': 'guest-cod-test-session' };

      // 1. Add item to cart
      await request(app)
        .post('/api/v1/cart/items')
        .set(codGuest)
        .send({
          productId: 'aether-chrono-apex',
          quantity: 1,
          selectedColor: 'Obsidian Black',
        });

      // 2. Add an address
      const addrRes = await request(app)
        .post('/api/v1/addresses')
        .set(codGuest)
        .send({
          fullName: 'Alistair Vance',
          streetAddress: '10 Downing St',
          city: 'London',
          state: 'Greater London',
          postalCode: 'SW1A 2AA',
          country: 'United Kingdom',
          isDefault: true,
        });

      const addressId = addrRes.body.data.id || addrRes.body.data._id;

      // 3. Place COD order
      const res = await request(app)
        .post('/api/v1/payments/cod-order')
        .set(codGuest)
        .send({
          addressId,
          shippingOption: 'standard',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderReference');
      expect(res.body.data.paymentMethod).toBe('cod');
      expect(res.body.data.paymentStatus).toBe('PENDING');
      expect(res.body.data.orderStatus).toBe('ORDER_PLACED');
      expect(res.body.data.total).toBeGreaterThan(0);
    });
  });
});
