import { z } from 'zod';
import { addressSchema } from './address.validator.js';

export const checkoutValidationSchema = z.object({
  shippingOption: z.enum(['standard', 'express']).default('standard'),
  voucherCode: z.string().trim().optional(),
});

export const checkoutPrepareSchema = z.object({
  addressId: z.string().optional(),
  newAddress: addressSchema.optional(),
  shippingOption: z.enum(['standard', 'express']).default('standard'),
  paymentMethod: z.enum(['card', 'cod', 'wire', 'crypto']).default('card'),
  voucherCode: z.string().trim().optional(),
});

export type CheckoutValidationInput = z.infer<typeof checkoutValidationSchema>;
export type CheckoutPrepareInput = z.infer<typeof checkoutPrepareSchema>;
