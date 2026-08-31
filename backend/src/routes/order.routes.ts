import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';

const router = Router();

// Customer order routes
router.get('/', (req, res, next) => orderController.getOrders(req, res, next));
router.get('/:id', (req, res, next) => orderController.getOrderById(req, res, next));

// Admin & Courier updates (broadcasted via Socket.IO)
router.patch('/:id/status', (req, res, next) => orderController.updateStatus(req, res, next));

// Development tracking milestone simulator
router.post('/:id/simulate-step', (req, res, next) => orderController.simulateStep(req, res, next));

export default router;
