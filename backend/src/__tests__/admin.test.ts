import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Admin Dashboard, RBAC Security & Operations Endpoints', () => {
  const app = createApp();
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    // 1. Admin Login
    const adminLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@auranoir.luxury',
        password: 'AuraAdmin#2026',
      });
    expect(adminLoginRes.status).toBe(200);
    expect(adminLoginRes.body.data.user.role).toBe('ADMIN');
    adminToken = adminLoginRes.body.data.token;

    // 2. Customer Login
    const customerLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'patron@auranoir.luxury',
        password: 'PatronPass#2026',
      });
    expect(customerLoginRes.status).toBe(200);
    expect(customerLoginRes.body.data.user.role).toBe('CUSTOMER');
    customerToken = customerLoginRes.body.data.token;
  });

  describe('RBAC Security & Route Protection', () => {
    it('should reject unauthenticated request with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/admin/stats');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-admin (Customer) token with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should grant access to admin user with valid Bearer token', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalUsers');
      expect(res.body.data).toHaveProperty('totalProducts');
      expect(res.body.data).toHaveProperty('totalOrders');
      expect(res.body.data).toHaveProperty('revenueSummary');
      expect(res.body.data).toHaveProperty('recentOrders');
      expect(res.body.data).toHaveProperty('lowStockProducts');
    });
  });

  describe('Product Management (Admin CRUD & Stock)', () => {
    const testSlug = 'solaris-tourbillon-prototype';

    it('should allow admin to create a new luxury product', async () => {
      const res = await request(app)
        .post('/api/v1/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Solaris Tourbillon Prototype',
          slug: testSlug,
          description: 'A revolutionary celestial tourbillon with meteorite dial.',
          brand: 'AURA NOIR',
          category: 'chronographs',
          price: 85000,
          stock: 3, // intentionally low stock for testing alerts
          images: [
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80',
          ],
          specifications: {
            Caliber: 'Celestial-901',
            Case: 'Forged Carbon',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slug).toBe(testSlug);
    });

    it('should reflect the low-stock product in admin dashboard stats', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const lowStock = res.body.data.lowStockProducts;
      expect(Array.isArray(lowStock)).toBe(true);
      const found = lowStock.find((p: { slug: string }) => p.slug === testSlug);
      expect(found).toBeDefined();
      expect(found.stock).toBe(3);
    });

    it('should update stock for the product', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/products/${testSlug}/stock`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stock: 12 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.stock).toBe(12);
    });

    it('should edit product details', async () => {
      const res = await request(app)
        .put(`/api/v1/admin/products/${testSlug}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 92000 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.price).toBe(92000);
    });

    it('should delete product from catalog', async () => {
      const res = await request(app)
        .delete(`/api/v1/admin/products/${testSlug}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Order Management & Status Mutation', () => {
    it('should list all orders across patrons', async () => {
      const res = await request(app)
        .get('/api/v1/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('Customer Directory & Status Management', () => {
    it('should list customers and permit status toggle', async () => {
      const res = await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);

      if (res.body.data.length > 0) {
        const customer = res.body.data[0];
        const customerId = customer.id || customer._id;

        const updateRes = await request(app)
          .patch(`/api/v1/admin/users/${customerId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status: 'ACTIVE' });

        expect(updateRes.status).toBe(200);
        expect(updateRes.body.success).toBe(true);
      }
    });
  });

  describe('Audit Logging Verification', () => {
    it('should record administrative operations in immutable audit ledger', async () => {
      const res = await request(app)
        .get('/api/v1/admin/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);

      const actions = res.body.data.map((l: { action: string }) => l.action);
      expect(actions).toContain('PRODUCT_CREATE');
      expect(actions).toContain('STOCK_UPDATE');
    });
  });
});
