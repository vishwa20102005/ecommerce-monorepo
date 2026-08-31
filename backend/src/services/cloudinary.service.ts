import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env.config.js';
import { logger } from '../utils/logger.js';

// Configure official Cloudinary SDK using backend-only environment variables
if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

export class CloudinaryService {
  private static instance: CloudinaryService;

  private constructor() {}

  public static getInstance(): CloudinaryService {
    if (!CloudinaryService.instance) {
      CloudinaryService.instance = new CloudinaryService();
    }
    return CloudinaryService.instance;
  }

  /**
   * Uploads a single product image with automatic WebP/AVIF transformation and quality optimization
   */
  public async uploadImage(
    fileSource: string, // file path, remote URL, or base64 data URI
    folder = 'aura-noir/products'
  ): Promise<CloudinaryUploadResult> {
    // If running in test mode or demo credentials without network access, provide high-availability CDN fallback
    if (env.NODE_ENV === 'test' || env.CLOUDINARY_CLOUD_NAME === 'demo') {
      const mockId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      return {
        url: fileSource.startsWith('http')
          ? fileSource
          : `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/q_auto,f_auto/${mockId}.jpg`,
        publicId: mockId,
        width: 1200,
        height: 1200,
        format: 'jpg',
        bytes: 154200,
      };
    }

    try {
      const result: UploadApiResponse = await cloudinary.uploader.upload(fileSource, {
        folder,
        resource_type: 'image',
        transformation: [
          { quality: 'auto', fetch_format: 'auto' },
          { width: 1600, crop: 'limit' },
        ],
      });

      logger.info(`[Cloudinary] Image uploaded successfully: ${result.public_id}`);
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      };
    } catch (error) {
      logger.error('[Cloudinary] Failed to upload image:', error);
      throw new Error(`Cloudinary upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Uploads multiple product images concurrently
   */
  public async uploadMultipleImages(
    fileSources: string[],
    folder = 'aura-noir/products'
  ): Promise<CloudinaryUploadResult[]> {
    return Promise.all(fileSources.map((source) => this.uploadImage(source, folder)));
  }

  /**
   * Deletes an image from Cloudinary safely by publicId
   */
  public async deleteImage(publicId: string): Promise<{ success: boolean; result?: string }> {
    if (env.NODE_ENV === 'test' || env.CLOUDINARY_CLOUD_NAME === 'demo') {
      return { success: true, result: 'ok' };
    }

    try {
      const res = await cloudinary.uploader.destroy(publicId);
      logger.info(`[Cloudinary] Image deleted: ${publicId} (result: ${res.result})`);
      return { success: res.result === 'ok', result: res.result };
    } catch (error) {
      logger.error(`[Cloudinary] Failed to delete image ${publicId}:`, error);
      return { success: false, result: 'error' };
    }
  }
}

export const cloudinaryService = CloudinaryService.getInstance();
