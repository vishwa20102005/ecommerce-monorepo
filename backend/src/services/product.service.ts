import mongoose, { FilterQuery } from 'mongoose';
import { Product, IProduct } from '../models/index.js';
import { SEED_PRODUCTS, SeedProduct } from '../seeds/seedData.js';
import { ProductQueryParams } from '../validators/product.validator.js';

export interface PaginatedResult<T> {
  products: T[];
  pagination: {
    page: number;
    limit: number;
    totalProducts: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export const inMemoryProducts: Record<string, unknown>[] = SEED_PRODUCTS.map((p, idx) => ({
  _id: `prod-seed-${idx + 1}`,
  id: `prod-seed-${idx + 1}`,
  ...p,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

export class ProductService {
  public async getProducts(params: ProductQueryParams): Promise<PaginatedResult<IProduct>> {
    const {
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      rating,
      inStock,
      featured,
      trending,
      flashDeal,
      sortBy = 'featured',
      page = 1,
      limit = 12,
    } = params;

    // 1. If MongoDB is connected, execute high-performance indexed queries
    if (mongoose.connection.readyState === 1) {
      const query: FilterQuery<IProduct> = {};

      // Full-text & keyword search
      if (search && search.trim()) {
        const term = search.trim();
        query.$or = [
          { name: { $regex: term, $options: 'i' } },
          { brand: { $regex: term, $options: 'i' } },
          { categorySlug: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
        ];
      }

      // Category filter
      if (category && category !== 'all') {
        query.categorySlug = category.toLowerCase().trim();
      }

      // Brand filter (supports comma-separated multiple brands)
      if (brand && brand !== 'all') {
        const brands = brand.split(',').map((b) => new RegExp(`^${b.trim()}$`, 'i'));
        query.brand = { $in: brands };
      }

      // Price range
      if (minPrice !== undefined || maxPrice !== undefined) {
        query.price = {};
        if (minPrice !== undefined) query.price.$gte = minPrice;
        if (maxPrice !== undefined) query.price.$lte = maxPrice;
      }

      // Minimum Rating
      if (rating !== undefined && rating > 0) {
        query.rating = { $gte: rating };
      }

      // Stock availability
      if (inStock === true) {
        query.stock = { $gt: 0 };
      }

      // Flags
      if (featured === true) query.featured = true;
      if (trending === true) query.trending = true;
      if (flashDeal === true) query.isFlashDeal = true;

      // Sorting
      const sortOptions: Record<string, 1 | -1> = {};
      switch (sortBy) {
        case 'price-asc':
          sortOptions.price = 1;
          break;
        case 'price-desc':
          sortOptions.price = -1;
          break;
        case 'rating':
          sortOptions.rating = -1;
          sortOptions.reviewCount = -1;
          break;
        case 'newest':
          sortOptions.createdAt = -1;
          break;
        case 'popularity':
          sortOptions.reviewCount = -1;
          sortOptions.rating = -1;
          break;
        case 'featured':
        default:
          sortOptions.featured = -1;
          sortOptions.rating = -1;
          break;
      }

      const skip = (page - 1) * limit;
      const [products, totalProducts] = await Promise.all([
        Product.find(query)
          .populate('category', 'name slug')
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      const totalPages = Math.ceil(totalProducts / limit) || 1;

      return {
        products: products as unknown as IProduct[],
        pagination: {
          page,
          limit,
          totalProducts,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    }

    // 2. High-performance In-Memory Fallback when MongoDB is offline / standby
    let dataset: SeedProduct[] = [...SEED_PRODUCTS];

    // Search filter
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      dataset = dataset.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (category && category !== 'all') {
      const catLower = category.toLowerCase().trim();
      dataset = dataset.filter((p) => p.categorySlug.toLowerCase() === catLower);
    }

    // Brand filter
    if (brand && brand !== 'all') {
      const brandList = brand.split(',').map((b) => b.trim().toLowerCase());
      dataset = dataset.filter((p) => brandList.includes(p.brand.toLowerCase()));
    }

    // Price range
    if (minPrice !== undefined) {
      dataset = dataset.filter((p) => p.price >= minPrice);
    }
    if (maxPrice !== undefined) {
      dataset = dataset.filter((p) => p.price <= maxPrice);
    }

    // Rating
    if (rating !== undefined && rating > 0) {
      dataset = dataset.filter((p) => p.rating >= rating);
    }

    // Stock
    if (inStock === true) {
      dataset = dataset.filter((p) => p.stock > 0);
    }

    // Flags
    if (featured === true) {
      dataset = dataset.filter((p) => p.featured === true);
    }
    if (trending === true) {
      dataset = dataset.filter((p) => p.trending === true);
    }
    if (flashDeal === true) {
      dataset = dataset.filter((p) => p.isFlashDeal === true);
    }

    // Sorting
    dataset.sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating':
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
        case 'newest':
          return b.slug.localeCompare(a.slug);
        case 'popularity':
          return b.reviewCount - a.reviewCount || b.rating - a.rating;
        case 'featured':
        default:
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.rating - a.rating;
      }
    });

    const totalProducts = dataset.length;
    const totalPages = Math.ceil(totalProducts / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedItems = dataset.slice(startIndex, startIndex + limit);

    // Format like Mongo document
    const formattedProducts = paginatedItems.map((p, idx) => ({
      _id: `prod-seed-${startIndex + idx + 1}`,
      id: `prod-seed-${startIndex + idx + 1}`,
      name: p.name,
      slug: p.slug,
      description: p.description,
      brand: p.brand,
      categorySlug: p.categorySlug,
      category: {
        _id: `cat-${p.categorySlug}`,
        name: p.categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        slug: p.categorySlug,
      },
      price: p.price,
      discountPrice: p.discountPrice,
      images: p.images,
      stock: p.stock,
      rating: p.rating,
      reviewCount: p.reviewCount,
      specifications: p.specifications,
      variants: p.variants,
      featured: !!p.featured,
      trending: !!p.trending,
      isFlashDeal: !!p.isFlashDeal,
      createdAt: new Date(),
      updatedAt: new Date(),
    })) as unknown as IProduct[];

    return {
      products: formattedProducts,
      pagination: {
        page,
        limit,
        totalProducts,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  public async getProductByIdOrSlug(idOrSlug: string): Promise<{ product: IProduct; relatedProducts: IProduct[] } | null> {
    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
      const query = isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug };

      const product = await Product.findOne(query).populate('category').lean();
      if (!product) return null;

      const relatedProducts = await Product.find({
        categorySlug: product.categorySlug,
        _id: { $ne: product._id },
      })
        .limit(4)
        .lean();

      return {
        product: product as unknown as IProduct,
        relatedProducts: relatedProducts as unknown as IProduct[],
      };
    }

    // In-memory fallback
    const found = SEED_PRODUCTS.find((p) => p.slug === idOrSlug || idOrSlug.includes(p.slug));
    const target = found || SEED_PRODUCTS[0];

    const related = SEED_PRODUCTS.filter(
      (p) => p.categorySlug === target.categorySlug && p.slug !== target.slug
    ).slice(0, 4);

    const formatProduct = (p: SeedProduct, index: number) =>
      ({
        _id: `prod-seed-${index + 1}`,
        id: `prod-seed-${index + 1}`,
        name: p.name,
        slug: p.slug,
        description: p.description,
        brand: p.brand,
        categorySlug: p.categorySlug,
        category: {
          name: p.categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
          slug: p.categorySlug,
        },
        price: p.price,
        discountPrice: p.discountPrice,
        images: p.images,
        stock: p.stock,
        rating: p.rating,
        reviewCount: p.reviewCount,
        specifications: p.specifications,
        variants: p.variants,
        featured: !!p.featured,
        trending: !!p.trending,
        isFlashDeal: !!p.isFlashDeal,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as IProduct);

    return {
      product: formatProduct(target, 0),
      relatedProducts: related.map((r, i) => formatProduct(r, i + 10)),
    };
  }
}

export const productService = new ProductService();
