import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Strict RBAC Middleware: Admin role only
router.use(requireAuth);
router.use(requireRole('ADMIN'));

// Dashboard & Analytics
router.get('/stats', (req, res, next) => adminController.getStats(req, res, next));
router.get('/analytics', (req, res, next) => adminController.getAnalytics(req, res, next));

// Product Management
router.post('/products', (req, res, next) => adminController.createProduct(req, res, next));
router.put('/products/:id', (req, res, next) => adminController.updateProduct(req, res, next));
router.delete('/products/:id', (req, res, next) => adminController.deleteProduct(req, res, next));
router.patch('/products/:id/stock', (req, res, next) => adminController.updateStock(req, res, next));

// Category Management
router.post('/categories', (req, res, next) => adminController.createCategory(req, res, next));

// Order Management & Returns
router.get('/orders', (req, res, next) => adminController.getOrders(req, res, next));
router.patch('/orders/:id/status', (req, res, next) => adminController.updateOrderStatus(req, res, next));
router.post('/orders/:id/cancel', (req, res, next) => adminController.cancelOrder(req, res, next));
router.post('/orders/:id/return', (req, res, next) => adminController.manageReturn(req, res, next));

// User Management
router.get('/users', (req, res, next) => adminController.getCustomers(req, res, next));
router.get('/users/:id/orders', (req, res, next) => adminController.getCustomerOrders(req, res, next));
router.patch('/users/:id/status', (req, res, next) => adminController.updateCustomerStatus(req, res, next));

// Audit Logs
router.get('/audit-logs', (req, res, next) => adminController.getAuditLogs(req, res, next));

export default router;
