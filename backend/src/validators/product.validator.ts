import { z } from 'zod';

export const productQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  minPrice: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
      message: 'minPrice must be a non-negative number',
    }),
  maxPrice: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
      message: 'maxPrice must be a non-negative number',
    }),
  rating: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .refine((val) => val === undefined || (!isNaN(val) && val >= 0 && val <= 5), {
      message: 'rating must be between 0 and 5',
    }),
  inStock: z
    .string()
    .optional()
    .transform((val) => (val === 'true' || val === '1' ? true : val === 'false' || val === '0' ? false : undefined)),
  featured: z
    .string()
    .optional()
    .transform((val) => (val === 'true' || val === '1' ? true : undefined)),
  trending: z
    .string()
    .optional()
    .transform((val) => (val === 'true' || val === '1' ? true : undefined)),
  flashDeal: z
    .string()
    .optional()
    .transform((val) => (val === 'true' || val === '1' ? true : undefined)),
  sortBy: z
    .enum(['price-asc', 'price-desc', 'rating', 'newest', 'popularity', 'featured'])
    .optional()
    .default('featured'),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .refine((val) => val > 0, { message: 'page must be greater than 0' })
    .default('1'),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 12))
    .refine((val) => val > 0 && val <= 100, { message: 'limit must be between 1 and 100' })
    .default('12'),
});

export type ProductQueryParams = z.infer<typeof productQuerySchema>;
