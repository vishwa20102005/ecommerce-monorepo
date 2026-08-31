import React from 'react';
import { Link } from 'react-router-dom';
import { Key, Package, Sparkles, MapPin } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';

export const ProfilePage: React.FC = () => {
  return (
    <div className="space-y-8 pb-24 max-w-4xl mx-auto">
      {/* Header Profile Card */}
      <div className="p-8 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md flex flex-col sm:flex-row items-center gap-6 justify-between">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 p-1 flex-shrink-0 shadow-glow-sm">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-amber-400 text-2xl font-bold font-mono">
              JK
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Julian Kensington
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                VIP Tier VII
              </span>
            </div>
            <p className="text-xs text-slate-400">patron.julian@kensington-studios.com</p>
            <p className="text-[11px] text-slate-500 font-mono">Patron ID: #AURA-094182</p>
          </div>
        </div>

        <div className="flex gap-3">
          <Link to="/account/orders">
            <Button variant="gold" size="sm" leftIcon={<Package className="w-4 h-4" />}>
              Consignments
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Sign Out
            </Button>
          </Link>
        </div>
      </div>

      {/* Account Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Tier Privileges */}
        <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Patron Privileges</h3>
          <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> 24h Early Access to Releases
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Complimentary Air Courier
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Dedicated Atelier Specialist
            </li>
          </ul>
        </div>

        {/* Primary Residence Address */}
        <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Default Address</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            740 Park Avenue, Penthouse B<br />
            New York, NY 10021<br />
            United States
          </p>
          <span className="inline-block text-[11px] text-amber-500 font-semibold cursor-pointer">
            Manage Addresses &rarr;
          </span>
        </div>

        {/* Vault Key Cryptography */}
        <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Key className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Hardware Key</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            NFC Authentication Token: <span className="font-mono text-emerald-400">ONLINE</span><br />
            2-Factor Authorization: Active
          </p>
          <span className="inline-block text-[11px] text-amber-500 font-semibold cursor-pointer">
            Security Settings &rarr;
          </span>
        </div>
      </div>
    </div>
  );
};
