import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Cart, Wishlist, Address, and Checkout Endpoints', () => {
  const app = createApp();
  const guestHeader = { 'x-guest-id': 'guest-test-session-1' };
  let cartItemId: string;
  let createdAddressId: string;

  describe('Cart Operations & Stock Validation', () => {
    it('GET /api/v1/cart should retrieve empty cart for new guest session', async () => {
      const res = await request(app).get('/api/v1/cart').set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('items');
      expect(res.body.data.itemCount).toBe(0);
      expect(res.body.data.subtotal).toBe(0);
      expect(res.body.data.total).toBe(0);
    });

    it('POST /api/v1/cart/items should add product and calculate subtotal/tax', async () => {
      const res = await request(app)
        .post('/api/v1/cart/items')
        .set(guestHeader)
        .send({
          productId: 'aether-chrono-apex',
          quantity: 1,
          selectedColor: 'Obsidian Black',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBe(1);

      const item = res.body.data.items[0];
      expect(item.name).toBe('Aether Chrono Apex');
      expect(item.quantity).toBe(1);
      expect(item.unitPrice).toBe(1090); // discountPrice for aether-chrono-apex
      expect(res.body.data.subtotal).toBe(1090);
      expect(res.body.data.tax).toBe(Math.round(1090 * 0.08));
      expect(res.body.data.total).toBe(1090 + Math.round(1090 * 0.08));

      cartItemId = item.id;
    });

    it('POST /api/v1/cart/items should reject quantity exceeding stock', async () => {
      const res = await request(app)
        .post('/api/v1/cart/items')
        .set(guestHeader)
        .send({
          productId: 'aether-chrono-apex',
          quantity: 9999,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/insufficient stock/i);
    });

    it('PATCH /api/v1/cart/items/:id should update quantity and recalculate totals', async () => {
      const res = await request(app)
        .patch(`/api/v1/cart/items/${cartItemId}`)
        .set(guestHeader)
        .send({ quantity: 2 });

      expect(res.status).toBe(200);
      expect(res.body.data.items[0].quantity).toBe(2);
      expect(res.body.data.subtotal).toBe(1090 * 2);
    });

    it('POST /api/v1/cart/voucher should apply valid discount code AURA10', async () => {
      const res = await request(app)
        .post('/api/v1/cart/voucher')
        .set(guestHeader)
        .send({ code: 'AURA10' });

      expect(res.status).toBe(200);
      expect(res.body.data.voucherCode).toBe('AURA10');
      expect(res.body.data.voucherDiscountPercent).toBe(10);
      expect(res.body.data.discount).toBe(Math.round((1090 * 2 * 10) / 100));
    });

    it('POST /api/v1/cart/voucher should reject invalid discount codes', async () => {
      const res = await request(app)
        .post('/api/v1/cart/voucher')
        .set(guestHeader)
        .send({ code: 'FAKE_DISCOUNT' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/cart/merge should merge guest cart into user cart', async () => {
      const userHeader = { 'x-user-id': 'user-vip-kensington-1' };
      const res = await request(app)
        .post('/api/v1/cart/merge')
        .set(userHeader)
        .send({ guestId: 'guest-test-session-1' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Wishlist Operations', () => {
    it('POST /api/v1/wishlist should add product to wishlist', async () => {
      const res = await request(app)
        .post('/api/v1/wishlist')
        .set(guestHeader)
        .send({ productId: 'verve-planar-resonance-x9' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
    });

    it('GET /api/v1/wishlist should retrieve saved wishlist products', async () => {
      const res = await request(app).get('/api/v1/wishlist').set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].name).toBe('Verve Planar Resonance X9');
    });

    it('POST /api/v1/wishlist/:productId/move-to-cart should transfer item from wishlist to cart', async () => {
      const res = await request(app)
        .post('/api/v1/wishlist/verve-planar-resonance-x9/move-to-cart')
        .set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.wishlist.length).toBe(0);
      expect(res.body.data.cart).toBeDefined();
    });
  });

  describe('Address Management', () => {
    it('POST /api/v1/addresses should create a delivery address', async () => {
      const res = await request(app)
        .post('/api/v1/addresses')
        .set(guestHeader)
        .send({
          fullName: 'Julian Kensington',
          streetAddress: '740 Park Avenue',
          aptSuite: 'Penthouse B',
          city: 'New York',
          state: 'NY',
          postalCode: '10021',
          country: 'United States',
          isDefault: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.fullName).toBe('Julian Kensington');
      expect(res.body.data.isDefault).toBe(true);

      createdAddressId = res.body.data.id || res.body.data._id;
    });

    it('GET /api/v1/addresses should return list of addresses', async () => {
      const res = await request(app).get('/api/v1/addresses').set(guestHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
    });

    it('PUT /api/v1/addresses/:id should update address fields', async () => {
      const res = await request(app)
        .put(`/api/v1/addresses/${createdAddressId}`)
        .set(guestHeader)
        .send({ aptSuite: 'Penthouse Deluxe' });

      expect(res.status).toBe(200);
      expect(res.body.data.aptSuite).toBe('Penthouse Deluxe');
    });
  });

  describe('Checkout Security & Preparation', () => {
    it('POST /api/v1/checkout/validate should verify stock and return server-computed totals', async () => {
      const res = await request(app)
        .post('/api/v1/checkout/validate')
        .set(guestHeader)
        .send({
          shippingOption: 'express',
          voucherCode: 'AURA10',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.shipping).toBe(150); // Express air charter
      expect(res.body.data.voucherCode).toBe('AURA10');
      expect(res.body.data.total).toBeGreaterThan(0);
    });

    it('POST /api/v1/checkout/prepare should lock order, generate token & reference code', async () => {
      const res = await request(app)
        .post('/api/v1/checkout/prepare')
        .set(guestHeader)
        .send({
          addressId: createdAddressId,
          shippingOption: 'standard',
          paymentMethod: 'card',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('orderReference');
      expect(res.body.data.orderReference).toMatch(/^#AN-\d+-[A-Z0-9]+$/);
      expect(res.body.data).toHaveProperty('preparationToken');
      expect(res.body.data.preparationToken).toMatch(/^prep_/);
      expect(res.body.data.summary.total).toBeGreaterThan(0);
    });
  });
});
