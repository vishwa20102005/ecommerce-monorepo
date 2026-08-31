import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProductVariant {
  name: string;
  sku: string;
  color?: string;
  priceModifier?: number;
  stock: number;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  brand: string;
  category: mongoose.Types.ObjectId;
  categorySlug: string;
  price: number;
  discountPrice?: number;
  images: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  specifications: Map<string, string> | Record<string, string>;
  variants: IProductVariant[];
  featured: boolean;
  trending: boolean;
  isFlashDeal: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true },
    color: { type: String },
    priceModifier: { type: Number, default: 0 },
    stock: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const ProductSchema: Schema<IProduct> = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      lowercase: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
    },
    images: {
      type: [String],
      required: [true, 'At least one image URL is required'],
      validate: [(val: string[]) => val.length > 0, 'Must have at least 1 image'],
    },
    stock: {
      type: Number,
      required: [true, 'Stock count is required'],
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    variants: {
      type: [ProductVariantSchema],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    trending: {
      type: Boolean,
      default: false,
    },
    isFlashDeal: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Performance Indexes (slug index is auto-created by unique: true)
ProductSchema.index({ brand: 1 });
ProductSchema.index({ categorySlug: 1, price: 1, rating: -1 });
ProductSchema.index({ featured: 1 });
ProductSchema.index({ trending: 1 });
ProductSchema.index({ isFlashDeal: 1 });
ProductSchema.index({ createdAt: -1 });

// Full-Text Search Index across Name, Brand, Description, and Category
ProductSchema.index(
  {
    name: 'text',
    brand: 'text',
    description: 'text',
    categorySlug: 'text',
  },
  {
    weights: {
      name: 10,
      brand: 5,
      categorySlug: 3,
      description: 1,
    },
    name: 'ProductTextSearchIndex',
  }
);

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
