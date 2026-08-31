import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client.js';
import { OrderStatus, OrderDetail } from './orders.js';
import { Product } from '../types/product.js';

export interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  revenueSummary: {
    totalRevenue: number;
    settledRevenue: number;
    averageOrderValue: number;
  };
  recentOrders: OrderDetail[];
  lowStockProducts: {
    _id?: string;
    id?: string;
    name: string;
    slug: string;
    price: number;
    stock: number;
    images: string[];
  }[];
}

export interface AnalyticsData {
  statusBreakdown: Record<string, number>;
  paymentBreakdown: Record<string, number>;
  topProducts: Product[];
}

export interface CustomerData {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: string;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface AuditLogEntry {
  adminEmail: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

// Headers helper
const getAdminHeaders = () => {
  const token = localStorage.getItem('aura_auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// 1. STATS & ANALYTICS
export async function fetchDashboardStatsApi(): Promise<DashboardStats> {
  const res = await apiClient.get('/admin/stats', { headers: getAdminHeaders() });
  return res.data.data;
}

export async function fetchAnalyticsApi(): Promise<AnalyticsData> {
  const res = await apiClient.get('/admin/analytics', { headers: getAdminHeaders() });
  return res.data.data;
}

// 2. PRODUCTS
export async function createProductApi(data: Record<string, unknown>): Promise<Product> {
  const res = await apiClient.post('/admin/products', data, { headers: getAdminHeaders() });
  return res.data.data;
}

export async function updateProductApi(idOrSlug: string, data: Record<string, unknown>): Promise<Product> {
  const encoded = encodeURIComponent(idOrSlug);
  const res = await apiClient.put(`/admin/products/${encoded}`, data, { headers: getAdminHeaders() });
  return res.data.data;
}

export async function deleteProductApi(idOrSlug: string): Promise<void> {
  const encoded = encodeURIComponent(idOrSlug);
  await apiClient.delete(`/admin/products/${encoded}`, { headers: getAdminHeaders() });
}

export async function updateStockApi(idOrSlug: string, stock: number): Promise<Product> {
  const encoded = encodeURIComponent(idOrSlug);
  const res = await apiClient.patch(
    `/admin/products/${encoded}/stock`,
    { stock },
    { headers: getAdminHeaders() }
  );
  return res.data.data;
}

// 3. ORDERS
export async function fetchAdminOrdersApi(params?: { status?: string; search?: string }): Promise<OrderDetail[]> {
  const res = await apiClient.get('/admin/orders', {
    headers: getAdminHeaders(),
    params,
  });
  return res.data.data;
}

export async function updateAdminOrderStatusApi(
  idOrRef: string,
  data: { status: OrderStatus; title?: string; description?: string; location?: string }
): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.patch(`/admin/orders/${encoded}/status`, data, {
    headers: getAdminHeaders(),
  });
  return res.data.data;
}

export async function cancelAdminOrderApi(idOrRef: string, reason: string): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.post(
    `/admin/orders/${encoded}/cancel`,
    { reason },
    { headers: getAdminHeaders() }
  );
  return res.data.data;
}

export async function manageReturnApi(
  idOrRef: string,
  action: 'APPROVE' | 'RECEIVE' | 'REFUND'
): Promise<OrderDetail> {
  const encoded = encodeURIComponent(idOrRef);
  const res = await apiClient.post(
    `/admin/orders/${encoded}/return`,
    { action },
    { headers: getAdminHeaders() }
  );
  return res.data.data;
}

// 4. USERS
export async function fetchCustomersApi(params?: { search?: string; status?: string }): Promise<CustomerData[]> {
  const res = await apiClient.get('/admin/users', {
    headers: getAdminHeaders(),
    params,
  });
  return res.data.data;
}

export async function fetchCustomerOrdersApi(userId: string): Promise<OrderDetail[]> {
  const res = await apiClient.get(`/admin/users/${encodeURIComponent(userId)}/orders`, {
    headers: getAdminHeaders(),
  });
  return res.data.data;
}

export async function updateCustomerStatusApi(userId: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<CustomerData> {
  const res = await apiClient.patch(
    `/admin/users/${encodeURIComponent(userId)}/status`,
    { status },
    { headers: getAdminHeaders() }
  );
  return res.data.data;
}

// 5. AUDIT LOGS
export async function fetchAuditLogsApi(): Promise<AuditLogEntry[]> {
  const res = await apiClient.get('/admin/audit-logs', { headers: getAdminHeaders() });
  return res.data.data;
}

// HOOKS
export function useDashboardStatsQuery() {
  return useQuery<DashboardStats>({
    queryKey: ['admin-stats'],
    queryFn: fetchDashboardStatsApi,
    refetchInterval: 15000,
  });
}

export function useAnalyticsQuery() {
  return useQuery<AnalyticsData>({
    queryKey: ['admin-analytics'],
    queryFn: fetchAnalyticsApi,
    staleTime: 30000,
  });
}

export function useAdminOrdersQuery(params?: { status?: string; search?: string }) {
  return useQuery<OrderDetail[]>({
    queryKey: ['admin-orders', params],
    queryFn: () => fetchAdminOrdersApi(params),
    refetchInterval: 10000,
  });
}

export function useCustomersQuery(params?: { search?: string; status?: string }) {
  return useQuery<CustomerData[]>({
    queryKey: ['admin-customers', params],
    queryFn: () => fetchCustomersApi(params),
  });
}

export function useAuditLogsQuery() {
  return useQuery<AuditLogEntry[]>({
    queryKey: ['admin-audit-logs'],
    queryFn: fetchAuditLogsApi,
    refetchInterval: 10000,
  });
}

export function useAdminProductMutations() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: createProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => updateProductApi(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProductApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });

  const stockMutation = useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) => updateStockApi(id, stock),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });

  return { createMutation, updateMutation, deleteMutation, stockMutation };
}
