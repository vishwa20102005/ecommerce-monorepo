import React from 'react';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { useWishlistQuery, useWishlistMutations } from '../api/cart.js';
import { useAppStore } from '../store/useAppStore.js';
import { Product } from '../types/product.js';
import { Link } from 'react-router-dom';

export const WishlistPage: React.FC = () => {
  const { showToast } = useAppStore();
  const { data: wishlist = [], isLoading } = useWishlistQuery();
  const { remove, moveToCart } = useWishlistMutations();

  const handleMoveAllToCart = () => {
    wishlist.forEach((item: Product) => {
      moveToCart.mutate(item.id);
    });
    showToast(`Transferred all artifacts to consignment cart`);
  };

  const handleMoveSingle = (product: Product) => {
    moveToCart.mutate(product.id, {
      onSuccess: () => {
        showToast(`Moved "${product.name}" to consignment cart`);
      },
    });
  };

  const handleRemove = (product: Product) => {
    remove.mutate(product.id, {
      onSuccess: () => {
        showToast(`Removed "${product.name}" from wishlist`);
      },
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8 py-12 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-square bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="space-y-16 pb-24">
        <EmptyState
          icon={<Heart className="w-10 h-10 text-rose-500" />}
          title="Your Wishlist Is Empty"
          description="You haven't reserved any artifacts yet. Save your favorite precision instruments, optics, or wearables here for future acquisition."
          actionText="Explore Vault Collection"
          actionHref="/products"
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <div className="pt-4 border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
            Curated Registry
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Reserved Wishlist ({wishlist.length})
          </h1>
        </div>

        <Button
          variant="gold"
          size="md"
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          onClick={handleMoveAllToCart}
        >
          Transfer All to Cart
        </Button>
      </div>

      {/* Saved Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {wishlist.map((product: Product) => (
          <motion.div
            key={product.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="group relative rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md p-4 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-xl transition-all"
          >
            {/* Thumbnail */}
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <button
                onClick={() => handleRemove(product)}
                className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/80 text-rose-500 hover:text-white hover:bg-rose-500 transition shadow-md"
                aria-label="Remove from wishlist"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Info */}
            <div className="mt-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-500">
                  {product.brand} &bull; {product.category}
                </span>
                <Link to={`/products/${product.slug || product.id}`}>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1 hover:text-amber-500 transition">
                    {product.name}
                  </h4>
                </Link>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{product.tagline}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                  ${product.price.toLocaleString()}
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<ShoppingBag className="w-3.5 h-3.5" />}
                  onClick={() => handleMoveSingle(product)}
                >
                  Move to Cart
                </Button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
