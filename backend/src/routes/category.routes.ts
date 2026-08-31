import { Router } from 'express';
import { categoryController } from '../controllers/category.controller.js';

const router = Router();

router.get('/', (req, res, next) => categoryController.getCategories(req, res, next));

export default router;
