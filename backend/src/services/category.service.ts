import mongoose from 'mongoose';
import { Category, ICategory } from '../models/index.js';
import { SEED_CATEGORIES } from '../seeds/seedData.js';

export interface FormattedCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  parent?: string | null;
  itemCount: number;
  subcategories?: FormattedCategory[];
}

export class CategoryService {
  public async getCategories(): Promise<FormattedCategory[]> {
    if (mongoose.connection.readyState === 1) {
      const allCategories = await Category.find().lean().sort({ name: 1 });

      const categoryMap = new Map<string, FormattedCategory>();
      const rootCategories: FormattedCategory[] = [];

      for (const cat of allCategories) {
        const formatted: FormattedCategory = {
          id: (cat as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          image: cat.image,
          parent: cat.parent ? cat.parent.toString() : null,
          itemCount: cat.itemCount || 0,
          subcategories: [],
        };
        categoryMap.set(formatted.id, formatted);
      }

      for (const cat of categoryMap.values()) {
        if (cat.parent && categoryMap.has(cat.parent)) {
          categoryMap.get(cat.parent)?.subcategories?.push(cat);
        } else if (!cat.parent) {
          rootCategories.push(cat);
        }
      }

      return rootCategories;
    }

    // In-memory fallback if MongoDB is not connected
    return SEED_CATEGORIES.map((c, index) => ({
      id: `cat-${index + 1}`,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      parent: null,
      itemCount: 9,
      subcategories: (c.subcategories || []).map((sub, sIdx) => ({
        id: `cat-${index + 1}-sub-${sIdx + 1}`,
        name: sub.name,
        slug: sub.slug,
        description: sub.description,
        image: sub.image,
        parent: `cat-${index + 1}`,
        itemCount: 4,
      })),
    }));
  }

  public async getCategoryBySlug(slug: string): Promise<ICategory | null> {
    if (mongoose.connection.readyState === 1) {
      return Category.findOne({ slug });
    }
    const found = SEED_CATEGORIES.find((c) => c.slug === slug);
    if (!found) return null;
    return {
      name: found.name,
      slug: found.slug,
      description: found.description,
      image: found.image,
      itemCount: 9,
    } as unknown as ICategory;
  }
}

export const categoryService = new CategoryService();
