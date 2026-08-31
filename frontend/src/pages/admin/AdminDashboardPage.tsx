import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  AlertTriangle,
  Plus,
  Trash2,
  ExternalLink,
  LogOut,
  Activity,
  FileText,
  Search,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import {
  useDashboardStatsQuery,
  useAdminOrdersQuery,
  useCustomersQuery,
  useAuditLogsQuery,
  useAdminProductMutations,
  updateAdminOrderStatusApi,
  cancelAdminOrderApi,
  manageReturnApi,
  updateCustomerStatusApi,
} from '../../api/admin.js';
import { useProducts } from '../../api/products.js';
import { useAppStore } from '../../store/useAppStore.js';
import { useQueryClient } from '@tanstack/react-query';
import { OrderStatus } from '../../api/orders.js';

type TabType = 'overview' | 'products' | 'orders' | 'customers' | 'audit';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useAppStore();

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');

  // Modals state
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProductData, setNewProductData] = useState({
    name: '',
    category: 'chronographs',
    price: 15000,
    stock: 5,
    description: 'Bespoke hand-finished luxury timepiece with sapphire crystal.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80',
  });

  // Queries
  const { data: stats } = useDashboardStatsQuery();
  const { data: productsData } = useProducts({ search: productSearch, limit: 50 });
  const { data: orders = [] } = useAdminOrdersQuery({ search: orderSearch });
  const { data: customers = [] } = useCustomersQuery();
  const { data: auditLogs = [] } = useAuditLogsQuery();

  const { createMutation, deleteMutation, stockMutation } = useAdminProductMutations();

  const handleSignOut = () => {
    localStorage.removeItem('aura_auth_token');
    localStorage.removeItem('aura_auth_user');
    showToast('Executive session terminated.');
    navigate('/admin/login');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        name: newProductData.name,
        category: newProductData.category,
        price: Number(newProductData.price),
        stock: Number(newProductData.stock),
        description: newProductData.description,
        images: [newProductData.image],
        brand: 'AURA NOIR',
      });
      setShowAddProductModal(false);
      showToast(`Artifact "${newProductData.name}" added to catalog.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Failed to create product.');
    }
  };

  const handleStockAdjust = async (slug: string, currentStock: number, delta: number) => {
    const newStock = Math.max(0, currentStock + delta);
    try {
      await stockMutation.mutateAsync({ id: slug, stock: newStock });
      showToast(`Stock updated to ${newStock} units.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Stock adjustment failed.');
    }
  };

  const handleDeleteProduct = async (slug: string) => {
    if (!window.confirm(`Decommission artifact "${slug}" permanently from the vault?`)) return;
    try {
      await deleteMutation.mutateAsync(slug);
      showToast('Artifact decommissioned from catalog.');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Deletion failed.');
    }
  };

  const handleUpdateOrderStatus = async (orderRef: string, newStatus: OrderStatus) => {
    try {
      await updateAdminOrderStatusApi(orderRef, { status: newStatus });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast(`Order ${orderRef} updated to ${newStatus}. Broadcasted via WebSocket.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Status update failed.');
    }
  };

  const handleCancelOrder = async (orderRef: string) => {
    const reason = prompt('Specify cancellation rationale:', 'Patron requested executive cancellation');
    if (!reason) return;
    try {
      await cancelAdminOrderApi(orderRef, reason);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast(`Order ${orderRef} cancelled.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Cancellation failed.');
    }
  };

  const handleManageReturn = async (orderRef: string, action: 'APPROVE' | 'RECEIVE' | 'REFUND') => {
    try {
      await manageReturnApi(orderRef, action);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast(`Return ${action} executed for order ${orderRef}.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Return protocol failed.');
    }
  };

  const handleToggleCustomerStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await updateCustomerStatusApi(userId, nextStatus);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast(`Customer status updated to ${nextStatus}.`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(msg || 'Status update failed.');
    }
  };

  const user = JSON.parse(localStorage.getItem('aura_auth_user') || '{"name":"Concierge Executive"}');

  return (
    <div className="space-y-8 pb-24 max-w-7xl mx-auto">
      {/* Top Administrative Bar */}
      <div className="pt-2 border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-amber-500/10 text-amber-500 font-bold border border-amber-500/30">
              Executive Clearanced
            </span>
            <span className="text-xs text-slate-400 font-mono">Terminal Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Atelier Command Center
          </h1>
          <p className="text-xs text-slate-400">
            Authorized patron: <span className="font-bold text-amber-500">{user.name}</span> ({user.email})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/">
            <Button variant="outline" size="sm" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
              Atelier Storefront
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSignOut}
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {/* EXECUTIVE KPIS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Settled Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <h3 className="text-2xl font-black font-mono text-emerald-400">
            ${(stats?.revenueSummary?.settledRevenue || 0).toLocaleString()}
          </h3>
          <p className="text-[11px] text-slate-400">
            Avg Order: ${(stats?.revenueSummary?.averageOrderValue || 0).toLocaleString()}
          </p>
        </div>

        <div className="p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Consignments</span>
            <ShoppingCart className="w-4 h-4 text-amber-500" />
          </div>
          <h3 className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {stats?.totalOrders || 0}
          </h3>
          <p className="text-[11px] text-slate-400">Total customer orders placed</p>
        </div>

        <div className="p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Active Artifacts</span>
            <Package className="w-4 h-4 text-blue-400" />
          </div>
          <h3 className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {stats?.totalProducts || 0}
          </h3>
          <p className="text-[11px] text-slate-400">Catalog luxury items registered</p>
        </div>

        <div className="p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Registered Patrons</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <h3 className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {stats?.totalUsers || 0}
          </h3>
          <p className="text-[11px] text-slate-400">Accredited luxury collectors</p>
        </div>
      </div>

      {/* LOW STOCK CRITICAL ALERT BANNER */}
      {stats?.lowStockProducts && stats.lowStockProducts.length > 0 && (
        <div className="p-5 rounded-3xl border border-amber-500/30 bg-amber-500/10 backdrop-blur-md space-y-3">
          <div className="flex items-center gap-2 text-amber-500">
            <AlertTriangle className="w-5 h-5" />
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              Low Stock Inventory Warning ({stats.lowStockProducts.length} artifacts below threshold)
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {stats.lowStockProducts.map((p) => (
              <div
                key={p.slug}
                className="p-3 rounded-2xl bg-white/60 dark:bg-obsidian-950/60 border border-slate-200 dark:border-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <h5 className="font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                    {p.name}
                  </h5>
                  <span className="text-rose-400 font-mono font-bold">Only {p.stock} remaining</span>
                </div>
                <Button
                  variant="gold"
                  size="sm"
                  onClick={() => handleStockAdjust(p.slug, p.stock, 5)}
                  className="text-[10px] py-1 px-2.5 h-auto"
                >
                  Restock +5
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TABS NAVIGATION */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-white/10 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Executive Overview', icon: Activity },
          { id: 'products', label: 'Artifact Catalog', icon: Package },
          { id: 'orders', label: 'Consignment Orders', icon: ShoppingCart },
          { id: 'customers', label: 'Patrons Directory', icon: Users },
          { id: 'audit', label: 'Audit Ledger', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-mono text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-glow-sm'
                  : 'text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Recent Consignment Dispatches
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('orders')}
                rightIcon={<ExternalLink className="w-3 h-3" />}
              >
                View Full Registry
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/5 text-slate-400 font-mono">
                    <th className="pb-3 font-semibold">Ref</th>
                    <th className="pb-3 font-semibold">Consignee</th>
                    <th className="pb-3 font-semibold">Settlement</th>
                    <th className="pb-3 font-semibold">Order Status</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {(stats?.recentOrders || []).map((o) => (
                    <tr key={o.orderReference} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 font-mono font-bold text-amber-500">{o.orderReference}</td>
                      <td className="py-3 font-medium text-slate-900 dark:text-white">
                        {o.shippingAddress?.fullName || 'Anonymous Patron'}
                      </td>
                      <td className="py-3 font-mono font-bold">${(o.total || 0).toLocaleString()}</td>
                      <td className="py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-slate-100 dark:bg-white/10 font-semibold text-slate-900 dark:text-white">
                          {o.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Link to={`/orders/${encodeURIComponent(o.orderReference)}`}>
                          <Button variant="outline" size="sm" className="text-[10px] py-1 px-2.5 h-auto">
                            Telemetry
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search catalog artifacts..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full px-4 py-2.5 pl-10 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>

            <Button
              variant="gold"
              size="sm"
              onClick={() => setShowAddProductModal(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add New Artifact
            </Button>
          </div>

          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5 text-slate-400 font-mono">
                  <th className="pb-3 font-semibold">Artifact</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Valuation</th>
                  <th className="pb-3 font-semibold">Stock Quantity</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {(productsData?.products || []).map((p) => (
                  <tr key={p.slug} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 flex items-center gap-3">
                      <img
                        src={p.images?.[0]}
                        alt={p.name}
                        className="w-10 h-10 rounded-xl object-cover bg-slate-800"
                      />
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">{p.name}</h4>
                        <span className="text-[10px] font-mono text-slate-400">{p.slug}</span>
                      </div>
                    </td>
                    <td className="py-3 font-mono text-slate-400 uppercase">{p.categorySlug || p.category}</td>
                    <td className="py-3 font-mono font-bold text-slate-900 dark:text-white">
                      ${p.price.toLocaleString()}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleStockAdjust(p.slug, p.stockCount ?? 0, -1)}
                          className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white flex items-center justify-center font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
                        >
                          -
                        </button>
                        <span className={`font-mono font-bold px-2 ${(p.stockCount ?? 0) <= 5 ? 'text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                          {p.stockCount ?? 0}
                        </span>
                        <button
                          onClick={() => handleStockAdjust(p.slug, p.stockCount ?? 0, 1)}
                          className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white flex items-center justify-center font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDeleteProduct(p.slug)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        title="Decommission Artifact"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search by reference or consignee..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              className="w-full px-4 py-2.5 pl-10 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          </div>

          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5 text-slate-400 font-mono">
                  <th className="pb-3 font-semibold">Ref</th>
                  <th className="pb-3 font-semibold">Consignee</th>
                  <th className="pb-3 font-semibold">Items</th>
                  <th className="pb-3 font-semibold">Settlement</th>
                  <th className="pb-3 font-semibold">Status Stage</th>
                  <th className="pb-3 font-semibold text-right">Concierge Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {orders.map((o) => (
                  <tr key={o.orderReference} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 font-mono font-bold text-amber-500">{o.orderReference}</td>
                    <td className="py-3 font-medium text-slate-900 dark:text-white">
                      {o.shippingAddress?.fullName}
                      <span className="text-[10px] text-slate-400 block font-mono">{o.shippingAddress?.city}</span>
                    </td>
                    <td className="py-3 font-mono text-slate-400">{o.items?.length || 1} artifacts</td>
                    <td className="py-3 font-mono font-bold text-slate-900 dark:text-white">
                      ${(o.total || 0).toLocaleString()}
                    </td>
                    <td className="py-3">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => handleUpdateOrderStatus(o.orderReference, e.target.value as OrderStatus)}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 font-mono text-[11px] font-bold text-amber-500 focus:outline-none"
                      >
                        {[
                          'ORDER_PLACED',
                          'PAYMENT_CONFIRMED',
                          'PROCESSING',
                          'PACKED',
                          'SHIPPED',
                          'OUT_FOR_DELIVERY',
                          'DELIVERED',
                          'CANCELLED',
                          'RETURN_REQUESTED',
                          'RETURNED',
                          'REFUNDED',
                        ].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <Link to={`/orders/${encodeURIComponent(o.orderReference)}`}>
                        <Button variant="outline" size="sm" className="text-[10px] py-1 px-2 h-auto">
                          Live Tracking
                        </Button>
                      </Link>
                      {o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'DELIVERED' && (
                        <button
                          onClick={() => handleCancelOrder(o.orderReference)}
                          className="px-2 py-1 rounded-lg text-rose-400 hover:bg-rose-500/10 font-mono text-[10px]"
                        >
                          Cancel
                        </button>
                      )}
                      {o.orderStatus === 'DELIVERED' && (
                        <button
                          onClick={() => handleManageReturn(o.orderReference, 'APPROVE')}
                          className="px-2 py-1 rounded-lg text-orange-400 hover:bg-orange-500/10 font-mono text-[10px]"
                        >
                          Init Return
                        </button>
                      )}
                      {o.orderStatus === 'RETURN_REQUESTED' && (
                        <button
                          onClick={() => handleManageReturn(o.orderReference, 'RECEIVE')}
                          className="px-2 py-1 rounded-lg text-blue-400 hover:bg-blue-500/10 font-mono text-[10px]"
                        >
                          Receive Vault
                        </button>
                      )}
                      {o.orderStatus === 'RETURNED' && (
                        <button
                          onClick={() => handleManageReturn(o.orderReference, 'REFUND')}
                          className="px-2 py-1 rounded-lg text-emerald-400 hover:bg-emerald-500/10 font-mono text-[10px]"
                        >
                          Issue Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5 text-slate-400 font-mono">
                  <th className="pb-3 font-semibold">Patron Name</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Role</th>
                  <th className="pb-3 font-semibold text-right">Access Protocol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {customers.map((c) => {
                  const customerId = c.id || c._id;
                  return (
                    <tr key={customerId} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 font-bold text-slate-900 dark:text-white">{c.name}</td>
                      <td className="py-3 font-mono text-slate-400">{c.email}</td>
                      <td className="py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            c.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 font-mono text-slate-400">{c.role}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => customerId && handleToggleCustomerStatus(customerId, c.status)}
                          className={`px-3 py-1 rounded-xl text-[11px] font-mono font-bold transition ${
                            c.status === 'ACTIVE'
                              ? 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                          }`}
                        >
                          {c.status === 'ACTIVE' ? 'Suspend Access' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LEDGER */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-4">
            <div className="border-b border-slate-200 dark:border-white/10 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Immutable Administrative Audit Ledger
              </h3>
              <p className="text-xs text-slate-400">
                Cryptographically tracked record of all catalog mutations, status updates, and patron clearances.
              </p>
            </div>

            <div className="space-y-3">
              {auditLogs.map((log, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-amber-500/10 text-amber-400 font-bold border border-amber-500/20">
                        {log.action}
                      </span>
                      <span className="font-mono text-slate-400">{log.resourceType}: {log.resourceId || 'N/A'}</span>
                    </div>
                    <p className="text-slate-400 font-mono text-[11px]">
                      By: <span className="text-slate-900 dark:text-white">{log.adminEmail}</span> (IP: {log.ipAddress || '127.0.0.1'})
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD ARTIFACT MODAL */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-lg w-full p-6 rounded-3xl border border-amber-500/30 bg-white dark:bg-obsidian-950 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create New Luxury Artifact
            </h3>
            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-mono block mb-1">Artifact Name</label>
                <input
                  type="text"
                  required
                  value={newProductData.name}
                  onChange={(e) => setNewProductData({ ...newProductData, name: e.target.value })}
                  placeholder="e.g. Celestial Chronograph Apex"
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">Valuation ($ USD)</label>
                  <input
                    type="number"
                    required
                    value={newProductData.price}
                    onChange={(e) => setNewProductData({ ...newProductData, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">Stock Count</label>
                  <input
                    type="number"
                    required
                    value={newProductData.stock}
                    onChange={(e) => setNewProductData({ ...newProductData, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-mono block mb-1">Category</label>
                <select
                  value={newProductData.category}
                  onChange={(e) => setNewProductData({ ...newProductData, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="chronographs">Chronographs</option>
                  <option value="leather-goods">Leather Goods</option>
                  <option value="fine-jewelry">Fine Jewelry</option>
                  <option value="audio">Audio Telemetry</option>
                  <option value="eyewear">Eyewear</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-mono block mb-1">Image Storage URL</label>
                <input
                  type="url"
                  required
                  value={newProductData.image}
                  onChange={(e) => setNewProductData({ ...newProductData, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 font-mono block mb-1">Provenance & Description</label>
                <textarea
                  rows={3}
                  required
                  value={newProductData.description}
                  onChange={(e) => setNewProductData({ ...newProductData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowAddProductModal(false)}>
                  Cancel
                </Button>
                <Button variant="gold" size="sm" type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Logging in Catalog...' : 'Publish Artifact'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
