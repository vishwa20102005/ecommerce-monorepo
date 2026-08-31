import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Tag,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { useCart, useCartMutations, CartItemResponse } from '../api/cart.js';
import { useAppStore } from '../store/useAppStore.js';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAppStore();

  const { data: cartData, isLoading, isError } = useCart();
  const { updateItem, removeItem, applyVoucher } = useCartMutations();

  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);

  const items = cartData?.items || [];
  const subtotal = cartData?.subtotal || 0;
  const discount = cartData?.discount || 0;
  const tax = cartData?.tax || 0;
  const shipping = cartData?.shipping || 0;
  const total = cartData?.total || 0;
  const voucherCode = cartData?.voucherCode;

  const handleUpdateQuantity = (item: CartItemResponse, newQty: number) => {
    if (newQty < 1) {
      removeItem.mutate(item.id, {
        onSuccess: () => showToast(`Removed "${item.name}" from consignment`),
      });
      return;
    }
    if (newQty > item.stockAvailable) {
      showToast(`Only ${item.stockAvailable} units available in vault`);
      return;
    }
    updateItem.mutate({ itemId: item.id, quantity: newQty });
  };

  const handleRemove = (item: CartItemResponse) => {
    removeItem.mutate(item.id, {
      onSuccess: () => showToast(`Removed "${item.name}" from consignment`),
    });
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    if (!promoCode.trim()) return;

    applyVoucher.mutate(promoCode.trim(), {
      onSuccess: () => {
        showToast('Privilege voucher applied: 10% Off Consignment');
        setPromoCode('');
      },
      onError: (err: Error) => {
        setPromoError(err.message || 'Invalid voucher. Try "AURA10"');
      },
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8 py-12 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
            ))}
          </div>
          <div className="lg:col-span-4 h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (isError || items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="w-10 h-10 text-amber-500" />}
        title="Your Consignment Bag is Empty"
        description="Explore the New Kart vault to select high-precision industrial artifacts, acoustic transducers, and cybernetic timepieces."
        actionText="Explore Vault Collection"
        actionHref="/products"
      />
    );
  }

  return (
    <div className="space-y-12 pb-24">
      {/* Header */}
      <div className="pt-4 border-b border-slate-200 dark:border-white/10 pb-6 flex items-baseline justify-between">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
            Order Preparation
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Shopping Consignment ({items.length} unique {items.length === 1 ? 'item' : 'items'})
          </h1>
        </div>
      </div>

      {/* Cart Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Item List */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item: CartItemResponse) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md flex flex-col sm:flex-row items-center gap-6"
            >
              {/* Product Thumbnail */}
              <Link
                to={`/products/${item.slug}`}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              {/* Title and Specs */}
              <div className="flex-1 space-y-1 text-center sm:text-left">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-500">
                  {item.category}
                </span>
                <Link to={`/products/${item.slug}`}>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white hover:text-amber-500 transition">
                    {item.name}
                  </h3>
                </Link>
                {item.selectedColor && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Finish: <span className="font-medium text-slate-300">{item.selectedColor}</span>
                  </p>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white">
                    ${item.unitPrice.toLocaleString()} each
                  </span>
                  <span className="text-[11px] text-emerald-500">
                    &bull; {item.stockAvailable} available in vault
                  </span>
                </div>
              </div>

              {/* Quantity Controls & Line Total */}
              <div className="flex items-center gap-6">
                <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                  <button
                    onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                    disabled={updateItem.isPending}
                    className="px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition text-sm font-bold disabled:opacity-50"
                  >
                    -
                  </button>
                  <span className="px-3 py-1.5 text-xs font-bold font-mono text-slate-900 dark:text-white">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                    disabled={updateItem.isPending || item.quantity >= item.stockAvailable}
                    className="px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition text-sm font-bold disabled:opacity-30"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[90px]">
                  <span className="text-base font-extrabold text-slate-900 dark:text-white font-mono">
                    ${item.subtotal.toLocaleString()}
                  </span>
                </div>

                <button
                  onClick={() => handleRemove(item)}
                  disabled={removeItem.isPending}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                  aria-label="Remove artifact"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Right: Order Summary & Checkout Action */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-4">
              Consignment Summary
            </h2>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Vault Subtotal</span>
                <span className="font-mono text-slate-900 dark:text-white font-semibold">
                  ${subtotal.toLocaleString()}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-amber-500 font-semibold">
                  <span>Privilege Voucher ({voucherCode})</span>
                  <span className="font-mono">-${discount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Estimated Import Duty & VAT (8%)</span>
                <span className="font-mono text-slate-900 dark:text-white font-semibold">
                  ${tax.toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Insured White Glove Courier</span>
                <span className="font-mono text-emerald-500 font-semibold">
                  {shipping === 0 ? 'Complimentary' : `$${shipping}`}
                </span>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex justify-between items-baseline">
                <div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white block">
                    Authoritative Total
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Includes all global tariffs
                  </span>
                </div>
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
                  ${total.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Voucher Promo Input */}
            <form onSubmit={handleApplyPromo} className="space-y-2 pt-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-500" />
                <span>Patron Voucher Code</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="e.g. AURA10"
                  className="flex-1 px-4 py-2.5 rounded-xl text-xs bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                <Button
                  variant="outline"
                  size="sm"
                  type="submit"
                  disabled={applyVoucher.isPending}
                >
                  Apply
                </Button>
              </div>
              {voucherCode ? (
                <p className="text-[11px] text-emerald-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Code {voucherCode} active (10% Off)
                </p>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Tip: Use code <strong className="text-amber-500">AURA10</strong> for 10% patron discount
                </p>
              )}
              {promoError && (
                <p className="text-[11px] text-rose-500 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {promoError}
                </p>
              )}
            </form>

            <Button
              variant="gold"
              size="lg"
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Multi-Step Checkout
            </Button>

            <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>Consignment verified & backed by New Kart guarantee</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
