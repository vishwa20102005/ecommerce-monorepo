import { z } from 'zod';

export const healthCheckQuerySchema = z.object({
  detailed: z
    .string()
    .optional()
    .transform((val) => val === 'true'),
});

export type HealthCheckQuery = z.infer<typeof healthCheckQuerySchema>;
