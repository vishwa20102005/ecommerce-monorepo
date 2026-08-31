import { Router } from 'express';
import { HealthController } from '../controllers/health.controller.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { healthCheckQuerySchema } from '../validators/health.validator.js';

const router = Router();

router.get(
  '/',
  validateRequest({ query: healthCheckQuerySchema }),
  HealthController.checkHealth
);

export default router;
