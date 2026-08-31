import { Router } from 'express';
import { checkoutController } from '../controllers/checkout.controller.js';

const router = Router();

router.post('/validate', (req, res, next) => checkoutController.validateCheckout(req, res, next));
router.post('/prepare', (req, res, next) => checkoutController.prepareCheckout(req, res, next));

export default router;
