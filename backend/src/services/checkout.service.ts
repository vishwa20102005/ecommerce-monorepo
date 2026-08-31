import crypto from 'crypto';
import { cartService, CalculatedCartSummary } from './cart.service.js';
import { addressService } from './address.service.js';
import { AppError } from '../utils/appError.js';
import { CheckoutPrepareInput } from '../validators/checkout.validator.js';
import { IAddress } from '../models/index.js';

export interface PreparedCheckoutSession {
  orderReference: string;
  preparationToken: string;
  shippingAddress: IAddress;
  shippingOption: 'standard' | 'express';
  paymentMethod: 'card' | 'cod' | 'wire' | 'crypto';
  summary: CalculatedCartSummary;
  expiresAt: string;
}

export class CheckoutService {
  public async validateCheckout(
    userId?: string,
    guestId?: string,
    shippingOption: 'standard' | 'express' = 'standard',
    voucherCode?: string
  ): Promise<CalculatedCartSummary> {
    // 1. Fetch current cart
    const cart = await cartService.getCart(userId, guestId);

    if (!cart.items || cart.items.length === 0) {
      throw AppError.badRequest('Consignment bag is empty. Add artifacts before checkout.');
    }

    // 2. Validate stock and availability on EVERY item
    for (const item of cart.items) {
      if (item.stockAvailable < item.quantity) {
        throw AppError.badRequest(
          `Stock depletion: Only ${item.stockAvailable} units of "${item.name}" remain in vault (requested: ${item.quantity}). Please adjust quantity.`
        );
      }
    }

    // 3. Apply voucher if provided
    let discountPercent = cart.voucherDiscountPercent;
    let appliedVoucher = cart.voucherCode;

    if (voucherCode) {
      const vUpper = voucherCode.trim().toUpperCase();
      if (vUpper === 'AURA10') {
        discountPercent = 10;
        appliedVoucher = 'AURA10';
      } else {
        throw AppError.badRequest('Invalid voucher code. Try "AURA10" for 10% discount.');
      }
    }

    // 4. Authoritatively recalculate totals on server
    const subtotal = cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const discount = discountPercent > 0 ? Math.round((subtotal * discountPercent) / 100) : 0;
    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableAmount * 0.08); // 8% VAT/duties
    const shipping = shippingOption === 'express' ? 150 : 0;
    const total = taxableAmount + tax + shipping;

    return {
      id: cart.id,
      items: cart.items,
      itemCount: cart.itemCount,
      subtotal,
      discount,
      voucherCode: appliedVoucher,
      voucherDiscountPercent: discountPercent,
      tax,
      shipping,
      shippingOption,
      total,
    };
  }

  public async prepareCheckoutSession(
    input: CheckoutPrepareInput,
    userId?: string,
    guestId?: string
  ): Promise<PreparedCheckoutSession> {
    // Validate cart items, current stock, and recalculate server totals
    const validatedSummary = await this.validateCheckout(
      userId,
      guestId,
      input.shippingOption,
      input.voucherCode
    );

    // Resolve delivery address
    let address: IAddress;
    if (input.addressId) {
      address = await addressService.getAddressById(input.addressId, userId, guestId);
    } else if (input.newAddress) {
      address = await addressService.createAddress(input.newAddress, userId, guestId);
    } else {
      const addresses = await addressService.getAddresses(userId, guestId);
      if (addresses.length === 0) {
        throw AppError.badRequest('A delivery shipping address is required for checkout.');
      }
      address = addresses.find((a) => a.isDefault) || addresses[0];
    }

    // Generate secure order reference and cryptographically signed session token
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderReference = `#AN-${Math.floor(100000 + Math.random() * 900000)}-${randomHex}`;
    const preparationToken = `prep_${crypto.randomBytes(16).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString(); // 30 minutes validity

    return {
      orderReference,
      preparationToken,
      shippingAddress: address,
      shippingOption: input.shippingOption,
      paymentMethod: input.paymentMethod,
      summary: validatedSummary,
      expiresAt,
    };
  }
}

export const checkoutService = new CheckoutService();
