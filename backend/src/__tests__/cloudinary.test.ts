import { describe, it, expect } from 'vitest';
import { cloudinaryService } from '../services/cloudinary.service.js';

describe('Cloudinary Product Image Storage Service', () => {
  it('should upload a product image and return a secure URL and publicId', async () => {
    const result = await cloudinaryService.uploadImage(
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80',
      'aura-noir/test'
    );

    expect(result).toBeDefined();
    expect(result.url).toBeDefined();
    expect(result.publicId).toBeDefined();
    expect(result.width).toBeGreaterThan(0);
  });

  it('should upload multiple product images concurrently', async () => {
    const images = [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80',
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=1200&q=80',
    ];

    const results = await cloudinaryService.uploadMultipleImages(images, 'aura-noir/test');

    expect(results).toHaveLength(2);
    expect(results[0].url).toBeDefined();
    expect(results[1].url).toBeDefined();
  });

  it('should safely delete a decommissioned product image', async () => {
    const res = await cloudinaryService.deleteImage('prod_sample_decommission');
    expect(res.success).toBe(true);
  });
});
