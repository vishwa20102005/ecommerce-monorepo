import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
  TrendingUp,
  Cpu,
  Star,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import { ThreeHeroScene } from '../components/ui/ThreeHeroScene.js';
import { ProductCard } from '../components/product/ProductCard.js';
import { CategoryCard } from '../components/product/CategoryCard.js';
import { ProductGridSkeleton } from '../components/ui/LoadingSkeleton.js';
import { useCategories, useProducts } from '../api/products.js';

export const HomePage: React.FC = () => {
  // Flash deal countdown timer
  const [timeLeft, setTimeLeft] = useState({ hours: 35, minutes: 42, seconds: 18 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch real data from backend APIs
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories();
  const {
    data: featuredData,
    isLoading: featuredLoading,
    isError: featuredError,
    refetch: refetchFeatured,
  } = useProducts({ featured: true, limit: 4 });

  const {
    data: flashData,
    isLoading: flashLoading,
  } = useProducts({ flashDeal: true, limit: 3 });

  const {
    data: trendingData,
    isLoading: trendingLoading,
  } = useProducts({ trending: true, limit: 4 });

  const {
    data: studioData,
    isLoading: studioLoading,
  } = useProducts({ limit: 4, sortBy: 'rating' });

  const categories = categoriesData || [];
  const featuredProducts = featuredData?.products || [];
  const flashDeals = flashData?.products || [];
  const trendingProducts = trendingData?.products || [];
  const recommendedProducts = studioData?.products || [];

  return (
    <div className="space-y-24 pb-24">
      {/* 1. Hero Section with Interactive 3D Canvas */}
      <section className="relative pt-6 pb-12 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6 z-10"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Autumn Haute Technology Release &bull; Series VII</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Pure Metallurgy.{' '}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300">
                Quantum Precision.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              An uncompromising convergence of bespoke industrial engineering, surgical-grade
              titanium, and neural computing designed for discerning visionaries.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/products">
                <Button
                  variant="gold"
                  size="lg"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Explore Artifacts
                </Button>
              </Link>
              <Link to="/products?category=cybernetic-wearables">
                <Button variant="outline" size="lg">
                  View Lookbook
                </Button>
              </Link>
            </div>

            {/* Quick Metrics */}
            <div className="pt-6 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 gap-6">
              <div>
                <span className="block text-2xl font-bold font-mono text-slate-900 dark:text-white">
                  0.05%
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Planar THD Tolerance
                </span>
              </div>
              <div>
                <span className="block text-2xl font-bold font-mono text-slate-900 dark:text-white">
                  Grade 5
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Forged Titanium
                </span>
              </div>
              <div>
                <span className="block text-2xl font-bold font-mono text-slate-900 dark:text-white">
                  Lifetime
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Atelier Guarantee
                </span>
              </div>
            </div>
          </motion.div>

          {/* Right: 3D Interactive Scene */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-6 relative flex items-center justify-center"
          >
            <div className="w-full max-w-lg">
              <ThreeHeroScene />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Popular Categories Section */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
              Curated Domains
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Architectural Collections
            </h2>
          </div>
          <Link
            to="/products"
            className="text-xs uppercase font-bold tracking-wider text-slate-500 hover:text-amber-500 flex items-center gap-1.5 transition"
          >
            View All Domains <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-3xl bg-slate-200 dark:bg-obsidian-900" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.slice(0, 3).map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Flash Deals Section with Countdown */}
      <section className="relative rounded-3xl overflow-hidden border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-slate-900/50 to-obsidian-950 p-8 sm:p-12 shadow-glow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-10 pb-8 border-b border-amber-500/20">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500 text-slate-950">
              <Zap className="w-3.5 h-3.5 fill-current" /> Limited Atelier Allocation
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Private Release Flash Window
            </h2>
            <p className="text-sm text-slate-300 max-w-lg">
              Priority consignment slots for select titanium and planar acoustic pieces. Prices reset upon expiration.
            </p>
          </div>

          {/* Countdown Clock */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center bg-slate-950/80 border border-amber-500/30 px-4 py-2.5 rounded-2xl min-w-[70px]">
              <span className="text-2xl font-bold font-mono text-amber-400">
                {String(timeLeft.hours).padStart(2, '0')}
              </span>
              <span className="text-[10px] uppercase font-mono text-slate-400">Hours</span>
            </div>
            <span className="text-xl font-bold text-amber-400/60">:</span>
            <div className="flex flex-col items-center bg-slate-950/80 border border-amber-500/30 px-4 py-2.5 rounded-2xl min-w-[70px]">
              <span className="text-2xl font-bold font-mono text-amber-400">
                {String(timeLeft.minutes).padStart(2, '0')}
              </span>
              <span className="text-[10px] uppercase font-mono text-slate-400">Minutes</span>
            </div>
            <span className="text-xl font-bold text-amber-400/60">:</span>
            <div className="flex flex-col items-center bg-slate-950/80 border border-amber-500/30 px-4 py-2.5 rounded-2xl min-w-[70px]">
              <span className="text-2xl font-bold font-mono text-amber-400">
                {String(timeLeft.seconds).padStart(2, '0')}
              </span>
              <span className="text-[10px] uppercase font-mono text-slate-400">Seconds</span>
            </div>
          </div>
        </div>

        {/* Flash Products Grid */}
        {flashLoading ? (
          <ProductGridSkeleton count={3} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {flashDeals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Featured Products Section */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
              Signature Collection
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Featured Flagships
            </h2>
          </div>
          <Link
            to="/products"
            className="text-xs uppercase font-bold tracking-wider text-slate-500 hover:text-amber-500 flex items-center gap-1.5 transition"
          >
            Browse Full Vault <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {featuredLoading ? (
          <ProductGridSkeleton count={4} />
        ) : featuredError ? (
          <div className="p-8 rounded-3xl border border-rose-500/20 bg-rose-500/5 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-500">Unable to load signature artifacts</p>
            <Button variant="outline" size="sm" onClick={() => refetchFeatured()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Retry Connection
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Editorial Brand Showcase */}
      <section className="relative rounded-3xl overflow-hidden bg-slate-900 text-white p-8 sm:p-14 border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-2xl space-y-6 relative z-10">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-400">
            The Atelier Manifesto
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Designed for those who view technology as sculptural art.
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            In an era of disposable electronics, New Kart champions enduring metallurgy, modular repairability, and acoustic honesty. Every circuit is encased in aerospace alloys, hand-finished by master jewelers and calibrated in sterile cleanrooms.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <Cpu className="w-5 h-5 text-amber-400 mb-2" />
              <h4 className="text-sm font-bold">Discrete Circuits</h4>
              <p className="text-xs text-slate-400 mt-1">Zero compromise on component purity.</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <Shield className="w-5 h-5 text-cyan-400 mb-2" />
              <h4 className="text-sm font-bold">Heirloom Grade</h4>
              <p className="text-xs text-slate-400 mt-1">Engineered to outlast modern obsolescence.</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <Star className="w-5 h-5 text-emerald-400 mb-2" />
              <h4 className="text-sm font-bold">Direct Atelier</h4>
              <p className="text-xs text-slate-400 mt-1">Numbered limited runs with private keys.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Trending Now */}
      <section className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-500 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> High Velocity
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Trending Artifacts
            </h2>
          </div>
        </div>

        {trendingLoading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 7. Recommended Products */}
      <section className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
              Personalized Curation
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Recommended For Your Studio
            </h2>
          </div>
        </div>

        {studioLoading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
