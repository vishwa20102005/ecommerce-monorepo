import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client.js';
import { Product, normalizeProduct, BackendProduct } from '../types/product.js';

export interface CartItemResponse {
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

export interface CartSummaryResponse {
  id: string;
  items: CartItemResponse[];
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

export interface AddressResponse {
  id?: string;
  _id?: string;
  fullName: string;
  streetAddress: string;
  aptSuite?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phoneNumber?: string;
  isDefault: boolean;
}

export interface PreparedOrderResponse {
  orderReference: string;
  preparationToken: string;
  shippingAddress: AddressResponse;
  shippingOption: 'standard' | 'express';
  paymentMethod: 'card' | 'cod' | 'wire' | 'crypto';
  summary: CartSummaryResponse;
  expiresAt: string;
}

// ----------------- Cart API -----------------

export async function fetchCart(): Promise<CartSummaryResponse> {
  const res = await apiClient.get('/cart');
  return res.data.data;
}

export async function addToCartApi(params: {
  productId: string;
  quantity: number;
  selectedColor?: string;
  variantSku?: string;
}): Promise<CartSummaryResponse> {
  const res = await apiClient.post('/cart/items', params);
  return res.data.data;
}

export async function updateCartItemApi(params: {
  itemId: string;
  quantity: number;
}): Promise<CartSummaryResponse> {
  const res = await apiClient.patch(`/cart/items/${params.itemId}`, {
    quantity: params.quantity,
  });
  return res.data.data;
}

export async function removeFromCartApi(itemId: string): Promise<CartSummaryResponse> {
  const res = await apiClient.delete(`/cart/items/${itemId}`);
  return res.data.data;
}

export async function applyVoucherApi(code: string): Promise<CartSummaryResponse> {
  const res = await apiClient.post('/cart/voucher', { code });
  return res.data.data;
}

// ----------------- Wishlist API -----------------

export async function fetchWishlist(): Promise<Product[]> {
  const res = await apiClient.get('/wishlist');
  const raw: BackendProduct[] = res.data.data || [];
  return raw.map(normalizeProduct);
}

export async function addToWishlistApi(productId: string): Promise<Product[]> {
  const res = await apiClient.post('/wishlist', { productId });
  const raw: BackendProduct[] = res.data.data || [];
  return raw.map(normalizeProduct);
}

export async function removeFromWishlistApi(productId: string): Promise<Product[]> {
  const res = await apiClient.delete(`/wishlist/${productId}`);
  const raw: BackendProduct[] = res.data.data || [];
  return raw.map(normalizeProduct);
}

export async function moveWishlistToCartApi(productId: string): Promise<{ wishlist: Product[]; cart: CartSummaryResponse }> {
  const res = await apiClient.post(`/wishlist/${productId}/move-to-cart`);
  const raw: BackendProduct[] = res.data.data?.wishlist || [];
  return {
    wishlist: raw.map(normalizeProduct),
    cart: res.data.data?.cart,
  };
}

// ----------------- Address API -----------------

export async function fetchAddresses(): Promise<AddressResponse[]> {
  const res = await apiClient.get('/addresses');
  return res.data.data || [];
}

export async function createAddressApi(address: Omit<AddressResponse, 'id' | '_id'>): Promise<AddressResponse> {
  const res = await apiClient.post('/addresses', address);
  return res.data.data;
}

export async function updateAddressApi(id: string, address: Partial<AddressResponse>): Promise<AddressResponse> {
  const res = await apiClient.put(`/addresses/${id}`, address);
  return res.data.data;
}

export async function deleteAddressApi(id: string): Promise<void> {
  await apiClient.delete(`/addresses/${id}`);
}

export async function setDefaultAddressApi(id: string): Promise<AddressResponse> {
  const res = await apiClient.patch(`/addresses/${id}/default`);
  return res.data.data;
}

// ----------------- Checkout API -----------------

export async function validateCheckoutApi(params: {
  shippingOption: 'standard' | 'express';
  voucherCode?: string;
}): Promise<CartSummaryResponse> {
  const res = await apiClient.post('/checkout/validate', params);
  return res.data.data;
}

export async function prepareCheckoutApi(params: {
  addressId?: string;
  newAddress?: Omit<AddressResponse, 'id' | '_id'>;
  shippingOption: 'standard' | 'express';
  paymentMethod: 'card' | 'cod' | 'wire' | 'crypto';
  voucherCode?: string;
}): Promise<PreparedOrderResponse> {
  const res = await apiClient.post('/checkout/prepare', params);
  return res.data.data;
}

// ----------------- React Query Hooks -----------------

export function useCart() {
  return useQuery({
    queryKey: ['cart'],
    queryFn: fetchCart,
    staleTime: 1000 * 15,
  });
}

export function useWishlistQuery() {
  return useQuery({
    queryKey: ['wishlist'],
    queryFn: fetchWishlist,
    staleTime: 1000 * 30,
  });
}

export function useAddressesQuery() {
  return useQuery({
    queryKey: ['addresses'],
    queryFn: fetchAddresses,
    staleTime: 1000 * 60,
  });
}

export function useCartMutations() {
  const queryClient = useQueryClient();

  const addItem = useMutation({
    mutationFn: addToCartApi,
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
  });

  const updateItem = useMutation({
    mutationFn: updateCartItemApi,
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
  });

  const removeItem = useMutation({
    mutationFn: removeFromCartApi,
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
  });

  const applyVoucher = useMutation({
    mutationFn: applyVoucherApi,
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
  });

  return { addItem, updateItem, removeItem, applyVoucher };
}

export function useWishlistMutations() {
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: addToWishlistApi,
    onSuccess: (data) => queryClient.setQueryData(['wishlist'], data),
  });

  const remove = useMutation({
    mutationFn: removeFromWishlistApi,
    onSuccess: (data) => queryClient.setQueryData(['wishlist'], data),
  });

  const moveToCart = useMutation({
    mutationFn: moveWishlistToCartApi,
    onSuccess: ({ wishlist, cart }) => {
      queryClient.setQueryData(['wishlist'], wishlist);
      queryClient.setQueryData(['cart'], cart);
    },
  });

  return { add, remove, moveToCart };
}
