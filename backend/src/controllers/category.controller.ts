import { Request, Response, NextFunction } from 'express';
import { categoryService } from '../services/category.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class CategoryController {
  public async getCategories(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const categories = await categoryService.getCategories();
      ApiResponse.success(res, categories, 'Categories retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const categoryController = new CategoryController();
