import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Package,
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowLeft,
  ExternalLink,
  Radio,
  Play,
  Check,
} from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import {
  useOrderDetailQuery,
  useSimulateStepMutation,
  OrderStatus,
  TrackingEvent,
} from '../api/orders.js';
import { getSocket, joinOrderRoom, leaveOrderRoom } from '../api/socket.js';
import { useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '../store/useAppStore.js';

// The 7 canonical progression stages required
const TIMELINE_STAGES: { status: OrderStatus; label: string; icon: React.ElementType }[] = [
  { status: 'ORDER_PLACED', label: 'Order Placed', icon: Clock },
  { status: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed', icon: CreditCard },
  { status: 'PROCESSING', label: 'Processing', icon: Package },
  { status: 'PACKED', label: 'Packed', icon: Package },
  { status: 'SHIPPED', label: 'Shipped', icon: Truck },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { status: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
];

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useAppStore();

  const orderId = id ? decodeURIComponent(id) : '';
  const { data: order, isLoading, error } = useOrderDetailQuery(orderId);
  const simulateMutation = useSimulateStepMutation();

  const [lastSocketPing, setLastSocketPing] = useState<string | null>(null);

  // Subscribe to real-time Socket.IO updates for this specific order room
  useEffect(() => {
    if (!orderId) return;

    joinOrderRoom(orderId);
    if (order?.orderReference && order.orderReference !== orderId) {
      joinOrderRoom(order.orderReference);
    }

    const socket = getSocket();

    const handleTrackingUpdate = (payload: {
      orderId: string;
      status: OrderStatus;
      event: TrackingEvent;
    }) => {
      console.log('[WebSocket] Live order tracking update received:', payload);
      setLastSocketPing(new Date().toLocaleTimeString());

      queryClient.setQueryData(['order', orderId], (prev: unknown) => {
        if (!prev) return prev;
        const current = prev as { trackingHistory?: TrackingEvent[]; orderStatus?: OrderStatus };
        return {
          ...current,
          orderStatus: payload.status,
          trackingHistory: [...(current.trackingHistory || []), payload.event],
        };
      });

      showToast(`Telemetry Update: ${payload.event.title}`);
    };

    socket.on('order:tracking:updated', handleTrackingUpdate);

    return () => {
      socket.off('order:tracking:updated', handleTrackingUpdate);
      leaveOrderRoom(orderId);
      if (order?.orderReference && order.orderReference !== orderId) {
        leaveOrderRoom(order.orderReference);
      }
    };
  }, [orderId, order?.orderReference, queryClient, showToast]);

  const handleSimulateNextStep = async () => {
    if (!order) return;
    try {
      await simulateMutation.mutateAsync(order.orderReference);
      showToast('Advancing courier progression milestone in simulated mode...');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Failed to advance simulation step');
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-slate-400">CONNECTING TO SECURE TELEMETRY BEACON...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="py-24 max-w-md mx-auto text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Consignment Not Found</h2>
        <p className="text-xs text-slate-400">
          The requested consignment reference could not be located in the vault registry.
        </p>
        <Link to="/account/orders">
          <Button variant="outline" size="sm">
            Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  // Calculate timeline milestone indices
  const currentStageIndex = TIMELINE_STAGES.findIndex((s) => s.status === order.orderStatus);

  return (
    <div className="space-y-10 pb-24 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="pt-2 border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-500 transition font-mono mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Consignment Ledger
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Tracking: {order.orderReference}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Radio className="w-3 h-3 animate-pulse" /> Live Telemetry
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Placed on {new Date(order.createdAt).toLocaleDateString()} &bull; Total Settled:{' '}
            <span className="font-mono text-amber-500 font-bold">${order.total.toLocaleString()}</span>
          </p>
        </div>

        {lastSocketPing && (
          <div className="text-right text-[11px] font-mono text-slate-400">
            <span>Last Telemetry Sync: </span>
            <span className="text-emerald-400 font-bold">{lastSocketPing}</span>
          </div>
        )}
      </div>

      {/* DEVELOPMENT TEST MODE SIMULATOR BANNER */}
      <div className="p-5 rounded-3xl border border-amber-500/30 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-amber-500 text-slate-950 font-bold">
              Development Test Mode
            </span>
            <h4 className="font-bold text-slate-900 dark:text-white">
              Real-Time Courier Progression Simulator
            </h4>
          </div>
          <p className="text-slate-400">
            Advance the order through the 7 canonical tracking stages. Open this page in another
            browser window or tab to watch the timeline transition in real time via WebSocket.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <Button
            variant="gold"
            size="sm"
            onClick={handleSimulateNextStep}
            disabled={simulateMutation.isPending}
            rightIcon={<Play className="w-3.5 h-3.5 fill-current" />}
          >
            {simulateMutation.isPending ? 'Broadcasting...' : 'Advance Next Milestone'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(window.location.href, '_blank')}
            rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
          >
            New Tab
          </Button>
        </div>
      </div>

      {/* VISUAL TRACKING TIMELINE */}
      <div className="p-8 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md shadow-sm space-y-8">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Visual Courier Timeline
            </h3>
            <p className="text-xs text-slate-400">
              High-precision custody chain from vault allocation to private residential delivery.
            </p>
          </div>
          <span className="font-mono text-xs text-amber-500 font-semibold uppercase">
            Protocol: {order.shippingOption} courier
          </span>
        </div>

        {/* Stepper Progress Bar (Desktop horizontal, mobile vertical) */}
        <div className="relative">
          {/* Horizontal stepper for medium+ screens */}
          <div className="hidden md:grid md:grid-cols-7 gap-2 relative">
            {TIMELINE_STAGES.map((stage, idx) => {
              const isPast = currentStageIndex > idx;
              const isCurrent = currentStageIndex === idx;

              const Icon = stage.icon;

              return (
                <div key={stage.status} className="flex flex-col items-center text-center relative z-10">
                  {/* Step Circle */}
                  <motion.div
                    animate={
                      isCurrent
                        ? { scale: [1, 1.1, 1], boxShadow: '0 0 20px rgba(245, 158, 11, 0.4)' }
                        : { scale: 1 }
                    }
                    transition={{ repeat: isCurrent ? Infinity : 0, duration: 2 }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isPast
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-sm'
                        : isCurrent
                        ? 'bg-amber-500 border-amber-500 text-slate-950 ring-4 ring-amber-500/20'
                        : 'bg-white dark:bg-obsidian-950 border-slate-200 dark:border-slate-800 text-slate-400'
                    }`}
                  >
                    {isPast ? (
                      <Check className="w-5 h-5 stroke-[3]" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </motion.div>

                  {/* Step Label */}
                  <span
                    className={`text-[11px] font-bold mt-2 leading-tight ${
                      isPast
                        ? 'text-emerald-400'
                        : isCurrent
                        ? 'text-amber-500'
                        : 'text-slate-400'
                    }`}
                  >
                    {stage.label}
                  </span>

                  {isCurrent && (
                    <span className="mt-1 px-2 py-0.5 rounded text-[9px] font-mono uppercase bg-amber-500/10 text-amber-400 font-bold border border-amber-500/20">
                      In Progress
                    </span>
                  )}
                </div>
              );
            })}

            {/* Connecting Bar */}
            <div className="absolute top-5 left-[7%] right-[7%] h-[2px] bg-slate-200 dark:bg-slate-800 z-0" />
            <div
              className="absolute top-5 left-[7%] h-[2px] bg-amber-500 transition-all duration-700 z-0"
              style={{
                width: `${Math.max(0, (Math.min(currentStageIndex, 6) / 6) * 86)}%`,
              }}
            />
          </div>

          {/* Vertical Stepper for Mobile */}
          <div className="md:hidden space-y-6 relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 pl-6">
            {TIMELINE_STAGES.map((stage, idx) => {
              const isPast = currentStageIndex > idx;
              const isCurrent = currentStageIndex === idx;
              const Icon = stage.icon;

              return (
                <div key={stage.status} className="relative">
                  <div
                    className={`absolute -left-[35px] top-0 w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                      isPast
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                        : isCurrent
                        ? 'bg-amber-500 border-amber-500 text-slate-950 ring-4 ring-amber-500/20'
                        : 'bg-white dark:bg-obsidian-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {isPast ? <Check className="w-4 h-4 stroke-[3]" /> : <Icon className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <h4
                      className={`text-sm font-bold ${
                        isCurrent ? 'text-amber-500' : isPast ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {stage.label}
                    </h4>
                    {isCurrent && (
                      <span className="text-[10px] font-mono text-amber-400 uppercase">
                        Current Milestone
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Tracking Event Log */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/10 space-y-4">
          <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400">
            Telemetry Milestones Log ({order.trackingHistory?.length || 0})
          </h4>

          <div className="space-y-3">
            {order.trackingHistory
              ?.slice()
              .reverse()
              .map((evt, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">
                        {evt.title}
                      </span>
                      {evt.isSimulated && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                          Simulated Telemetry
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400">{evt.description}</p>
                    {evt.location && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono pt-0.5">
                        <MapPin className="w-3 h-3 text-amber-500" />
                        <span>{evt.location}</span>
                      </p>
                    )}
                  </div>

                  <div className="text-right sm:flex-shrink-0 text-[11px] font-mono text-slate-400">
                    <Clock className="w-3 h-3 inline mr-1" />
                    {new Date(evt.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Consignment Contents & Destination Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Artifacts list */}
        <div className="lg:col-span-8 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-3">
            Consignment Manifest ({order.items.length})
          </h3>

          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover bg-slate-800"
                  />
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{item.name}</h4>
                    {item.selectedColor && (
                      <p className="text-slate-400 text-[11px]">Finish: {item.selectedColor}</p>
                    )}
                    <p className="text-slate-400 font-mono text-[11px]">
                      Qty: {item.quantity} &bull; ${item.unitPrice.toLocaleString()} each
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                  ${(item.unitPrice * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Destination & Payment Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 space-y-4 text-xs">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider border-b border-slate-200 dark:border-white/10 pb-2">
              Consignee & Protocol
            </h4>

            <div className="space-y-1">
              <span className="text-slate-400 font-mono block">Recipient:</span>
              <p className="font-bold text-slate-900 dark:text-white">
                {order.shippingAddress.fullName}
              </p>
              <p className="text-slate-400">
                {order.shippingAddress.streetAddress}
                {order.shippingAddress.aptSuite && `, ${order.shippingAddress.aptSuite}`}
              </p>
              <p className="text-slate-400">
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p className="text-slate-400 font-mono text-[11px]">{order.shippingAddress.country}</p>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/5 space-y-1">
              <span className="text-slate-400 font-mono block">Settlement Rail:</span>
              <p className="font-bold text-emerald-400 uppercase font-mono">
                {order.paymentStatus} (Razorpay)
              </p>
              {order.razorpayPaymentId && (
                <p className="text-[11px] font-mono text-slate-400">
                  ID: {order.razorpayPaymentId}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/5 space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span>${order.subtotal.toLocaleString()}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-amber-500">
                  <span>Privilege Voucher:</span>
                  <span>-${order.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>VAT / Tariffs (8%):</span>
                <span>${order.tax.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Courier:</span>
                <span>{order.shippingFee === 0 ? 'Complimentary' : `$${order.shippingFee}`}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-white/10 text-sm">
                <span>Settled Total:</span>
                <span className="text-amber-500">${order.total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
