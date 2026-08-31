import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Shield,
  Truck,
  RotateCcw,
  Heart,
  ShoppingBag,
  Zap,
  Check,
  ChevronRight,
  Share2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import { ProductCard } from '../components/product/ProductCard.js';
import { useAppStore } from '../store/useAppStore.js';
import { useProduct } from '../api/products.js';

export const ProductDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isInWishlist, showToast } = useAppStore();

  const { data, isLoading, isError } = useProduct(id || '');

  const product = data?.product;
  const relatedProducts = data?.relatedProducts || [];

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'description' | 'shipping' | 'reviews'>('specs');

  // Interactive Zoom State
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({});
  const [isZooming, setIsZooming] = useState(false);

  useEffect(() => {
    if (product?.colors && product.colors.length > 0) {
      setSelectedColor(product.colors[0].name);
    }
    setSelectedImageIndex(0);
  }, [product]);

  if (isLoading) {
    return (
      <div className="space-y-12 py-8 animate-pulse">
        <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 aspect-square rounded-3xl bg-slate-200 dark:bg-slate-800" />
          <div className="lg:col-span-5 space-y-6">
            <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-10 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-20 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-14 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="py-24 max-w-md mx-auto text-center space-y-6">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Artifact Unavailable
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The requested consignment piece could not be located in the atelier catalog.
          </p>
        </div>
        <Link to="/products">
          <Button variant="gold" size="md" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Return to Vault Catalog
          </Button>
        </Link>
      </div>
    );
  }

  const isWishlisted = isInWishlist(product.id);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(1.8)',
    });
  };

  const handleMouseEnter = () => setIsZooming(true);
  const handleMouseLeave = () => {
    setIsZooming(false);
    setZoomStyle({ transform: 'scale(1)', transformOrigin: 'center center' });
  };

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedColor);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, selectedColor);
    navigate('/checkout');
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Consignment link copied to clipboard');
    }
  };

  return (
    <div className="space-y-16 pb-24">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center space-x-2 text-xs font-mono text-slate-500 dark:text-slate-400 pt-2">
        <Link to="/" className="hover:text-amber-500 transition">
          Atelier
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/products" className="hover:text-amber-500 transition">
          Vault
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          to={`/products?category=${product.categorySlug}`}
          className="hover:text-amber-500 transition"
        >
          {product.category}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-900 dark:text-white font-bold truncate max-w-[200px]">
          {product.name}
        </span>
      </nav>

      {/* Main Product Showcase: Dual Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Column: Image Gallery & Zoom */}
        <div className="lg:col-span-7 space-y-4">
          {/* Active Zoomable Stage */}
          <div
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="relative w-full aspect-square rounded-3xl overflow-hidden bg-slate-100 dark:bg-obsidian-900 border border-slate-200/80 dark:border-white/10 shadow-lg cursor-crosshair select-none"
          >
            <img
              src={product.images[selectedImageIndex] || product.images[0]}
              alt={product.name}
              style={zoomStyle}
              className="w-full h-full object-cover transition-transform duration-150 ease-out pointer-events-none"
            />

            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
              {product.isFlashDeal && (
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500 text-slate-950 shadow-md">
                  Flash Release
                </span>
              )}
              {product.discountPercentage > 0 && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/80 text-white dark:bg-white/90 dark:text-slate-900 backdrop-blur-md">
                  Save {product.discountPercentage}%
                </span>
              )}
            </div>

            {/* Share action */}
            <div className="absolute top-4 right-4 flex gap-2">
              <button
                onClick={handleShare}
                className="p-2.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-700 dark:text-slate-200 border border-white/20 hover:text-amber-500 transition"
                title="Share consignment"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            <div className="absolute bottom-4 right-4 text-[10px] font-mono tracking-widest text-slate-400 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full pointer-events-none">
              {isZooming ? '2.0X MAGNIFICATION' : 'HOVER TO MAGNIFY'}
            </div>
          </div>

          {/* Thumbnail Gallery Strip */}
          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {product.images.map((img: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setSelectedImageIndex(i)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                    selectedImageIndex === i
                      ? 'border-amber-500 scale-105 shadow-md'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Title, Pricing, Actions, Guarantees */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
              {product.brand} &bull; {product.category}
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              {product.name}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              {product.tagline}
            </p>

            {/* Ratings & Stock Status */}
            <div className="mt-4 flex items-center gap-4 text-xs">
              <div className="flex items-center text-amber-400 gap-1 font-bold">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-slate-900 dark:text-white">{product.rating.toFixed(1)}</span>
                <span className="text-slate-400 font-normal">
                  ({product.reviewCount} Verified Owners)
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="text-emerald-500 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Direct Stock ({product.stockCount} Allocated)
              </span>
            </div>
          </div>

          {/* Pricing Display */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-obsidian-900/80 border border-slate-200/80 dark:border-white/10 flex items-baseline justify-between">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase text-slate-400">Consignment Price</span>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  ${product.price.toLocaleString()}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-base text-slate-400 line-through">
                    ${product.originalPrice.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
            {product.discountPercentage > 0 && (
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20">
                SAVE ${product.originalPrice - product.price}
              </span>
            )}
          </div>

          {/* Color Finish Selection */}
          {product.colors && product.colors.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                Finish: <span className="text-amber-500 font-normal">{selectedColor}</span>
              </label>
              <div className="flex gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 transition ${
                      selectedColor === color.name
                        ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & CTA Buttons */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                Quantity:
              </span>
              <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition font-bold"
                >
                  -
                </button>
                <span className="px-4 py-2 text-sm font-bold font-mono text-slate-900 dark:text-white">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="gold"
                size="lg"
                className="flex-1"
                leftIcon={<ShoppingBag className="w-5 h-5" />}
                onClick={handleAddToCart}
              >
                Add to Consignment
              </Button>
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                leftIcon={<Zap className="w-5 h-5" />}
                onClick={handleBuyNow}
              >
                Buy Instantly
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => toggleWishlist(product)}
                className={isWishlisted ? 'text-rose-500 border-rose-400' : ''}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Trust Guarantees Strip */}
          <div className="grid grid-cols-3 gap-3 pt-6 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Insured White Glove Courier</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Lifetime Atelier Warranty</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>30-Day Discretionary Returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Section: Technical Specs, Narrative, Shipping, Reviews */}
      <section className="space-y-6 pt-6">
        <div className="flex items-center border-b border-slate-200 dark:border-white/10 space-x-8 text-sm font-semibold overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('specs')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'specs'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Technical Specifications
          </button>
          <button
            onClick={() => setActiveTab('description')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'description'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Design Narrative
          </button>
          <button
            onClick={() => setActiveTab('shipping')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'shipping'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Delivery & Security
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'reviews'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Patron Reviews ({product.reviewCount})
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-8 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/50 backdrop-blur-md">
          {activeTab === 'specs' && (
            <div className="space-y-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Engineered Parameters
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 text-xs"
                  >
                    <span className="font-mono text-slate-400 uppercase">{key}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'description' && (
            <div className="space-y-4 max-w-3xl">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Architectural Intent
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {product.description}
              </p>
              <div className="pt-4 space-y-2">
                <h4 className="text-xs font-mono uppercase text-amber-500">Key Highlights</h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {product.highlights.map((h: string, i: number) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-500" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="space-y-4 max-w-2xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                White Glove Delivery Protocols
              </h3>
              <p>
                Every piece is secured in a shock-resistant, climate-regulated case. Shipments are
                dispatched via bonded courier with end-to-end GPS telemetry and signature-only
                handover.
              </p>
              <p>
                Complimentary worldwide courier service applies to all consignments over $500.
                Domestic deliveries conclude within 48 hours of dispatch.
              </p>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Verified Patron Evaluations
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-amber-400">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {product.rating.toFixed(1)} out of 5
                    </span>
                    <span className="text-slate-400">based on {product.reviewCount} reviews</span>
                  </div>
                </div>
              </div>

              {/* Sample Patron Reviews */}
              <div className="space-y-4 divide-y divide-slate-100 dark:divide-white/5">
                <div className="pt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Julian K. &bull; Architecture Studio Principal
                    </span>
                    <span className="text-slate-400 font-mono">2 days ago</span>
                  </div>
                  <div className="flex text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    The metallurgical finishing is immaculate. Tolerance on the joints is tighter than
                    my luxury timepieces.
                  </p>
                </div>

                <div className="pt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Elena V. &bull; Industrial Designer
                    </span>
                    <span className="text-slate-400 font-mono">1 week ago</span>
                  </div>
                  <div className="flex text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Exceeded my acoustic expectations. The bass resonance in the open-back planar drivers
                    is sublime.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Related Products Recommendation */}
      {relatedProducts.length > 0 && (
        <section className="space-y-8 pt-8">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
                Harmonious Pairings
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
                Frequently Acquired Together
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
