import mongoose from 'mongoose';
import { Cart, Product, IProduct } from '../models/index.js';
import { SEED_PRODUCTS } from '../seeds/seedData.js';
import { AppError } from '../utils/appError.js';
import { AddToCartInput } from '../validators/cart.validator.js';

export interface CalculatedCartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  category: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  stockAvailable: number;
  selectedColor?: string;
  variantSku?: string;
}

export interface CalculatedCartSummary {
  id: string;
  items: CalculatedCartItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  voucherCode?: string;
  voucherDiscountPercent: number;
  tax: number;
  shipping: number;
  shippingOption: 'standard' | 'express';
  total: number;
}

// In-memory guest cart store fallback when MongoDB is offline
interface InMemoryCart {
  id: string;
  userId?: string;
  guestId?: string;
  items: {
    id: string;
    productId: string;
    quantity: number;
    selectedColor?: string;
    variantSku?: string;
    price: number;
  }[];
  voucherCode?: string;
  voucherDiscountPercent: number;
  shippingOption: 'standard' | 'express';
}

const inMemoryCarts = new Map<string, InMemoryCart>();

export class CartService {
  // Finds product by MongoDB ObjectId or Slug or Seed ID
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
      price: target.discountPrice && target.discountPrice < target.price ? target.discountPrice : target.price,
      stock: target.stock,
      images: target.images,
      categorySlug: target.categorySlug,
      brand: target.brand,
    } as unknown as IProduct;
  }

  // Calculate authoritative server-side totals
  private calculateSummary(
    cartId: string,
    rawItems: {
      id?: string;
      product: IProduct | { _id: string; id?: string; name: string; slug: string; price: number; stock: number; images: string[]; categorySlug: string };
      quantity: number;
      selectedColor?: string;
      variantSku?: string;
    }[],
    voucherCode?: string,
    voucherDiscountPercent = 0,
    shippingOption: 'standard' | 'express' = 'standard'
  ): CalculatedCartSummary {
    let subtotal = 0;
    let itemCount = 0;

    const items: CalculatedCartItem[] = rawItems.map((item, index) => {
      const p = item.product;
      const unitPrice = p.price;
      const itemSubtotal = unitPrice * item.quantity;
      subtotal += itemSubtotal;
      itemCount += item.quantity;

      const pId = (p as { _id?: unknown; id?: string })._id?.toString() || p.id || `item-${index}`;

      return {
        id: item.id || `cart-item-${index}`,
        productId: pId,
        name: p.name,
        slug: p.slug,
        image: p.images?.[0] || '',
        category: p.categorySlug || 'Haute Technology',
        unitPrice,
        quantity: item.quantity,
        subtotal: itemSubtotal,
        stockAvailable: p.stock,
        selectedColor: item.selectedColor,
        variantSku: item.variantSku,
      };
    });

    const discount = voucherDiscountPercent > 0 ? Math.round((subtotal * voucherDiscountPercent) / 100) : 0;
    const taxableSubtotal = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableSubtotal * 0.08); // 8% standard VAT / Duty
    const shipping = shippingOption === 'express' ? 150 : 0;
    const total = taxableSubtotal + tax + shipping;

    return {
      id: cartId,
      items,
      itemCount,
      subtotal,
      discount,
      voucherCode,
      voucherDiscountPercent,
      tax,
      shipping,
      shippingOption,
      total,
    };
  }

  public async getCart(userId?: string, guestId?: string): Promise<CalculatedCartSummary> {
    if (!userId && !guestId) {
      throw AppError.badRequest('Either userId or guestId must be provided');
    }

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      let cart = await Cart.findOne(query).populate('items.product');

      if (!cart) {
        cart = await Cart.create({
          userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
          guestId: userId ? undefined : guestId,
          items: [],
          voucherDiscountPercent: 0,
        });
      }

      const rawItems = cart.items
        .filter((i) => i.product != null)
        .map((i) => ({
          id: (i as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
          product: i.product as unknown as IProduct,
          quantity: i.quantity,
          selectedColor: i.selectedColor,
          variantSku: i.variantSku,
        }));

      return this.calculateSummary(
        cart._id.toString(),
        rawItems,
        cart.voucherCode,
        cart.voucherDiscountPercent,
        cart.shippingOption
      );
    }

    // In-memory fallback
    const key = userId || guestId || 'guest-default';
    let memCart = inMemoryCarts.get(key);
    if (!memCart) {
      memCart = {
        id: `cart-mem-${key}`,
        userId,
        guestId,
        items: [],
        voucherDiscountPercent: 0,
        shippingOption: 'standard',
      };
      inMemoryCarts.set(key, memCart);
    }

    const rawItems: {
      id: string;
      product: IProduct;
      quantity: number;
      selectedColor?: string;
      variantSku?: string;
    }[] = [];

    for (const item of memCart.items) {
      const p = await this.findProduct(item.productId);
      if (p) {
        rawItems.push({
          id: item.id,
          product: p,
          quantity: item.quantity,
          selectedColor: item.selectedColor,
          variantSku: item.variantSku,
        });
      }
    }

    return this.calculateSummary(
      memCart.id,
      rawItems,
      memCart.voucherCode,
      memCart.voucherDiscountPercent,
      memCart.shippingOption
    );
  }

  public async addItem(
    input: AddToCartInput,
    userId?: string,
    guestId?: string
  ): Promise<CalculatedCartSummary> {
    if (!userId && !guestId) {
      throw AppError.badRequest('Either userId or guestId must be provided');
    }

    const product = await this.findProduct(input.productId);
    if (!product) {
      throw AppError.notFound(`Product with ID ${input.productId} not found`);
    }

    // Stock validation
    if (product.stock < input.quantity) {
      throw AppError.badRequest(
        `Insufficient stock for ${product.name}. Available: ${product.stock}, requested: ${input.quantity}`
      );
    }

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      let cart = await Cart.findOne(query);

      if (!cart) {
        cart = new Cart({
          userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
          guestId: userId ? undefined : guestId,
          items: [],
        });
      }

      const existingIndex = cart.items.findIndex(
        (i) =>
          i.product.toString() === product._id.toString() &&
          i.selectedColor === input.selectedColor &&
          i.variantSku === input.variantSku
      );

      if (existingIndex > -1) {
        const newQty = cart.items[existingIndex].quantity + input.quantity;
        if (newQty > product.stock) {
          throw AppError.badRequest(
            `Cannot add ${input.quantity} more. Current in cart: ${cart.items[existingIndex].quantity}, Max available: ${product.stock}`
          );
        }
        cart.items[existingIndex].quantity = newQty;
        cart.items[existingIndex].price = product.price;
      } else {
        cart.items.push({
          product: product._id as mongoose.Types.ObjectId,
          quantity: input.quantity,
          selectedColor: input.selectedColor,
          variantSku: input.variantSku,
          price: product.price,
        });
      }

      await cart.save();
      return this.getCart(userId, guestId);
    }

    // In-memory fallback
    const key = userId || guestId || 'guest-default';
    const memCart = inMemoryCarts.get(key) || {
      id: `cart-mem-${key}`,
      userId,
      guestId,
      items: [],
      voucherDiscountPercent: 0,
      shippingOption: 'standard',
    };

    const existingIndex = memCart.items.findIndex(
      (i) =>
        i.productId === input.productId &&
        i.selectedColor === input.selectedColor &&
        i.variantSku === input.variantSku
    );

    if (existingIndex > -1) {
      const newQty = memCart.items[existingIndex].quantity + input.quantity;
      if (newQty > product.stock) {
        throw AppError.badRequest(
          `Cannot add ${input.quantity} more. Current in cart: ${memCart.items[existingIndex].quantity}, Max available: ${product.stock}`
        );
      }
      memCart.items[existingIndex].quantity = newQty;
    } else {
      memCart.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        productId: input.productId,
        quantity: input.quantity,
        selectedColor: input.selectedColor,
        variantSku: input.variantSku,
        price: product.price,
      });
    }

    inMemoryCarts.set(key, memCart);
    return this.getCart(userId, guestId);
  }

  public async updateItemQuantity(
    itemId: string,
    quantity: number,
    userId?: string,
    guestId?: string
  ): Promise<CalculatedCartSummary> {
    if (quantity < 1) {
      throw AppError.badRequest('Quantity must be at least 1');
    }

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      const cart = await Cart.findOne(query);
      if (!cart) throw AppError.notFound('Cart not found');

      const item = cart.items.find(
        (i) => (i as unknown as { _id: mongoose.Types.ObjectId })._id.toString() === itemId
      );
      if (!item) throw AppError.notFound('Item not found in cart');

      const product = await Product.findById(item.product);
      if (product && quantity > product.stock) {
        throw AppError.badRequest(`Requested quantity exceeds available stock of ${product.stock}`);
      }

      item.quantity = quantity;
      await cart.save();
      return this.getCart(userId, guestId);
    }

    // In-memory fallback
    const key = userId || guestId || 'guest-default';
    const memCart = inMemoryCarts.get(key);
    if (!memCart) throw AppError.notFound('Cart not found');

    const item = memCart.items.find((i) => i.id === itemId || i.productId === itemId);
    if (!item) throw AppError.notFound('Item not found in cart');

    const product = await this.findProduct(item.productId);
    if (product && quantity > product.stock) {
      throw AppError.badRequest(`Requested quantity exceeds available stock of ${product.stock}`);
    }

    item.quantity = quantity;
    return this.getCart(userId, guestId);
  }

  public async removeItem(
    itemId: string,
    userId?: string,
    guestId?: string
  ): Promise<CalculatedCartSummary> {
    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      const cart = await Cart.findOne(query);
      if (!cart) throw AppError.notFound('Cart not found');

      cart.items = cart.items.filter(
        (i) =>
          (i as unknown as { _id: mongoose.Types.ObjectId })._id.toString() !== itemId &&
          i.product.toString() !== itemId
      );
      await cart.save();
      return this.getCart(userId, guestId);
    }

    // In-memory fallback
    const key = userId || guestId || 'guest-default';
    const memCart = inMemoryCarts.get(key);
    if (memCart) {
      memCart.items = memCart.items.filter((i) => i.id !== itemId && i.productId !== itemId);
    }
    return this.getCart(userId, guestId);
  }

  public async applyVoucher(
    code: string,
    userId?: string,
    guestId?: string
  ): Promise<CalculatedCartSummary> {
    const formatted = code.trim().toUpperCase();
    if (formatted !== 'AURA10') {
      throw AppError.badRequest('Invalid voucher code. Try "AURA10" for 10% privilege discount.');
    }

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      const cart = await Cart.findOne(query);
      if (!cart) throw AppError.notFound('Cart not found');

      cart.voucherCode = 'AURA10';
      cart.voucherDiscountPercent = 10;
      await cart.save();
      return this.getCart(userId, guestId);
    }

    const key = userId || guestId || 'guest-default';
    const memCart = inMemoryCarts.get(key);
    if (memCart) {
      memCart.voucherCode = 'AURA10';
      memCart.voucherDiscountPercent = 10;
    }
    return this.getCart(userId, guestId);
  }

  public async mergeCart(guestId: string, userId: string): Promise<CalculatedCartSummary> {
    if (!guestId || !userId) {
      throw AppError.badRequest('Both guestId and userId are required to merge carts');
    }

    if (mongoose.connection.readyState === 1) {
      const guestCart = await Cart.findOne({ guestId });
      if (!guestCart || guestCart.items.length === 0) {
        return this.getCart(userId);
      }

      let userCart = await Cart.findOne({ userId });
      if (!userCart) {
        userCart = new Cart({
          userId: new mongoose.Types.ObjectId(userId),
          items: [],
          voucherCode: guestCart.voucherCode,
          voucherDiscountPercent: guestCart.voucherDiscountPercent,
        });
      }

      for (const gItem of guestCart.items) {
        const existing = userCart.items.find(
          (u) =>
            u.product.toString() === gItem.product.toString() &&
            u.selectedColor === gItem.selectedColor &&
            u.variantSku === gItem.variantSku
        );
        if (existing) {
          existing.quantity += gItem.quantity;
        } else {
          userCart.items.push(gItem);
        }
      }

      await userCart.save();
      await Cart.deleteOne({ _id: guestCart._id });
      return this.getCart(userId);
    }

    // In-memory fallback
    const guestCart = inMemoryCarts.get(guestId);
    if (guestCart) {
      const userCart = inMemoryCarts.get(userId) || {
        id: `cart-mem-${userId}`,
        userId,
        items: [],
        voucherDiscountPercent: guestCart.voucherDiscountPercent,
        shippingOption: 'standard',
      };

      for (const gItem of guestCart.items) {
        const existing = userCart.items.find(
          (u) =>
            u.productId === gItem.productId &&
            u.selectedColor === gItem.selectedColor &&
            u.variantSku === gItem.variantSku
        );
        if (existing) {
          existing.quantity += gItem.quantity;
        } else {
          userCart.items.push(gItem);
        }
      }

      inMemoryCarts.set(userId, userCart);
      inMemoryCarts.delete(guestId);
    }

    return this.getCart(userId);
  }
}

export const cartService = new CartService();
