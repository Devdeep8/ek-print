import { sendResponse } from '@src/helpers/response.helpers.js';
import { GetCategoryBySlugService } from '@src/services/catalog/getCategoryBySlug.service.js';
import { GetProductBySlugService } from '@src/services/catalog/getProductBySlug.service.js';
import { ListCategoriesService } from '@src/services/catalog/listCategories.service.js';
import { ListProductsService } from '@src/services/catalog/listProducts.service.js';

class CatalogController {
  static async listCategories (req, res, next) {
    const result = await ListCategoriesService.execute({}, req.context);
    sendResponse({ req, res, next }, result, 'Categories retrieved successfully');
  }

  static async getCategoryBySlug (req, res, next) {
    const result = await GetCategoryBySlugService.execute(req.params, req.context);
    sendResponse({ req, res, next }, result, 'Category retrieved successfully');
  }

  static async listProducts (req, res, next) {
    const result = await ListProductsService.execute(req.query, req.context);
    sendResponse({ req, res, next }, result, 'Products retrieved successfully');
  }

  static async getProductBySlug (req, res, next) {
    const result = await GetProductBySlugService.execute(req.params, req.context);
    sendResponse({ req, res, next }, result, 'Product retrieved successfully');
  }
}

export default CatalogController;
