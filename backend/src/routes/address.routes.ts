import { Router } from 'express';
import { addressController } from '../controllers/address.controller.js';

const router = Router();

router.get('/', (req, res, next) => addressController.getAddresses(req, res, next));
router.post('/', (req, res, next) => addressController.createAddress(req, res, next));
router.put('/:id', (req, res, next) => addressController.updateAddress(req, res, next));
router.delete('/:id', (req, res, next) => addressController.deleteAddress(req, res, next));
router.patch('/:id/default', (req, res, next) => addressController.setDefaultAddress(req, res, next));

export default router;
