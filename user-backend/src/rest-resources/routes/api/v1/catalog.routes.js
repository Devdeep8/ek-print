import { Router } from 'express';
import CatalogController from '@controllers/catalog.controller.js';
import contextMiddleware from '@src/rest-resources/middlewares/context.middleware.js';
import requestValidationMiddleware from '@src/rest-resources/middlewares/requestValidation.middleware.js';
import asyncHandler from '@src/utils/async-handler.js';
import {
  categorySlugParamSchema,
  listProductsQuerySchema,
  productSlugParamSchema
} from '@src/json-schemas/catalog/catalog.schema.js';

const router = Router();

router.get(
  '/categories',
  contextMiddleware(false),
  asyncHandler(CatalogController.listCategories)
);

router.get(
  '/categories/:slug',
  contextMiddleware(false),
  requestValidationMiddleware({ paramsSchema: categorySlugParamSchema }),
  asyncHandler(CatalogController.getCategoryBySlug)
);

router.get(
  '/products',
  contextMiddleware(false),
  requestValidationMiddleware({ querySchema: listProductsQuerySchema }),
  asyncHandler(CatalogController.listProducts)
);

router.get(
  '/products/:slug',
  contextMiddleware(false),
  requestValidationMiddleware({ paramsSchema: productSlugParamSchema }),
  asyncHandler(CatalogController.getProductBySlug)
);

export default router;
