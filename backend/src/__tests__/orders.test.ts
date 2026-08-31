import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Order Management & Real-Time Tracking Endpoints', () => {
  const app = createApp();
  const guestHeader = { 'x-guest-id': 'guest-order-test-session' };
  let testOrderReference: string;

  describe('Order Creation & History Initialization', () => {
    it('should create an order with initial ORDER_PLACED tracking milestone', async () => {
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
          fullName: 'Duchess Eleanor Vance',
          streetAddress: '15 Kensington Palace Gardens',
          city: 'London',
          state: 'Greater London',
          postalCode: 'W8 4QG',
          country: 'United Kingdom',
          isDefault: true,
        });

      const addressId = addrRes.body.data.id || addrRes.body.data._id;

      // 3. Create payment order
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set(guestHeader)
        .send({
          addressId,
          shippingOption: 'express',
          voucherCode: 'AURA10',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderReference');

      testOrderReference = res.body.data.orderReference;
    });

    it('should retrieve customer order list via GET /api/v1/orders', async () => {
      const res = await request(app)
        .get('/api/v1/orders')
        .set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);

      const matching = res.body.data.find(
        (o: { orderReference: string }) => o.orderReference === testOrderReference
      );
      expect(matching).toBeDefined();
    });

    it('should retrieve order details with tracking history via GET /api/v1/orders/:id', async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${encodeURIComponent(testOrderReference)}`)
        .set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.orderReference).toBe(testOrderReference);
      expect(res.body.data.orderStatus).toBe('ORDER_PLACED');
      expect(Array.isArray(res.body.data.trackingHistory)).toBe(true);
      expect(res.body.data.trackingHistory.length).toBeGreaterThan(0);
      expect(res.body.data.trackingHistory[0].status).toBe('ORDER_PLACED');
    });
  });

  describe('Order Status Updates & Live Milestones', () => {
    it('should update status to PROCESSING with custom location and details', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/${encodeURIComponent(testOrderReference)}/status`)
        .send({
          status: 'PROCESSING',
          title: 'Precision Archival Inspection',
          description: 'Chronograph optical telemetry inspection completed in cleanroom.',
          location: 'Geneva Atelier Cleanroom, Switzerland',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.orderStatus).toBe('PROCESSING');

      const history = res.body.data.trackingHistory;
      expect(history.length).toBe(2);
      expect(history[1].status).toBe('PROCESSING');
      expect(history[1].title).toBe('Precision Archival Inspection');
      expect(history[1].location).toBe('Geneva Atelier Cleanroom, Switzerland');
    });

    it('should advance order smoothly using simulation step endpoint', async () => {
      // PROCESSING -> PACKED
      const res1 = await request(app)
        .post(`/api/v1/orders/${encodeURIComponent(testOrderReference)}/simulate-step`);

      expect(res1.status).toBe(200);
      expect(res1.body.success).toBe(true);
      expect(res1.body.data.orderStatus).toBe('PACKED');

      // PACKED -> SHIPPED
      const res2 = await request(app)
        .post(`/api/v1/orders/${encodeURIComponent(testOrderReference)}/simulate-step`);

      expect(res2.status).toBe(200);
      expect(res2.body.data.orderStatus).toBe('SHIPPED');
    });

    it('should return 404 when querying an invalid order ID or reference', async () => {
      const res = await request(app)
        .get('/api/v1/orders/NONEXISTENT_ORDER_999999');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
