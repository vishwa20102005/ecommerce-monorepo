import mongoose from 'mongoose';
import { Wishlist, Product, IProduct } from '../models/index.js';
import { SEED_PRODUCTS } from '../seeds/seedData.js';
import { AppError } from '../utils/appError.js';
import { cartService } from './cart.service.js';

// In-memory wishlist store fallback
const inMemoryWishlists = new Map<string, string[]>();

export class WishlistService {
  private async findProduct(idOrSlug: string): Promise<IProduct | null> {
    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
      const query = isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug };
      return Product.findOne(query);
    }

    const seed = SEED_PRODUCTS.find((p) => p.slug === idOrSlug || idOrSlug.includes(p.slug));
    const target = seed || SEED_PRODUCTS[0];
    return {
      _id: `prod-seed-${target.slug}`,
      id: `prod-seed-${target.slug}`,
      name: target.name,
      slug: target.slug,
      price: target.discountPrice || target.price,
      stock: target.stock,
      images: target.images,
      categorySlug: target.categorySlug,
      brand: target.brand,
      rating: target.rating,
      reviewCount: target.reviewCount,
    } as unknown as IProduct;
  }

  public async getWishlist(userId?: string, guestId?: string): Promise<IProduct[]> {
    if (!userId && !guestId) {
      throw AppError.badRequest('Either userId or guestId is required');
    }

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      const wishlist = await Wishlist.findOne(query).populate('products');
      if (!wishlist) return [];
      return wishlist.products as unknown as IProduct[];
    }

    const key = userId || guestId || 'guest-default';
    const productIds = inMemoryWishlists.get(key) || [];
    const products: IProduct[] = [];
    for (const pId of productIds) {
      const p = await this.findProduct(pId);
      if (p) products.push(p);
    }
    return products;
  }

  public async addToWishlist(
    productId: string,
    userId?: string,
    guestId?: string
  ): Promise<IProduct[]> {
    const product = await this.findProduct(productId);
    if (!product) throw AppError.notFound(`Product with ID ${productId} not found`);

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      let wishlist = await Wishlist.findOne(query);
      if (!wishlist) {
        wishlist = new Wishlist({
          userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
          guestId: userId ? undefined : guestId,
          products: [],
        });
      }

      const pObjectId = product._id as mongoose.Types.ObjectId;
      if (!wishlist.products.some((p) => p.toString() === pObjectId.toString())) {
        wishlist.products.push(pObjectId);
        await wishlist.save();
      }

      return this.getWishlist(userId, guestId);
    }

    const key = userId || guestId || 'guest-default';
    const list = inMemoryWishlists.get(key) || [];
    if (!list.includes(productId)) {
      list.push(productId);
      inMemoryWishlists.set(key, list);
    }
    return this.getWishlist(userId, guestId);
  }

  public async removeFromWishlist(
    productId: string,
    userId?: string,
    guestId?: string
  ): Promise<IProduct[]> {
    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      const wishlist = await Wishlist.findOne(query);
      if (wishlist) {
        wishlist.products = wishlist.products.filter(
          (p) => p.toString() !== productId && p._id?.toString() !== productId
        );
        await wishlist.save();
      }
      return this.getWishlist(userId, guestId);
    }

    const key = userId || guestId || 'guest-default';
    const list = inMemoryWishlists.get(key) || [];
    inMemoryWishlists.set(
      key,
      list.filter((id) => id !== productId)
    );
    return this.getWishlist(userId, guestId);
  }

  public async moveToCart(
    productId: string,
    userId?: string,
    guestId?: string
  ): Promise<{ wishlist: IProduct[]; cart: unknown }> {
    // Add to cart with quantity 1
    const cart = await cartService.addItem(
      { productId, quantity: 1 },
      userId,
      guestId
    );

    // Remove from wishlist
    const updatedWishlist = await this.removeFromWishlist(productId, userId, guestId);

    return {
      wishlist: updatedWishlist,
      cart,
    };
  }
}

export const wishlistService = new WishlistService();
