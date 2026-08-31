import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'relative inline-flex items-center justify-center font-medium rounded-xl transition-all duration-300 select-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2';

  const sizeStyles = {
    sm: 'px-3.5 py-1.5 text-xs gap-1.5',
    md: 'px-5 py-2.5 text-sm gap-2',
    lg: 'px-7 py-3.5 text-base gap-2.5',
  };

  const variantStyles = {
    primary:
      'bg-slate-900 text-white hover:bg-slate-800 border border-slate-700/80 shadow-lg shadow-black/30 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 dark:border-white/20 focus:ring-emerald-500',
    secondary:
      'bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200 dark:bg-slate-850 dark:text-slate-100 dark:hover:bg-slate-800 dark:border-slate-800 focus:ring-slate-400',
    outline:
      'bg-transparent text-slate-800 border border-slate-300 hover:bg-slate-100 dark:text-slate-200 dark:border-slate-700/80 dark:hover:bg-slate-800/60 focus:ring-slate-500',
    ghost:
      'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/40',
    gold: 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 font-semibold hover:brightness-110 shadow-lg shadow-amber-500/20 border border-amber-300/40 focus:ring-amber-400',
  };

  return (
    <motion.button
      whileHover={disabled || isLoading ? undefined : { scale: 1.02 }}
      whileTap={disabled || isLoading ? undefined : { scale: 0.98 }}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${
        disabled || isLoading ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
      {...props}
    >
      {isLoading ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </motion.button>
  );
};
