import { Router } from 'express';
import { wishlistController } from '../controllers/wishlist.controller.js';

const router = Router();

router.get('/', (req, res, next) => wishlistController.getWishlist(req, res, next));
router.post('/', (req, res, next) => wishlistController.addToWishlist(req, res, next));
router.delete('/:productId', (req, res, next) => wishlistController.removeFromWishlist(req, res, next));
router.post('/:productId/move-to-cart', (req, res, next) => wishlistController.moveToCart(req, res, next));

export default router;
