import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, KeyRound } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { apiClient } from '../../api/client.js';
import { useAppStore } from '../../store/useAppStore.js';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useAppStore();

  const [email, setEmail] = useState('admin@auranoir.luxury');
  const [password, setPassword] = useState('AuraAdmin#2026');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const { token, user } = res.data.data;

      if (user.role !== 'ADMIN') {
        setErrorMessage('This account lacks administrator privileges.');
        setIsLoading(false);
        return;
      }

      localStorage.setItem('aura_auth_token', token);
      localStorage.setItem('aura_auth_user', JSON.stringify(user));

      showToast(`Welcome, Concierge Executive ${user.name}`);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMessage(msg || 'Invalid administrator credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillAdminCredentials = () => {
    setEmail('admin@auranoir.luxury');
    setPassword('AuraAdmin#2026');
    setErrorMessage(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full p-8 rounded-3xl border border-amber-500/30 bg-white/70 dark:bg-obsidian-900/80 backdrop-blur-2xl shadow-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 mx-auto shadow-glow-sm">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-amber-500 font-bold block">
            Executive Terminal Authentication
          </span>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            AURA NOIR Admin Vault
          </h1>
          <p className="text-xs text-slate-400">
            Authorized atelier management, catalog administration, and live consignment telemetry.
          </p>
        </div>

        {/* Development Quick Fill Alert */}
        <div className="p-3.5 rounded-2xl border border-amber-500/20 bg-amber-500/5 text-xs flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-mono text-[10px] font-bold uppercase text-amber-500">
              Dev Executive Credentials
            </span>
            <p className="text-[11px] text-slate-400 font-mono">admin@auranoir.luxury</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleFillAdminCredentials}
            leftIcon={<KeyRound className="w-3 h-3" />}
          >
            Auto-Fill
          </Button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl border border-rose-500/20 bg-rose-500/10 text-xs text-rose-400 text-center font-mono">
            {errorMessage}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400 block">Executive Email</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 pl-10 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-mono"
                placeholder="admin@auranoir.luxury"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400 block">Security Password</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pl-10 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-mono"
                placeholder="••••••••••••"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <Button
            variant="gold"
            size="lg"
            type="submit"
            className="w-full mt-2"
            disabled={isLoading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {isLoading ? 'Verifying Credentials...' : 'Authenticate Terminal Access'}
          </Button>
        </form>

        <div className="text-center pt-2 border-t border-slate-200 dark:border-white/5">
          <Link to="/" className="text-xs font-mono text-slate-400 hover:text-amber-500 transition">
            &larr; Return to Customer Atelier
          </Link>
        </div>
      </div>
    </div>
  );
};
