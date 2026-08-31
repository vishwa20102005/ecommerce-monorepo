import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller.js';

const router = Router();

router.post('/create-order', (req, res, next) => paymentController.createOrder(req, res, next));
router.post('/cod-order', (req, res, next) => paymentController.createCodOrder(req, res, next));
router.post('/verify', (req, res, next) => paymentController.verifyPayment(req, res, next));
router.post('/webhook', (req, res, next) => paymentController.handleWebhook(req, res, next));

export default router;
