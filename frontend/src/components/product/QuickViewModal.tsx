import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Star, Check, ArrowRight } from 'lucide-react';
import { Modal } from '../ui/Modal.js';
import { Button } from '../ui/Button.js';
import { useAppStore } from '../../store/useAppStore.js';

export const QuickViewModal: React.FC = () => {
  const navigate = useNavigate();
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, isInWishlist } =
    useAppStore();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  if (!quickViewProduct) return null;

  const isWishlisted = isInWishlist(quickViewProduct.id);
  const activeColor = selectedColor || quickViewProduct.colors?.[0]?.name || '';

  const handleAddToCart = () => {
    addToCart(quickViewProduct, quantity, activeColor);
    setQuickViewProduct(null);
  };

  const handleViewFullDetails = () => {
    setQuickViewProduct(null);
    navigate(`/products/${quickViewProduct.id}`);
  };

  return (
    <Modal
      isOpen={!!quickViewProduct}
      onClose={() => setQuickViewProduct(null)}
      title="Artifact Inspection"
      maxWidth="max-w-3xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Gallery */}
        <div className="space-y-4">
          <div className="w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10">
            <img
              src={quickViewProduct.images[selectedImageIndex] || quickViewProduct.images[0]}
              alt={quickViewProduct.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Thumbnails */}
          {quickViewProduct.images.length > 1 && (
            <div className="flex gap-2">
              {quickViewProduct.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImageIndex(i)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                    selectedImageIndex === i
                      ? 'border-amber-500 shadow-sm'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Controls */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-amber-500">
              {quickViewProduct.category}
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {quickViewProduct.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {quickViewProduct.tagline}
            </p>

            {/* Ratings & Stock */}
            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center text-amber-400 text-xs gap-1">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-bold text-slate-900 dark:text-white">
                  {quickViewProduct.rating.toFixed(1)}
                </span>
                <span className="text-slate-400">({quickViewProduct.reviewCount} reviews)</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="text-xs font-medium text-emerald-500 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> In Stock ({quickViewProduct.stockCount} units)
              </span>
            </div>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                ${quickViewProduct.price.toLocaleString()}
              </span>
              {quickViewProduct.originalPrice > quickViewProduct.price && (
                <span className="text-sm text-slate-400 line-through">
                  ${quickViewProduct.originalPrice.toLocaleString()}
                </span>
              )}
              {quickViewProduct.discountPercentage > 0 && (
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Save {quickViewProduct.discountPercentage}%
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-4 line-clamp-3">
              {quickViewProduct.description}
            </p>

            {/* Color Swatches */}
            {quickViewProduct.colors && quickViewProduct.colors.length > 0 && (
              <div className="mt-5 space-y-2">
                <label className="text-xs font-semibold text-slate-900 dark:text-white">
                  Material Finish: <span className="text-amber-500 font-normal">{activeColor}</span>
                </label>
                <div className="flex gap-2">
                  {quickViewProduct.colors.map((c) => (
                    <button
                      key={c.name}
                      onClick={() => setSelectedColor(c.name)}
                      className={`w-8 h-8 rounded-full border-2 transition relative flex items-center justify-center ${
                        activeColor === c.name ? 'border-amber-500 scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    >
                      {activeColor === c.name && (
                        <Check className="w-3.5 h-3.5 text-white mix-blend-difference" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="mt-5 flex items-center gap-4">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">Quantity:</span>
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-850">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 text-sm hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  -
                </button>
                <span className="px-4 py-1.5 text-xs font-bold font-mono">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-1.5 text-sm hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex gap-3">
              <Button
                variant="gold"
                className="flex-1"
                leftIcon={<ShoppingBag className="w-4 h-4" />}
                onClick={handleAddToCart}
              >
                Add to Consignment
              </Button>
              <Button
                variant="outline"
                onClick={() => toggleWishlist(quickViewProduct)}
                className={isWishlisted ? 'text-rose-500 border-rose-400' : ''}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </Button>
            </div>

            <button
              onClick={handleViewFullDetails}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-amber-500 flex items-center justify-center gap-1.5 py-1"
            >
              View Full Architectural Specifications <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
