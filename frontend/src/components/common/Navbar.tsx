import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  Heart,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  User,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.js';
import { useProducts } from '../../api/products.js';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    getCartCount,
    wishlist,
    searchOpen,
    setSearchOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useAppStore();

  const [searchTerm, setSearchTerm] = useState('');

  const cartCount = getCartCount();
  const wishlistCount = wishlist.length;

  const { data: searchData } = useProducts({
    search: searchTerm.trim() ? searchTerm.trim() : undefined,
    limit: 4,
  });

  const searchResults = searchTerm.trim() ? searchData?.products || [] : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchOpen(false);
      setSearchTerm('');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-obsidian-950/80 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Left: Brand Logo & Identity */}
            <div className="flex items-center space-x-6">
              <Link to="/" className="flex items-center space-x-3 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 via-amber-500 to-yellow-600 p-[1.5px] shadow-glow-sm transition-transform duration-300 group-hover:scale-105">
                  <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                  </div>
                </div>
                <div>
                  <span className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-slate-800 to-amber-700 dark:from-white dark:via-slate-100 dark:to-amber-300 font-sans">
                    New Kart
                  </span>
                  <span className="block text-[9px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-mono">
                    Haute Technology
                  </span>
                </div>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden lg:flex items-center space-x-6 text-sm font-medium text-slate-600 dark:text-slate-300">
                <Link
                  to="/products"
                  className="hover:text-amber-500 dark:hover:text-amber-300 transition-colors"
                >
                  Collections
                </Link>
                <Link
                  to="/products?category=cybernetic-wearables"
                  className="hover:text-amber-500 dark:hover:text-amber-300 transition-colors"
                >
                  Wearables
                </Link>
                <Link
                  to="/products?category=acoustic-precision"
                  className="hover:text-amber-500 dark:hover:text-amber-300 transition-colors"
                >
                  Acoustics
                </Link>
                <Link
                  to="/products?category=spatial-computing"
                  className="hover:text-amber-500 dark:hover:text-amber-300 transition-colors"
                >
                  Spatial
                </Link>
              </nav>
            </div>

            {/* Right: Actions (Search, Theme, Wishlist, Cart, Account) */}
            <div className="flex items-center space-x-2 sm:space-x-4">
              {/* Search Trigger Button */}
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
                aria-label="Search catalog"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5 text-amber-400" />
                ) : (
                  <Moon className="w-5 h-5 text-slate-700" />
                )}
              </button>

              {/* Account Dropdown / Link */}
              <Link
                to="/account/profile"
                className="hidden sm:flex p-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
                aria-label="User Account"
              >
                <User className="w-5 h-5" />
              </Link>

              {/* Wishlist Link with Badge */}
              <Link
                to="/wishlist"
                className="relative p-2.5 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center animate-scale-in">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart Link with Live Count */}
              <Link
                to="/cart"
                className="relative p-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition flex items-center gap-2 px-3.5 shadow-sm"
                aria-label="Shopping Cart"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="text-xs font-bold font-mono">{cartCount}</span>
              </Link>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition"
                aria-label="Open navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-6 space-y-4 shadow-xl"
            >
              <nav className="flex flex-col space-y-3 text-base font-medium">
                <Link
                  to="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-slate-800 dark:text-slate-200 hover:text-amber-500"
                >
                  All Collections
                </Link>
                <Link
                  to="/products?category=cybernetic-wearables"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-slate-800 dark:text-slate-200 hover:text-amber-500"
                >
                  Cybernetic Wearables
                </Link>
                <Link
                  to="/products?category=acoustic-precision"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-slate-800 dark:text-slate-200 hover:text-amber-500"
                >
                  Acoustic Precision
                </Link>
                <Link
                  to="/products?category=spatial-computing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-slate-800 dark:text-slate-200 hover:text-amber-500"
                >
                  Spatial Computing
                </Link>
                <Link
                  to="/products?category=atmospheric-lighting"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-slate-800 dark:text-slate-200 hover:text-amber-500"
                >
                  Atmospheric Lighting
                </Link>
              </nav>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <Link
                  to="/account/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  <User className="w-4 h-4" /> Account & Orders
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs uppercase font-bold text-amber-500"
                >
                  Sign In
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Global Interactive Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden z-10 p-5 space-y-4"
            >
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="absolute left-4 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search haute technology, wearables, optics..."
                  autoFocus
                  className="w-full pl-12 pr-10 py-3.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              {/* Instant Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs uppercase font-mono text-slate-400 px-2">
                    Direct Product Matches
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResults.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => {
                          navigate(`/products/${product.id}`);
                          setSearchOpen(false);
                          setSearchTerm('');
                        }}
                        className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-12 h-12 object-cover rounded-lg"
                          />
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {product.category}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            ${product.price}
                          </span>
                          <span className="block text-[11px] text-amber-500 flex items-center justify-end gap-1">
                            View <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
