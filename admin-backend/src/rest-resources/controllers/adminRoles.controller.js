import { sendResponse } from '@src/helpers/response.helpers.js';
import { PERMISSION_DESCRIPTIONS, PERMISSION_KEYS } from '@src/constants/permissions.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';

const requireRoleManager = (req, allowUserManagement = false) => {
  const keys = req.context?.admin?.effectivePermissions || [];
  const allowed = keys.includes('admin.roles.manage') || (allowUserManagement && keys.includes('admin.users.manage'));
  if (req.context?.admin?.role !== 'super_admin' && !allowed) {
    throw new AppError(Errors.FORBIDDEN, { traceId: req.context?.traceId, message: 'You do not have permission to manage roles' });
  }
};

const serializeRole = async (role) => ({
  id: role.id,
  name: role.name,
  description: role.description,
  permissionKeys: role.permissionKeys || [],
  isSystem: role.isSystem,
  memberCount: await role.countMembers(),
  updatedAt: role.updatedAt
});

class AdminRolesController {
  static async permissions(req, res, next) {
    requireRoleManager(req);
    const items = PERMISSION_KEYS.map((key) => ({
      key,
      label: PERMISSION_DESCRIPTIONS[key] || key,
      group: key.split('.')[0]
    }));
    sendResponse({ req, res, next }, { items }, 'Permission registry retrieved successfully');
  }

  static async list(req, res, next) {
    requireRoleManager(req, true);
    const roles = await req.context.models.AdminRole.findAll({ order: [['name', 'ASC']], transaction: req.context.transaction });
    const items = await Promise.all(roles.map(serializeRole));
    sendResponse({ req, res, next }, { items }, 'Roles retrieved successfully');
  }

  static async create(req, res, next) {
    requireRoleManager(req);
    const name = String(req.body.name || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    if (!name) throw new AppError(Errors.BAD_REQUEST, { traceId: req.context?.traceId, message: 'Role name is required' });
    const role = await req.context.models.AdminRole.create({
      name,
      description: req.body.description?.trim() || null,
      permissionKeys: []
    }, { transaction: req.context.transaction });
    sendResponse({ req, res, next }, await serializeRole(role), 'Role created successfully');
  }

  static async updatePermissions(req, res, next) {
    requireRoleManager(req);
    const { permissionKeys } = req.body;
    if (!Array.isArray(permissionKeys) || permissionKeys.some((key) => !PERMISSION_KEYS.includes(key))) {
      throw new AppError(Errors.BAD_REQUEST, { traceId: req.context?.traceId, message: 'permissionKeys must contain only registered permission keys' });
    }
    const role = await req.context.models.AdminRole.findByPk(req.params.id, { transaction: req.context.transaction });
    if (!role) throw AppError.notFound('Role not found');
    if (role.name === 'super_admin') throw new AppError(Errors.FORBIDDEN, { traceId: req.context?.traceId, message: 'Super admin permissions are implicit and cannot be changed' });
    role.permissionKeys = [...new Set(permissionKeys)];
    await role.save({ transaction: req.context.transaction });
    sendResponse({ req, res, next }, await serializeRole(role), 'Role permissions updated successfully');
  }

  static async remove(req, res, next) {
    requireRoleManager(req);
    const role = await req.context.models.AdminRole.findByPk(req.params.id, { transaction: req.context.transaction });
    if (!role) throw AppError.notFound('Role not found');
    if (role.isSystem) throw new AppError(Errors.FORBIDDEN, { traceId: req.context?.traceId, message: 'System roles cannot be deleted' });
    if (await role.countMembers({ transaction: req.context.transaction })) {
      throw AppError.conflict('Reassign the admins using this role before deleting it');
    }
    await role.destroy({ transaction: req.context.transaction });
    sendResponse({ req, res, next }, { id: role.id }, 'Role deleted successfully');
  }
}

export default AdminRolesController;
