export interface ProductVariant {
  name: string;
  sku: string;
  color?: string;
  priceModifier?: number;
  stock: number;
}

export interface BackendProduct {
  _id: string;
  id?: string;
  name: string;
  slug: string;
  description: string;
  brand: string;
  category: string | { _id?: string; name: string; slug: string };
  categorySlug: string;
  price: number;
  discountPrice?: number;
  images: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  specifications?: Record<string, string>;
  variants?: ProductVariant[];
  featured?: boolean;
  trending?: boolean;
  isFlashDeal?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Normalized Product for Frontend UI components
export interface Product {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  tagline?: string;
  description: string;
  price: number;
  originalPrice: number;
  discountPercentage: number;
  category: string;
  categorySlug: string;
  brand: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  isFeatured?: boolean;
  isTrending?: boolean;
  isFlashDeal?: boolean;
  flashDealEndsAt?: string;
  images: string[];
  colors?: { name: string; hex: string }[];
  specs: Record<string, string>;
  highlights: string[];
  variants?: ProductVariant[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  itemCount: number;
  parent?: string | null;
  subcategories?: Category[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
}

export interface ProductFilterState {
  category: string;
  search: string;
  brand?: string;
  minPrice: number;
  maxPrice: number;
  rating: number;
  inStockOnly: boolean;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'popularity';
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalProducts: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ProductsApiResponse {
  products: Product[];
  pagination: PaginationMeta;
}

/**
 * Normalizes backend product documents to ensure frontend UI compatibility.
 */
export function normalizeProduct(raw: BackendProduct): Product {
  const id = raw.id || raw._id;
  const originalPrice = raw.discountPrice && raw.discountPrice < raw.price ? raw.price : raw.discountPrice ? raw.discountPrice : raw.price;
  const currentPrice = raw.discountPrice && raw.discountPrice < raw.price ? raw.discountPrice : raw.price;
  const discountPercentage =
    originalPrice > currentPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  const categoryName =
    typeof raw.category === 'object' && raw.category !== null
      ? raw.category.name
      : raw.categorySlug
      ? raw.categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
      : 'Haute Technology';

  const specs: Record<string, string> = raw.specifications || {};

  const colors =
    raw.variants && raw.variants.length > 0
      ? raw.variants.map((v) => ({
          name: v.name,
          hex: v.color || (v.name.toLowerCase().includes('gold') ? '#d4af37' : '#1e293b'),
        }))
      : [
          { name: 'Obsidian Noir', hex: '#111317' },
          { name: 'Brushed Platinum', hex: '#d4d4d8' },
        ];

  const highlights = [
    'Hand-finished surgical titanium chassis',
    'Hermetically sealed acoustic & circuit cavity',
    'Lifetime atelier calibration warranty',
  ];

  return {
    id,
    _id: raw._id,
    name: raw.name,
    slug: raw.slug,
    tagline: raw.description ? raw.description.split('.')[0] + '.' : 'Bespoke Haute Technology artifact.',
    description: raw.description,
    price: currentPrice,
    originalPrice: originalPrice > currentPrice ? originalPrice : currentPrice,
    discountPercentage,
    category: categoryName,
    categorySlug: raw.categorySlug,
    brand: raw.brand,
    rating: raw.rating || 5.0,
    reviewCount: raw.reviewCount || 0,
    inStock: (raw.stock || 0) > 0,
    stockCount: raw.stock || 0,
    isFeatured: !!raw.featured,
    isTrending: !!raw.trending,
    isFlashDeal: !!raw.isFlashDeal,
    images: raw.images && raw.images.length > 0 ? raw.images : [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80'
    ],
    colors,
    specs,
    highlights,
    variants: raw.variants,
  };
}
