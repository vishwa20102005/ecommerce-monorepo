import mongoose from 'mongoose';
import { env } from '../config/env.config.js';
import { logger } from '../utils/logger.js';
import { Category, Product } from '../models/index.js';
import { SEED_CATEGORIES, SEED_PRODUCTS } from './seedData.js';

export async function seedDatabase(): Promise<{ categoriesCount: number; productsCount: number }> {
  logger.info('Commencing database seeding sequence...');

  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(env.MONGODB_URI);
      logger.info(`Connected to MongoDB for seeding at ${env.MONGODB_URI}`);
    }

    // Clear existing data
    await Product.deleteMany({});
    await Category.deleteMany({});
    logger.info('Existing products and categories collections cleared.');

    // Seed Categories
    const categoryMap = new Map<string, mongoose.Types.ObjectId>();
    let totalCategories = 0;

    for (const cat of SEED_CATEGORIES) {
      const createdParent = await Category.create({
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        image: cat.image,
        parent: null,
      });
      totalCategories++;
      categoryMap.set(cat.slug, createdParent._id as mongoose.Types.ObjectId);

      if (cat.subcategories && cat.subcategories.length > 0) {
        for (const sub of cat.subcategories) {
          const createdSub = await Category.create({
            name: sub.name,
            slug: sub.slug,
            description: sub.description,
            image: sub.image,
            parent: createdParent._id,
          });
          totalCategories++;
          categoryMap.set(sub.slug, createdSub._id as mongoose.Types.ObjectId);
        }
      }
    }
    logger.info(`Seeded ${totalCategories} categories & subcategories.`);

    // Seed Products
    const productsToInsert = SEED_PRODUCTS.map((prod) => {
      const categoryId = categoryMap.get(prod.categorySlug);
      if (!categoryId) {
        throw new Error(`Category not found for slug: ${prod.categorySlug}`);
      }

      return {
        ...prod,
        category: categoryId,
        rating: prod.rating || 5.0,
        reviewCount: prod.reviewCount || 0,
        featured: prod.featured || false,
        trending: prod.trending || false,
        isFlashDeal: prod.isFlashDeal || false,
        createdAt: new Date(),
      };
    });

    const insertedProducts = await Product.insertMany(productsToInsert);
    logger.info(`Seeded ${insertedProducts.length} realistic products.`);

    // Update item counts in Category documents
    for (const id of categoryMap.values()) {
      const count = await Product.countDocuments({ category: id });
      await Category.findByIdAndUpdate(id, { itemCount: count });
    }

    logger.info('Category item counts synchronized.');
    return { categoriesCount: totalCategories, productsCount: insertedProducts.length };
  } catch (error) {
    logger.error('Error seeding database:', error);
    throw error;
  }
}

// Direct execution from CLI
if (process.argv[1] && process.argv[1].includes('seed')) {
  seedDatabase()
    .then(({ categoriesCount, productsCount }) => {
      logger.info(`Database seeding finished successfully: ${categoriesCount} categories, ${productsCount} products.`);
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Database seeding failed:', err);
      process.exit(1);
    });
}
