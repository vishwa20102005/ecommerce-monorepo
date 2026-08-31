import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Shield, Compass, Headphones, ArrowRight, CheckCircle2 } from 'lucide-react';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-obsidian-950 text-slate-600 dark:text-slate-400 transition-colors duration-300">
      {/* Brand Trust Signals */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-200 dark:border-white/5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 flex-shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Authenticity Certified
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Each piece comes with an immutable NFC cryptographically signed certificate of origin and lifetime warranty.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 flex-shrink-0">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                White-Glove Courier
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Complimentary insured global priority delivery with climate-controlled packaging and direct signing.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                24/7 Atelier Concierge
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Dedicated hardware specialists available around the clock for custom fittings, setup, and support.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 p-[1.5px] shadow-glow-sm">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </div>
              </div>
              <span className="text-xl font-extrabold tracking-wider text-slate-900 dark:text-white">
                New Kart
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
              Crafting the intersection of high-precision engineering and avant-garde luxury design. Modern technology elevated to heirloom craftsmanship.
            </p>

            {/* Newsletter Subscription */}
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                Join the Private Circle
              </span>
              {subscribed ? (
                <div className="flex items-center gap-2 text-emerald-500 text-xs font-medium">
                  <CheckCircle2 className="w-4 h-4" /> Welcome to New Kart. You will receive private release keys.
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex max-w-sm gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="flex-1 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 hover:opacity-90 transition"
                  >
                    Subscribe <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Links Columns */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Atelier Collections
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/products?category=cybernetic-wearables" className="hover:text-amber-500 transition">
                  Cybernetic Wearables
                </Link>
              </li>
              <li>
                <Link to="/products?category=acoustic-precision" className="hover:text-amber-500 transition">
                  Acoustic Precision
                </Link>
              </li>
              <li>
                <Link to="/products?category=spatial-computing" className="hover:text-amber-500 transition">
                  Spatial Computing
                </Link>
              </li>
              <li>
                <Link to="/products?category=atmospheric-lighting" className="hover:text-amber-500 transition">
                  Atmospheric Lighting
                </Link>
              </li>
              <li>
                <Link to="/products?category=tactile-peripherals" className="hover:text-amber-500 transition">
                  Tactile Peripherals
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Concierge
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/account/orders" className="hover:text-amber-500 transition">
                  Track Consignment
                </Link>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Bespoke Commissioning</span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Warranty & Archival Care</span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Authenticity Verification</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Legal & Carbon
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Carbon Neutral Guarantee</span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Privacy & Encryption</span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Terms of Consignment</span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-amber-500 transition">Ethics in Metallurgy</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-12 mt-12 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>&copy; {new Date().getFullYear()} New Kart Inc. All global rights reserved.</p>
          <div className="flex items-center space-x-6">
            <span className="text-slate-500">Currency: USD ($)</span>
            <span className="text-slate-500">Region: Global Edition</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
