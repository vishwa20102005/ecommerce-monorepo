import { apiClient } from './client.js';
import { AddressResponse } from './cart.js';

export interface RazorpayOrderData {
  keyId: string;
  orderId: string;
  amount: number; // in paise
  currency: string;
  orderReference: string;
  isSimulated?: boolean;
  customer: {
    name: string;
    contact?: string;
  };
  notes: {
    orderReference: string;
    itemCount: string;
  };
}

export interface ConfirmedOrderData {
  orderReference: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  paymentMethod?: 'card' | 'cod' | 'wire' | 'crypto';
  paymentStatus: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: 'PLACED' | 'CONFIRMED' | 'ORDER_PLACED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  total: number;
  currency: string;
  shippingAddress: AddressResponse;
  shippingOption: 'standard' | 'express';
  paidAt?: string;
  createdAt: string;
}

export async function createPaymentOrderApi(params: {
  addressId?: string;
  newAddress?: Omit<AddressResponse, 'id' | '_id'>;
  shippingOption: 'standard' | 'express';
  voucherCode?: string;
}): Promise<RazorpayOrderData> {
  const res = await apiClient.post('/payments/create-order', params);
  return res.data.data;
}

export async function createCodOrderApi(params: {
  addressId?: string;
  newAddress?: Omit<AddressResponse, 'id' | '_id'>;
  shippingOption: 'standard' | 'express';
  voucherCode?: string;
}): Promise<ConfirmedOrderData> {
  const res = await apiClient.post('/payments/cod-order', params);
  return res.data.data;
}

export async function verifyPaymentApi(params: {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}): Promise<ConfirmedOrderData> {
  const res = await apiClient.post('/payments/verify', params);
  return res.data.data;
}
