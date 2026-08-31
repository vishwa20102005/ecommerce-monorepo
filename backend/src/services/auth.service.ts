import crypto from 'crypto';
import mongoose from 'mongoose';
import { User, IUser, UserRole } from '../models/index.js';
import { env } from '../config/env.config.js';
import { AppError } from '../utils/appError.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
  exp: number;
}

export interface AuthResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    status: string;
    createdAt?: Date;
  };
  token: string;
}

// In-Memory store for offline/test mode
export const inMemoryUsers = new Map<string, Record<string, unknown>>();

export class AuthService {
  constructor() {
    this.seedDefaultAccounts();
  }

  private hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const [salt, hash] = storedHash.split(':');
    if (!salt || !hash) return false;
    const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === verifyHash;
  }

  public generateToken(payload: Omit<AuthPayload, 'exp'>, expiresInHours = 24): string {
    const exp = Math.floor(Date.now() / 1000) + expiresInHours * 3600;
    const fullPayload: AuthPayload = { ...payload, exp };

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
    const signature = crypto
      .createHmac('sha256', env.JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    return `${header}.${body}.${signature}`;
  }

  public verifyToken(token: string): AuthPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [header, body, signature] = parts;

      const expectedSignature = crypto
        .createHmac('sha256', env.JWT_SECRET)
        .update(`${header}.${body}`)
        .digest('base64url');

      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expectedSignature);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }

      const payload: AuthPayload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
      if (payload.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }

      return payload;
    } catch {
      return null;
    }
  }

  public async seedDefaultAccounts(): Promise<void> {
    const defaultAccounts = [
      {
        id: 'admin_seed_master',
        name: 'AURA NOIR Concierge Executive',
        email: 'admin@auranoir.luxury',
        password: 'AuraAdmin#2026',
        role: 'ADMIN' as UserRole,
      },
      {
        id: 'patron_seed_sterling',
        name: 'Lord Julian Sterling',
        email: 'patron@auranoir.luxury',
        password: 'PatronPass#2026',
        role: 'CUSTOMER' as UserRole,
      },
    ];

    for (const acc of defaultAccounts) {
      const passwordHash = this.hashPassword(acc.password);

      // In-Memory Seed
      if (!inMemoryUsers.has(acc.email.toLowerCase())) {
        inMemoryUsers.set(acc.email.toLowerCase(), {
          _id: acc.id,
          id: acc.id,
          name: acc.name,
          email: acc.email.toLowerCase(),
          passwordHash,
          role: acc.role,
          status: 'ACTIVE',
          createdAt: new Date(),
        });
      }

      // MongoDB Seed if connected
      if (mongoose.connection.readyState === 1) {
        try {
          const exists = await User.findOne({ email: acc.email.toLowerCase() });
          if (!exists) {
            await User.create({
              name: acc.name,
              email: acc.email.toLowerCase(),
              passwordHash,
              role: acc.role,
              status: 'ACTIVE',
            });
          }
        } catch {
          // Ignore connection ready fluctuations
        }
      }
    }
  }

  public async login(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();

    // 1. Mongoose Database
    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || !this.verifyPassword(password, user.passwordHash)) {
        throw AppError.unauthorized('Invalid luxury patron credentials.');
      }

      if (user.status === 'SUSPENDED') {
        throw AppError.forbidden('Patron vault access is suspended. Please contact the atelier concierge.');
      }

      const token = this.generateToken({
        userId: user.id || user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
      });

      return {
        user: {
          id: user.id || user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
        },
        token,
      };
    }

    // 2. In-Memory Store Fallback
    const memUser = inMemoryUsers.get(normalizedEmail);
    if (!memUser || !this.verifyPassword(password, String(memUser.passwordHash))) {
      throw AppError.unauthorized('Invalid luxury patron credentials.');
    }

    if (memUser.status === 'SUSPENDED') {
      throw AppError.forbidden('Patron vault access is suspended.');
    }

    const userId = String(memUser.id || memUser._id);
    const token = this.generateToken({
      userId,
      email: String(memUser.email),
      role: memUser.role as UserRole,
      name: String(memUser.name),
    });

    return {
      user: {
        id: userId,
        name: String(memUser.name),
        email: String(memUser.email),
        role: memUser.role as UserRole,
        status: String(memUser.status),
        createdAt: (memUser.createdAt as Date) || new Date(),
      },
      token,
    };
  }

  public async register(
    name: string,
    email: string,
    password: string,
    role: UserRole = 'CUSTOMER'
  ): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = this.hashPassword(password);

    if (mongoose.connection.readyState === 1) {
      const exists = await User.findOne({ email: normalizedEmail });
      if (exists) {
        throw AppError.badRequest('An account with this email address already exists in the vault.');
      }

      const user = await User.create({
        name,
        email: normalizedEmail,
        passwordHash,
        role,
        status: 'ACTIVE',
      });

      const token = this.generateToken({
        userId: user.id || user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
      });

      return {
        user: {
          id: user.id || user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
        },
        token,
      };
    }

    // In-memory fallback
    if (inMemoryUsers.has(normalizedEmail)) {
      throw AppError.badRequest('An account with this email address already exists in the vault.');
    }

    const newId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const memUser = {
      _id: newId,
      id: newId,
      name,
      email: normalizedEmail,
      passwordHash,
      role,
      status: 'ACTIVE',
      createdAt: new Date(),
    };
    inMemoryUsers.set(normalizedEmail, memUser);

    const token = this.generateToken({
      userId: newId,
      email: normalizedEmail,
      role,
      name,
    });

    return {
      user: {
        id: newId,
        name,
        email: normalizedEmail,
        role,
        status: 'ACTIVE',
        createdAt: memUser.createdAt,
      },
      token,
    };
  }

  public async getUserById(userId: string): Promise<IUser | Record<string, unknown> | null> {
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(userId)) {
      return User.findById(userId);
    }

    for (const u of inMemoryUsers.values()) {
      if (u.id === userId || u._id === userId) {
        return u;
      }
    }
    return null;
  }

  // ==========================================
  // OTP AUTHENTICATION (PHONE REGISTRATION & LOGIN)
  // ==========================================
  private otpStore = new Map<string, { code: string; expiresAt: number; purpose: string }>();

  public async sendOtp(
    phone: string,
    purpose: 'REGISTRATION' | 'LOGIN' = 'LOGIN'
  ): Promise<{ message: string; expiresInSeconds: number; devCode?: string }> {
    const cleanPhone = phone.trim().replace(/[^\d+]/g, '');
    if (cleanPhone.length < 10) {
      throw AppError.badRequest('Invalid phone number format. Please provide a valid number.');
    }

    // Cryptographically secure 6-digit OTP
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + env.OTP_EXPIRATION_SECONDS * 1000;

    this.otpStore.set(cleanPhone, { code, expiresAt, purpose });

    // In production, dispatch to SMS provider (Twilio/AWS SNS/Msg91). In dev/test, include devCode
    const isDevOrTest = env.NODE_ENV !== 'production';

    return {
      message: `Verification code sent to ${cleanPhone}. Valid for ${env.OTP_EXPIRATION_SECONDS} seconds.`,
      expiresInSeconds: env.OTP_EXPIRATION_SECONDS,
      ...(isDevOrTest ? { devCode: code } : {}),
    };
  }

  public async verifyOtp(
    phone: string,
    code: string,
    name?: string
  ): Promise<AuthResult> {
    const cleanPhone = phone.trim().replace(/[^\d+]/g, '');
    const record = this.otpStore.get(cleanPhone);

    if (!record) {
      throw AppError.badRequest('No pending OTP request found for this phone number.');
    }

    if (Date.now() > record.expiresAt) {
      this.otpStore.delete(cleanPhone);
      throw AppError.badRequest('Verification code has expired. Please request a new code.');
    }

    if (record.code !== code.trim()) {
      throw AppError.badRequest('Invalid verification code.');
    }

    // Invalidate OTP immediately upon verification (single-use guarantee)
    this.otpStore.delete(cleanPhone);

    const email = `phone_${cleanPhone.replace(/\+/g, '')}@auranoir.luxury`;
    const patronName = name || `Patron ${cleanPhone.slice(-4)}`;

    // 1. Mongoose Database
    if (mongoose.connection.readyState === 1) {
      let user = await User.findOne({ phoneNumber: cleanPhone });
      if (!user) {
        user = await User.create({
          name: patronName,
          email,
          phoneNumber: cleanPhone,
          passwordHash: this.hashPassword(crypto.randomBytes(16).toString('hex')),
          role: 'CUSTOMER',
          status: 'ACTIVE',
        });
      }

      if (user.status === 'SUSPENDED') {
        throw AppError.forbidden('Patron account is suspended.');
      }

      const token = this.generateToken({
        userId: user.id || user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
      });

      return {
        user: {
          id: user.id || user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
        },
        token,
      };
    }

    // 2. In-Memory fallback
    let memUser = Array.from(inMemoryUsers.values()).find((u) => u.phoneNumber === cleanPhone);
    if (!memUser) {
      const newId = `user_phone_${Date.now()}`;
      memUser = {
        _id: newId,
        id: newId,
        name: patronName,
        email,
        phoneNumber: cleanPhone,
        passwordHash: this.hashPassword(crypto.randomBytes(16).toString('hex')),
        role: 'CUSTOMER',
        status: 'ACTIVE',
        createdAt: new Date(),
      };
      inMemoryUsers.set(email, memUser);
    }

    const userId = String(memUser.id || memUser._id);
    const token = this.generateToken({
      userId,
      email: String(memUser.email),
      role: memUser.role as UserRole,
      name: String(memUser.name),
    });

    return {
      user: {
        id: userId,
        name: String(memUser.name),
        email: String(memUser.email),
        role: memUser.role as UserRole,
        status: String(memUser.status),
        createdAt: (memUser.createdAt as Date) || new Date(),
      },
      token,
    };
  }
}

export const authService = new AuthService();
