import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('API v1 Health Endpoint', () => {
  const app = createApp();

  it('GET /api/v1/health should return 200 with valid health envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('statusCode', 200);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('status');
    expect(res.body.data).toHaveProperty('uptime');
    expect(res.body.data).toHaveProperty('service', 'nova-ecommerce-api');
    expect(res.body.data).toHaveProperty('database');
  });

  it('GET /api/v1/health?detailed=true should pass schema validation', async () => {
    const res = await request(app).get('/api/v1/health?detailed=true');
    expect(res.status).toBe(200);
  });

  it('GET /unknown-route should return 404 with standardized error response', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('message');
  });
});
