import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client.js';
import {
  BackendProduct,
  Category,
  Product,
  ProductsApiResponse,
  normalizeProduct,
} from '../types/product.js';

export interface FetchProductsParams {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock?: boolean;
  featured?: boolean;
  trending?: boolean;
  flashDeal?: boolean;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export async function fetchCategories(): Promise<Category[]> {
  const response = await apiClient.get('/categories');
  const data = response.data?.data || [];
  return data.map((c: { id: string; name: string; slug: string; description?: string; image?: string; itemCount?: number; subcategories?: unknown[] }) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description || '',
    image: c.image || '',
    itemCount: c.itemCount || 0,
    subcategories: (c.subcategories || []) as Category[],
  }));
}

export async function fetchProducts(params: FetchProductsParams = {}): Promise<ProductsApiResponse> {
  const cleanParams: Record<string, string | number | boolean> = {};

  if (params.search?.trim()) cleanParams.search = params.search.trim();
  if (params.category && params.category !== 'all') cleanParams.category = params.category;
  if (params.brand && params.brand !== 'all') cleanParams.brand = params.brand;
  if (params.minPrice !== undefined) cleanParams.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) cleanParams.maxPrice = params.maxPrice;
  if (params.rating !== undefined && params.rating > 0) cleanParams.rating = params.rating;
  if (params.inStock !== undefined) cleanParams.inStock = params.inStock;
  if (params.featured !== undefined) cleanParams.featured = params.featured;
  if (params.trending !== undefined) cleanParams.trending = params.trending;
  if (params.flashDeal !== undefined) cleanParams.flashDeal = params.flashDeal;
  if (params.sortBy) cleanParams.sortBy = params.sortBy;
  if (params.page !== undefined) cleanParams.page = params.page;
  if (params.limit !== undefined) cleanParams.limit = params.limit;

  const response = await apiClient.get('/products', { params: cleanParams });
  const rawList: BackendProduct[] = response.data?.data || [];
  const meta = response.data?.meta || {
    page: params.page || 1,
    limit: params.limit || 12,
    totalProducts: rawList.length,
    totalPages: Math.ceil(rawList.length / (params.limit || 12)) || 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  return {
    products: rawList.map(normalizeProduct),
    pagination: meta,
  };
}

export async function fetchProductByIdOrSlug(
  idOrSlug: string
): Promise<{ product: Product; relatedProducts: Product[] }> {
  const response = await apiClient.get(`/products/${idOrSlug}`);
  const rawData = response.data?.data;
  if (!rawData || !rawData.product) {
    throw new Error('Product not found in response');
  }

  return {
    product: normalizeProduct(rawData.product),
    relatedProducts: (rawData.relatedProducts || []).map(normalizeProduct),
  };
}

// React Query Hooks
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useProducts(params: FetchProductsParams = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
    staleTime: 1000 * 30, // 30 seconds
  });
}

export function useProduct(idOrSlug: string) {
  return useQuery({
    queryKey: ['product', idOrSlug],
    queryFn: () => fetchProductByIdOrSlug(idOrSlug),
    enabled: !!idOrSlug,
    staleTime: 1000 * 60, // 1 minute
  });
}
