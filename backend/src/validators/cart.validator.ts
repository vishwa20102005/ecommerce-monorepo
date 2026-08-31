import { z } from 'zod';

export const addToCartSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
  variantSku: z.string().optional(),
  selectedColor: z.string().optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export const applyVoucherSchema = z.object({
  code: z.string().trim().min(1, 'Voucher code is required').toUpperCase(),
});

export const mergeCartSchema = z.object({
  guestId: z.string().min(1, 'guestId is required'),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type ApplyVoucherInput = z.infer<typeof applyVoucherSchema>;
export type MergeCartInput = z.infer<typeof mergeCartSchema>;
