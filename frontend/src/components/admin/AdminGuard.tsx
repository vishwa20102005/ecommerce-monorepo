import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { Button } from '../ui/Button.js';

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const location = useLocation();

  const token = localStorage.getItem('aura_auth_token');
  const userJson = localStorage.getItem('aura_auth_user');

  if (!token || !userJson) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  try {
    const user = JSON.parse(userJson);
    if (user.role !== 'ADMIN') {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full p-8 rounded-3xl border border-rose-500/20 bg-rose-500/5 backdrop-blur-xl text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-widest text-rose-400 font-bold">
                Access Prohibited (403 Forbidden)
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                Executive Clearance Required
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Your current patron account does not possess executive vault privileges. Only accredited
                ateliers and authorized concierge administrators can access this terminal.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  localStorage.removeItem('aura_auth_token');
                  localStorage.removeItem('aura_auth_user');
                  window.location.href = '/admin/login';
                }}
                leftIcon={<Lock className="w-3.5 h-3.5" />}
              >
                Switch Executive Account
              </Button>
            </div>
          </div>
        </div>
      );
    }
  } catch {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
