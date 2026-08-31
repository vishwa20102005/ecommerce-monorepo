export * from './Category.js';
export * from './Product.js';
export * from './Cart.js';
export * from './Wishlist.js';
export * from './Address.js';
export * from './Order.js';
export * from './WebhookEvent.js';
export * from './User.js';
export * from './AuditLog.js';

export interface BaseModel {
  createdAt: Date;
  updatedAt: Date;
}
