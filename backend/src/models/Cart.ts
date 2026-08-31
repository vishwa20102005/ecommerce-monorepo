import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  quantity: number;
  variantSku?: string;
  selectedColor?: string;
  price: number; // Snapshot of current unit price
}

export interface ICart extends Document {
  userId?: mongoose.Types.ObjectId;
  guestId?: string;
  items: ICartItem[];
  voucherCode?: string;
  voucherDiscountPercent?: number;
  shippingOption?: 'standard' | 'express';
  createdAt: Date;
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
    variantSku: {
      type: String,
      trim: true,
    },
    selectedColor: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const CartSchema = new Schema<ICart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    guestId: {
      type: String,
      trim: true,
      default: null,
    },
    items: {
      type: [CartItemSchema],
      default: [],
    },
    voucherCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    voucherDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    shippingOption: {
      type: String,
      enum: ['standard', 'express'],
      default: 'standard',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
CartSchema.index({ userId: 1 });
CartSchema.index({ guestId: 1 });

export const Cart: Model<ICart> =
  mongoose.models.Cart || mongoose.model<ICart>('Cart', CartSchema);
