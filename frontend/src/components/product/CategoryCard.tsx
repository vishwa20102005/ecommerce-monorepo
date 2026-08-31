import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Category } from '../../types/product.js';

export interface CategoryCardProps {
  category: Category;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  return (
    <Link to={`/products?category=${category.slug}`} className="group block">
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.3 }}
        className="relative h-64 sm:h-72 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all"
      >
        {/* Background Image */}
        <img
          src={category.image}
          alt={category.name}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 p-6 flex flex-col justify-end">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono tracking-wider uppercase text-amber-400">
              {category.itemCount} Artifacts
            </span>
            <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-xl font-bold text-white mt-1 group-hover:text-amber-300 transition-colors">
            {category.name}
          </h3>
          <p className="text-xs text-slate-300/80 line-clamp-2 mt-1 leading-relaxed">
            {category.description}
          </p>
        </div>
      </motion.div>
    </Link>
  );
};
