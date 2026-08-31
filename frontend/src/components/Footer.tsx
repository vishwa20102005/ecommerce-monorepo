import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-850 bg-slate-950 py-8 mt-16 text-center text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4">
        <p className="font-medium text-slate-400">
          New Kart Architecture Foundation &bull; Enterprise Monorepo v1.0.0
        </p>
        <p className="mt-1">
          Configured with React, Vite, TypeScript, Tailwind CSS, Express, MongoDB, Socket.IO, and Vitest.
        </p>
      </div>
    </footer>
  );
};
