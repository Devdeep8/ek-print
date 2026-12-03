import { Router } from 'express';
import multer from 'multer';
import asyncHandler from '@src/utils/async-handler.js';
import contextMiddleware from '@src/rest-resources/middlewares/context.middleware.js';
import isAdminAuthenticated, { requireAdminPermission } from '@src/rest-resources/middlewares/isAdminAuthenticated.middleware.js';
import AdminCommerceController from '@controllers/adminCommerce.controller.js';

const router = Router();
const csvUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } }).single('file');
const permissionFor = (resource, write = false) => {
  if (['categories', 'products'].includes(resource)) return write ? 'catalog.manage' : 'catalog.view';
  if (['orders', 'abandoned-carts'].includes(resource)) return write ? 'orders.manage' : 'orders.view';
  if (resource === 'customers') return 'users.view';
  return 'content.manage';
};

router.post('/products/bulk-import', contextMiddleware(true), isAdminAuthenticated(), requireAdminPermission('catalog.manage'), csvUpload, asyncHandler(AdminCommerceController.bulkProducts));

const mountCrud = (resource) => {
  router.get(`/${resource}`, contextMiddleware(), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource)), asyncHandler(AdminCommerceController.list(resource)));
  router.get(`/${resource}/:id`, contextMiddleware(), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource)), asyncHandler(AdminCommerceController.get(resource)));
  router.post(`/${resource}`, contextMiddleware(true), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource, true)), asyncHandler(AdminCommerceController.create(resource)));
  router.patch(`/${resource}/:id`, contextMiddleware(true), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource, true)), asyncHandler(AdminCommerceController.update(resource)));
  router.put(`/${resource}/:id`, contextMiddleware(true), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource, true)), asyncHandler(AdminCommerceController.update(resource)));
  router.delete(`/${resource}/:id`, contextMiddleware(true), isAdminAuthenticated(), requireAdminPermission(permissionFor(resource, true)), asyncHandler(AdminCommerceController.remove(resource)));
};

mountCrud('categories');
mountCrud('products');
mountCrud('customers');
mountCrud('orders');
mountCrud('abandoned-carts');
mountCrud('banners');
mountCrud('content-pages');
mountCrud('enquiries');
mountCrud('notification-templates');

export default router;
