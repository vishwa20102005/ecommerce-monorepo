import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Product Catalog Endpoints', () => {
  const app = createApp();

  describe('GET /api/v1/categories', () => {
    it('should return a list of categories with subcategories', async () => {
      const res = await request(app).get('/api/v1/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(5);

      const firstCat = res.body.data[0];
      expect(firstCat).toHaveProperty('name');
      expect(firstCat).toHaveProperty('slug');
      expect(firstCat).toHaveProperty('image');
      expect(firstCat).toHaveProperty('subcategories');
    });
  });

  describe('GET /api/v1/products', () => {
    it('should return paginated products with metadata', async () => {
      const res = await request(app).get('/api/v1/products?page=1&limit=10');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(10);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(10);
      expect(res.body.meta.totalProducts).toBeGreaterThanOrEqual(50);
      expect(res.body.meta.totalPages).toBeGreaterThanOrEqual(5);
    });

    it('should filter products by category', async () => {
      const res = await request(app).get(
        '/api/v1/products?category=cybernetic-wearables'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach((p: { categorySlug: string }) => {
        expect(p.categorySlug).toBe('cybernetic-wearables');
      });
    });

    it('should filter products by price range', async () => {
      const res = await request(app).get(
        '/api/v1/products?minPrice=500&maxPrice=1000'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach((p: { price: number }) => {
        expect(p.price).toBeGreaterThanOrEqual(500);
        expect(p.price).toBeLessThanOrEqual(1000);
      });
    });

    it('should search products by text query across name or brand', async () => {
      const res = await request(app).get('/api/v1/products?search=Titanium');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('should sort products by price ascending', async () => {
      const res = await request(app).get('/api/v1/products?sortBy=price-asc&limit=5');

      expect(res.status).toBe(200);
      const prices = res.body.data.map((p: { price: number }) => p.price);
      for (let i = 0; i < prices.length - 1; i++) {
        expect(prices[i]).toBeLessThanOrEqual(prices[i + 1]);
      }
    });

    it('should sort products by price descending', async () => {
      const res = await request(app).get('/api/v1/products?sortBy=price-desc&limit=5');

      expect(res.status).toBe(200);
      const prices = res.body.data.map((p: { price: number }) => p.price);
      for (let i = 0; i < prices.length - 1; i++) {
        expect(prices[i]).toBeGreaterThanOrEqual(prices[i + 1]);
      }
    });
  });

  describe('GET /api/v1/products/:id', () => {
    it('should return product details and related products by slug', async () => {
      const res = await request(app).get('/api/v1/products/aether-chrono-apex');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.product).toBeDefined();
      expect(res.body.data.product.name).toBe('Aether Chrono Apex');
      expect(res.body.data.product.specifications).toBeDefined();
      expect(Array.isArray(res.body.data.relatedProducts)).toBe(true);
    });

    it('should handle product lookup gracefully', async () => {
      const res = await request(app).get('/api/v1/products/aether-chrono-apex');
      expect(res.status).toBe(200);
    });
  });
});
