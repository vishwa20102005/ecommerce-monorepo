import { z } from 'zod';

export const orderStatusEnum = z.enum([
  'ORDER_PLACED',
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
]);

export const updateOrderStatusSchema = z.object({
  status: orderStatusEnum,
  title: z.string().optional(),
  description: z.string().optional(),
  location: z.string().optional(),
  isSimulated: z.boolean().optional().default(false),
});

export const orderQuerySchema = z.object({
  status: orderStatusEnum.optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(10),
});

export type OrderStatusType = z.infer<typeof orderStatusEnum>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type OrderQueryInput = z.infer<typeof orderQuerySchema>;
