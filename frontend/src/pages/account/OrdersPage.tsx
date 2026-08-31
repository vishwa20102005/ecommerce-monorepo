import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Clock, ExternalLink } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { useOrdersQuery, OrderStatus } from '../../api/orders.js';

const STATUS_BADGES: Record<OrderStatus, { label: string; color: string }> = {
  ORDER_PLACED: {
    label: 'Order Placed',
    color: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  },
  PAYMENT_CONFIRMED: {
    label: 'Payment Confirmed',
    color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  },
  PROCESSING: {
    label: 'Atelier Processing',
    color: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  },
  PACKED: {
    label: 'Hermetically Packed',
    color: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  },
  SHIPPED: {
    label: 'Diplomatic Courier Dispatched',
    color: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Handover',
    color: 'text-amber-500 bg-amber-500/15 border-amber-500/30',
  },
  DELIVERED: {
    label: 'Delivered & Custody Transferred',
    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  },
  CANCELLED: {
    label: 'Consignment Cancelled',
    color: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
  },
  RETURN_REQUESTED: {
    label: 'Return Requested',
    color: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  },
  RETURNED: {
    label: 'Vault Return Complete',
    color: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
  },
  REFUNDED: {
    label: 'Settlement Refunded',
    color: 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
  },
};

export const OrdersPage: React.FC = () => {
  const { data: orders = [], isLoading } = useOrdersQuery();

  if (isLoading) {
    return (
      <div className="py-24 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-slate-400">RETRIEVING PATRON CONSIGNMENT LEDGER...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24 max-w-4xl mx-auto">
      <div className="pt-4 border-b border-slate-200 dark:border-white/10 pb-6 flex items-baseline justify-between">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
            Patron Vault History
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Consignment Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Official immutable transaction history and live courier telemetry.
          </p>
        </div>
        <Link to="/products">
          <Button variant="outline" size="sm">
            Acquire More Artifacts
          </Button>
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 rounded-3xl border border-dashed border-slate-200 dark:border-white/10 bg-white/40 dark:bg-obsidian-900/30 text-center space-y-4 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            No Consignments Placed
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your patron ledger has no recorded artifact acquisitions. Explore the curated catalog to
            place your first private consignment.
          </p>
          <Link to="/products">
            <Button variant="gold" size="sm">
              Explore Atelier
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const badge = STATUS_BADGES[order.orderStatus] || {
              label: order.orderStatus,
              color: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
            };

            const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div
                key={order.orderReference}
                className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-6 shadow-sm hover:border-amber-500/40 transition-all"
              >
                {/* Order Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/5 text-xs">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div>
                      <span className="text-slate-400 font-mono">Consignment Ref:</span>
                      <span className="font-mono font-bold text-amber-500 ml-2">
                        {order.orderReference}
                      </span>
                    </div>
                    <span className="text-slate-300 dark:text-slate-700">&bull;</span>
                    <span className="text-slate-400 flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3" />
                      {orderDate}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full font-mono text-[11px] font-semibold border ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                {/* Items in Order */}
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover bg-slate-800"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.name}
                          </h4>
                          {item.selectedColor && (
                            <p className="text-xs text-slate-400">Finish: {item.selectedColor}</p>
                          )}
                          <p className="text-xs text-slate-500 font-mono mt-0.5">
                            Qty: {item.quantity} &bull; ${item.unitPrice.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                        ${(item.unitPrice * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bottom Total & Actions */}
                <div className="pt-4 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs">
                    <span className="text-slate-400">Total Settled:</span>
                    <span className="font-mono font-extrabold text-lg text-amber-500 ml-2">
                      ${order.total.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-400 ml-2 font-mono">
                      ({order.shippingOption === 'express' ? 'Air Charter' : 'White Glove'})
                    </span>
                  </div>

                  <div className="flex gap-3 w-full sm:w-auto justify-end">
                    <Link
                      to={`/orders/${encodeURIComponent(order.orderReference)}`}
                      className="w-full sm:w-auto"
                    >
                      <Button
                        variant="gold"
                        size="sm"
                        className="w-full sm:w-auto"
                        rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      >
                        Live Telemetry Tracking
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
