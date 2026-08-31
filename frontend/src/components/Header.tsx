import React from 'react';
import { Layers, ShieldCheck, Activity, Terminal } from 'lucide-react';
import { useHealthCheck } from '../api/health.js';

export const Header: React.FC = () => {
  const { data: health, isLoading, isError } = useHealthCheck();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Layers className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-emerald-400">
                New Kart
              </span>
              <span className="ml-2 text-xs uppercase px-2 py-0.5 rounded-full font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Platform v1.0
              </span>
            </div>
          </div>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-400">
            <span className="text-emerald-400 flex items-center gap-1.5 cursor-pointer">
              <Activity className="w-4 h-4" /> System Health
            </span>
            <span className="hover:text-slate-200 cursor-pointer flex items-center gap-1.5">
              <Terminal className="w-4 h-4" /> Monorepo Specs
            </span>
            <span className="hover:text-slate-200 cursor-pointer flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Architecture
            </span>
          </nav>

          {/* Right Status Badge */}
          <div className="flex items-center space-x-3">
            {isLoading ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
                Checking Backend...
              </span>
            ) : isError ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <span className="w-2 h-2 mr-2 rounded-full bg-rose-500"></span>
                Backend Offline
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-2 h-2 mr-2 rounded-full bg-emerald-400 animate-ping"></span>
                Backend Online ({health?.data.status})
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
