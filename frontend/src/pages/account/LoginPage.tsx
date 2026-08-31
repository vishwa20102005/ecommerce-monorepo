import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Lock, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { useAppStore } from '../../store/useAppStore.js';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAppStore();
  const [email, setEmail] = useState('collector@auranoir.luxury');
  const [password, setPassword] = useState('••••••••••••');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Patron authenticated successfully');
    navigate('/account/profile');
  };

  return (
    <div className="py-12 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 sm:p-10 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-obsidian-900/80 backdrop-blur-xl shadow-2xl space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 p-[1.5px] mx-auto shadow-glow-sm flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Atelier Access
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sign in with your private credentials to access reservations and orders.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-slate-400">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 w-4 h-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label className="font-mono uppercase text-slate-400">Security Key / Password</label>
              <span className="text-amber-500 hover:underline cursor-pointer">Recover</span>
            </div>
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 w-4 h-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>

          <Button variant="gold" size="lg" className="w-full" type="submit">
            Enter Atelier
          </Button>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-white/5 text-center text-xs text-slate-500">
          Not yet enrolled in the private circle?{' '}
          <Link to="/register" className="text-amber-500 font-bold hover:underline">
            Request Key
          </Link>
        </div>
      </motion.div>
    </div>
  );
};
