import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('Authentication & Phone OTP Lifecycle', () => {
  const testPhone = '+919876543210';

  beforeEach(() => {
    // Reset test users if needed
  });

  describe('Phone OTP Generation (POST /api/v1/auth/otp/send)', () => {
    it('should generate an OTP for a valid phone number', async () => {
      const res = await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ phone: testPhone, purpose: 'REGISTRATION' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('expiresInSeconds');
      expect(res.body.data).toHaveProperty('devCode');
      expect(res.body.data.devCode).toHaveLength(6);
    });

    it('should reject invalid phone format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ phone: '123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('OTP Verification & Session (POST /api/v1/auth/otp/verify)', () => {
    it('should verify correct OTP and create patron session with JWT', async () => {
      // 1. Send OTP
      const sendRes = await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ phone: testPhone });

      const otp = sendRes.body.data.devCode;
      expect(otp).toBeDefined();

      // 2. Verify OTP
      const verifyRes = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({ phone: testPhone, code: otp, name: 'Countess Alexandra' });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.success).toBe(true);
      expect(verifyRes.body.data).toHaveProperty('token');
      expect(verifyRes.body.data.user.role).toBe('CUSTOMER');

      // 3. Test protected route with issued token
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${verifyRes.body.data.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.email).toContain('phone_');
    });

    it('should reject invalid verification code', async () => {
      await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ phone: testPhone });

      const res = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({ phone: testPhone, code: '000000' });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid verification code');
    });

    it('should reject single-use replay of already used OTP', async () => {
      const sendRes = await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ phone: '+919999888877' });

      const otp = sendRes.body.data.devCode;

      // First verification succeeds
      const firstRes = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({ phone: '+919999888877', code: otp });
      expect(firstRes.status).toBe(200);

      // Replay attempt fails immediately
      const replayRes = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({ phone: '+919999888877', code: otp });
      expect(replayRes.status).toBe(400);
    });
  });

  describe('Session Termination (POST /api/v1/auth/logout)', () => {
    it('should allow patron to cleanly terminate session', async () => {
      const res = await request(app).post('/api/v1/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.data.loggedOut).toBe(true);
    });
  });
});
