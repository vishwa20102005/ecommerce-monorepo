import { z } from 'zod';
import { addressSchema } from './address.validator.js';

export const createPaymentOrderSchema = z.object({
  addressId: z.string().optional(),
  newAddress: addressSchema.optional(),
  shippingOption: z.enum(['standard', 'express']).default('standard'),
  voucherCode: z.string().trim().optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_payment_id: z.string().min(1, 'razorpay_payment_id is required'),
  razorpay_order_id: z.string().min(1, 'razorpay_order_id is required'),
  razorpay_signature: z.string().min(1, 'razorpay_signature is required'),
});

export const createCodOrderSchema = z.object({
  addressId: z.string().optional(),
  newAddress: addressSchema.optional(),
  shippingOption: z.enum(['standard', 'express']).default('standard'),
  voucherCode: z.string().trim().optional(),
});

export type CreatePaymentOrderInput = z.infer<typeof createPaymentOrderSchema>;
export type CreateCodOrderInput = z.infer<typeof createCodOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
