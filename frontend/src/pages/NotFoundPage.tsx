import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="py-20 text-center space-y-4">
      <h2 className="text-4xl font-extrabold text-white">404</h2>
      <p className="text-slate-400">The requested page does not exist.</p>
      <Link
        to="/"
        className="inline-block px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-semibold transition"
      >
        Back to Dashboard
      </Link>
    </div>
  );
};
