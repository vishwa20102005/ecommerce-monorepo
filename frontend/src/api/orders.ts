import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client.js';
import { AddressResponse } from './cart.js';

export type OrderStatus =
  | 'ORDER_PLACED'
  | 'PAYMENT_CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'REFUNDED';

export interface TrackingEvent {
  status: OrderStatus;
  title: string;
  description: string;
  location?: string;
  timestamp: string;
  isSimulated?: boolean;
}

export interface OrderItem {
  product: string;
  name: string;
  slug: string;
  image: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  selectedColor?: string;
  variantSku?: string;
}

export interface OrderDetail {
  id?: string;
  _id?: string;
  orderReference: string;
  userId?: string;
  guestId?: string;
  items: OrderItem[];
  shippingAddress: AddressResponse;
  shippingOption: 'standard' | 'express';
  subtotal: number;
  discount: number;
  voucherCode?: string;
  tax: number;
  shippingFee: number;
  total: number;
  currency: string;
  paymentStatus: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: OrderStatus;
  trackingHistory: TrackingEvent[];
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export async function fetchOrdersApi(): Promise<OrderDetail[]> {
  const res = await apiClient.get('/orders');
  return res.data.data;
}

export async function fetchOrderByIdApi(idOrRef: string): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.get(`/orders/${encoded}`);
  return res.data.data;
}

export async function updateOrderStatusApi(
  idOrRef: string,
  data: {
    status: OrderStatus;
    title?: string;
    description?: string;
    location?: string;
  }
): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.patch(`/orders/${encoded}/status`, data);
  return res.data.data;
}

export async function simulateTrackingStepApi(idOrRef: string): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.post(`/orders/${encoded}/simulate-step`);
  return res.data.data;
}

export function useOrdersQuery() {
  return useQuery<OrderDetail[]>({
    queryKey: ['orders'],
    queryFn: fetchOrdersApi,
    staleTime: 1000 * 10,
  });
}

export function useOrderDetailQuery(idOrRef: string) {
  return useQuery<OrderDetail>({
    queryKey: ['order', idOrRef],
    queryFn: () => fetchOrderByIdApi(idOrRef),
    enabled: Boolean(idOrRef),
  });
}

export function useSimulateStepMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idOrRef: string) => simulateTrackingStepApi(idOrRef),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData(['order', updatedOrder.orderReference], updatedOrder);
      queryClient.setQueryData(['order', updatedOrder.id || updatedOrder._id], updatedOrder);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
