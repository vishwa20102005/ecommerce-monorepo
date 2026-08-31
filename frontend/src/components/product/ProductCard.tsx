import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Eye, Star } from 'lucide-react';
import { Product } from '../../types/product.js';
import { useAppStore } from '../../store/useAppStore.js';

export interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { toggleWishlist, isInWishlist, addToCart, setQuickViewProduct } = useAppStore();
  const isWishlisted = isInWishlist(product.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3 }}
      className="group relative rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md p-4 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-xl dark:hover:shadow-glow-sm transition-all duration-300"
    >
      {/* Top Badges & Actions */}
      <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-obsidian-850">
        <Link to={`/products/${product.id}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-700 ease-out"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.isFlashDeal && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-slate-950 shadow-md">
              Flash Deal
            </span>
          )}
          {product.discountPercentage > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-900/80 text-white dark:bg-white/90 dark:text-slate-900 backdrop-blur-md">
              -{product.discountPercentage}%
            </span>
          )}
        </div>

        {/* Floating Actions (Wishlist & Quick View) */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={() => toggleWishlist(product)}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
              isWishlisted
                ? 'bg-rose-500 text-white border-rose-400 shadow-md'
                : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 border-white/20 hover:text-rose-500'
            }`}
            aria-label="Save to Wishlist"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={() => setQuickViewProduct(product)}
            className="w-9 h-9 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 border border-white/20 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-white dark:hover:bg-slate-800"
            aria-label="Quick View"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Information */}
      <div className="mt-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
            <span>{product.category}</span>
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{product.rating.toFixed(1)}</span>
            </div>
          </div>

          <Link to={`/products/${product.id}`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-amber-500 transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
            {product.tagline}
          </p>
        </div>

        {/* Bottom: Price & Quick Add Button */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
          <div>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              ${product.price.toLocaleString()}
            </span>
            {product.originalPrice > product.price && (
              <span className="ml-2 text-xs text-slate-400 line-through">
                ${product.originalPrice.toLocaleString()}
              </span>
            )}
          </div>

          <button
            onClick={() => addToCart(product, 1)}
            className="w-9 h-9 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:bg-amber-500 dark:hover:bg-amber-400 hover:text-slate-950 transition-colors flex items-center justify-center shadow-sm"
            aria-label="Add to cart"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
