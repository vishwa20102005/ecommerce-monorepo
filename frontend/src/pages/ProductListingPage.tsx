import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  X,
  Star,
  Check,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Button } from '../components/ui/Button.js';
import { ProductGridSkeleton } from '../components/ui/LoadingSkeleton.js';
import { useCategories, useProducts } from '../api/products.js';

const AVAILABLE_BRANDS = [
  'AURA Atelier',
  'Verve Labs',
  'Haptic Forge',
  'LUMEN Kinetics',
  'Quantum Craft',
  'Aetheria Audio',
  'Caelum Watchmaking',
];

export const ProductListingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);

  // Local filter states
  const [selectedCategory, setSelectedCategory] = useState<string>(activeCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<number>(3000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const itemsPerPage = 9;

  // Sync category param from URL
  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  // Fetch from live backend API with all search, filter, and pagination parameters
  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
    refetch,
  } = useProducts({
    category: selectedCategory !== 'all' ? selectedCategory : undefined,
    search: searchQuery || undefined,
    brand: selectedBrand !== 'all' ? selectedBrand : undefined,
    maxPrice: priceRange < 3000 ? priceRange : undefined,
    rating: minRating > 0 ? minRating : undefined,
    inStock: inStockOnly ? true : undefined,
    sortBy,
    page: currentPage,
    limit: itemsPerPage,
  });

  const { data: categoriesData } = useCategories();
  const categories = categoriesData || [];

  const products = productsData?.products || [];
  const pagination = productsData?.pagination || {
    page: 1,
    limit: itemsPerPage,
    totalProducts: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    setCurrentPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (slug === 'all') {
      newParams.delete('category');
    } else {
      newParams.set('category', slug);
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedBrand('all');
    setPriceRange(3000);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
    setCurrentPage(1);
    setSearchParams({});
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedBrand !== 'all' ||
    priceRange < 3000 ||
    minRating > 0 ||
    inStockOnly ||
    searchQuery.length > 0;

  return (
    <div className="space-y-8 pb-20">
      {/* Header Banner */}
      <div className="pt-4 border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
            Catalog & Consignments
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            {selectedCategory === 'all'
              ? 'Complete Collection Vault'
              : categories.find((c) => c.slug === selectedCategory)?.name || 'Collection'}
          </h1>
          {searchQuery && (
            <p className="text-xs text-slate-500 mt-1">
              Search results for &ldquo;{searchQuery}&rdquo; ({pagination.totalProducts} items)
            </p>
          )}
        </div>

        {/* Top Controls: Mobile Filter Button & Sort Selector */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-sm cursor-pointer"
            >
              <option value="featured">Featured Curations</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Latest Releases</option>
              <option value="popularity">Most Popular</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Catalog Layout: Sidebar + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6 pr-4">
          <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" /> Filter Criteria
              </h3>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="text-xs text-amber-500 hover:underline font-semibold"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="space-y-3">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Categories
              </label>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                <button
                  onClick={() => handleCategorySelect('all')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition ${
                    selectedCategory === 'all'
                      ? 'bg-amber-500/10 text-amber-500 font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  All Categories ({pagination.totalProducts || 50}+)
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat.slug)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition flex items-center justify-between ${
                      selectedCategory === cat.slug
                        ? 'bg-amber-500/10 text-amber-500 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {cat.itemCount > 0 && (
                      <span className="text-[10px] text-slate-400 font-mono">{cat.itemCount}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Filter */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/5">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Atelier Brand
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                <button
                  onClick={() => setSelectedBrand('all')}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                    selectedBrand === 'all'
                      ? 'bg-amber-500/10 text-amber-500 font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  All Ateliers
                </button>
                {AVAILABLE_BRANDS.map((b) => (
                  <button
                    key={b}
                    onClick={() => setSelectedBrand(b)}
                    className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                      selectedBrand === b
                        ? 'bg-amber-500/10 text-amber-500 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Price Range Slider */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-mono uppercase tracking-wider text-slate-400">
                  Max Price
                </label>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ${priceRange.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={3000}
                step={50}
                value={priceRange}
                onChange={(e) => {
                  setPriceRange(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>$200</span>
                <span>$3,000</span>
              </div>
            </div>

            {/* Minimum Rating Filter */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/5">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Minimum Rating
              </label>
              <div className="space-y-1.5">
                {[4.8, 4.5, 4.0].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => {
                      setMinRating(minRating === rating ? 0 : rating);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-3 py-1.5 rounded-xl text-xs flex items-center justify-between transition ${
                      minRating === rating
                        ? 'bg-amber-500/10 text-amber-500 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{rating} & up</span>
                    </div>
                    {minRating === rating && <Check className="w-3.5 h-3.5 text-amber-500" />}
                  </button>
                ))}
              </div>
            </div>

            {/* In-Stock Only Toggle */}
            <div className="pt-4 border-t border-slate-200 dark:border-white/5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                In Stock Artifacts Only
              </label>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>
          </div>
        </aside>

        {/* Product Grid Area */}
        <main className="lg:col-span-9 space-y-8">
          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-mono">Active:</span>
              {selectedCategory !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Category: {selectedCategory}
                  <button onClick={() => handleCategorySelect('all')}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedBrand !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Brand: {selectedBrand}
                  <button onClick={() => setSelectedBrand('all')}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {priceRange < 3000 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Under ${priceRange}
                  <button onClick={() => setPriceRange(3000)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {minRating > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  {minRating}+ Stars
                  <button onClick={() => setMinRating(0)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {inStockOnly && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  In-Stock Only
                  <button onClick={() => setInStockOnly(false)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  &ldquo;{searchQuery}&rdquo;
                  <button
                    onClick={() => {
                      const newParams = new URLSearchParams(searchParams);
                      newParams.delete('search');
                      setSearchParams(newParams);
                    }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Grid Loading, Error, or Empty State */}
          {productsLoading ? (
            <ProductGridSkeleton count={itemsPerPage} />
          ) : productsError ? (
            <div className="p-12 rounded-3xl border border-rose-500/20 bg-rose-500/5 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Failed to Load Catalog Artifacts
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unable to establish connection with the central catalog service.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => refetch()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Retry Catalog Connection
              </Button>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<PackageSearch className="w-8 h-8 text-amber-500" />}
              title="No Artifacts Match Your Criteria"
              description="We could not find any technology pieces matching your current combination of filters. Try clearing or expanding your selection."
              actionText="Reset All Filters"
              onActionClick={handleResetFilters}
            />
          )}

          {/* Pagination Controls */}
          {!productsLoading && pagination.totalPages > 1 && (
            <div className="pt-8 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono">
                Showing page {currentPage} of {pagination.totalPages} ({pagination.totalProducts} artifacts)
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => {
                    const newPage = Math.max(1, currentPage - 1);
                    setCurrentPage(newPage);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Previous
                </Button>
                {Array.from({ length: pagination.totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setCurrentPage(i + 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition ${
                      currentPage === i + 1
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => {
                    const newPage = Math.min(pagination.totalPages, currentPage + 1);
                    setCurrentPage(newPage);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl z-10 max-h-[85vh] overflow-y-auto space-y-6"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Filter Artifacts
                </h3>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Categories */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-slate-400">Category</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleCategorySelect('all')}
                    className={`p-2.5 rounded-xl text-xs text-left border ${
                      selectedCategory === 'all'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    All Items
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleCategorySelect(c.slug)}
                      className={`p-2.5 rounded-xl text-xs text-left border ${
                        selectedCategory === c.slug
                          ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Price */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-mono uppercase">Max Price</span>
                  <span className="font-bold font-mono">${priceRange}</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={3000}
                  step={50}
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    handleResetFilters();
                    setMobileFilterOpen(false);
                  }}
                >
                  Reset
                </Button>
                <Button
                  variant="gold"
                  className="flex-1"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  Show Results ({pagination.totalProducts})
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
