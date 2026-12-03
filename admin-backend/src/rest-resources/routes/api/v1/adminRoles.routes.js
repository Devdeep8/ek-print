import { Router } from 'express';
import AdminRolesController from '@controllers/adminRoles.controller.js';
import asyncHandler from '@src/utils/async-handler.js';
import contextMiddleware from '@src/rest-resources/middlewares/context.middleware.js';
import isAdminAuthenticated, { requireAnyAdminPermission, requireAdminPermission } from '@src/rest-resources/middlewares/isAdminAuthenticated.middleware.js';
import requestValidationMiddleware from '@src/rest-resources/middlewares/requestValidation.middleware.js';

const router = Router();
const privateRoute = [contextMiddleware(true), isAdminAuthenticated()];
const idSchema = { paramsSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } } };
const createSchema = { bodySchema: { type: 'object', required: ['name'], additionalProperties: false, properties: { name: { type: 'string', minLength: 1, maxLength: 100 }, description: { type: 'string', maxLength: 500 } } } };
const permissionSchema = {
  ...idSchema,
  bodySchema: {
    type: 'object',
    required: ['permissionKeys'],
    additionalProperties: false,
    properties: { permissionKeys: { type: 'array', uniqueItems: true, items: { type: 'string' }, maxItems: 100 } }
  }
};

router.get('/permissions', contextMiddleware(), isAdminAuthenticated(), requireAdminPermission('admin.roles.manage'), asyncHandler(AdminRolesController.permissions));
router.get('/', contextMiddleware(), isAdminAuthenticated(), requireAnyAdminPermission(['admin.roles.manage', 'admin.users.manage']), asyncHandler(AdminRolesController.list));
router.post('/', ...privateRoute, requireAdminPermission('admin.roles.manage'), requestValidationMiddleware(createSchema), asyncHandler(AdminRolesController.create));
router.patch('/:id/permissions', ...privateRoute, requireAdminPermission('admin.roles.manage'), requestValidationMiddleware(permissionSchema), asyncHandler(AdminRolesController.updatePermissions));
router.delete('/:id', ...privateRoute, requireAdminPermission('admin.roles.manage'), requestValidationMiddleware(idSchema), asyncHandler(AdminRolesController.remove));

export default router;
