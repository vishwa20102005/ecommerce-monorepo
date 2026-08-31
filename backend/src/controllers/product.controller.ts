import { Request, Response, NextFunction } from 'express';
import { productService } from '../services/product.service.js';
import { productQuerySchema } from '../validators/product.validator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

export class ProductController {
  public async getProducts(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const parsedQuery = productQuerySchema.parse(req.query);
      const result = await productService.getProducts(parsedQuery);

      ApiResponse.success(
        res,
        result.products,
        'Products retrieved successfully',
        200,
        result.pagination
      );
    } catch (error) {
      next(error);
    }
  }

  public async getProductById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const result = await productService.getProductByIdOrSlug(id);

      if (!result) {
        throw AppError.notFound(`Product not found with id or slug: ${id}`);
      }

      ApiResponse.success(res, result, 'Product retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const productController = new ProductController();
