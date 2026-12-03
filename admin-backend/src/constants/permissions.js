// src/constants/permissions.js
// Canonical admin permission registry — single source of truth for RBAC.
//
// Rules (docs/ecommerce/TEAM_AND_SPRINTS.md §4):
// - Keys are dot-namespaced `<domain>.<action>`.
// - Sidebar modules in admin-frontend map 1:1 to these keys; a module without
//   its key is not rendered at all.
// - Seeders upsert every key listed here, so extending the registry in a new
//   sprint is just: add the key, ship a new seeder (or extend the permissions
//   seeder) and grant it to roles.
//
// Bootstrap guarantee: an admin whose legacy `role` enum is `super_admin`
// resolves to ALL permission keys (see getAdminPermissionKeys.service.js) so a
// fresh database can never lock out its only super admin before RBAC rows
// exist. Everyone else resolves permissions exclusively via role links.

export const PERMISSIONS = Object.freeze({
  ADMIN_LOGIN: 'admin.login',
  ADMIN_DASHBOARD_VIEW: 'admin.dashboard.view',
  ADMIN_USERS_MANAGE: 'admin.users.manage',
  ADMIN_ROLES_MANAGE: 'admin.roles.manage',
  CATALOG_VIEW: 'catalog.view',
  CATALOG_MANAGE: 'catalog.manage',
  ORDERS_VIEW: 'orders.view',
  ORDERS_MANAGE: 'orders.manage',
  QUOTES_MANAGE: 'quotes.manage',
  REVIEWS_MODERATE: 'reviews.moderate',
  CONTENT_MANAGE: 'content.manage',
  COUPONS_MANAGE: 'coupons.manage',
  DASHBOARD_VIEW: 'dashboard.view',
  CMS_VIEW: 'cms.view',
  CMS_BLOGS_VIEW: 'cms.blogs.view',
  AUDIT_VIEW: 'audit.view',
  USERS_VIEW: 'users.view'
});

export const PERMISSION_KEYS = Object.freeze(Object.values(PERMISSIONS));

export const SUPER_ADMIN_LEGACY_ROLE = 'super_admin';

// Human-readable text used when seeding the admin_permissions table.
export const PERMISSION_DESCRIPTIONS = Object.freeze({
  [PERMISSIONS.ADMIN_LOGIN]: 'Sign in to the admin panel',
  [PERMISSIONS.ADMIN_DASHBOARD_VIEW]: 'View the admin dashboard',
  [PERMISSIONS.ADMIN_USERS_MANAGE]: 'Manage admin users (roles, activation)',
  [PERMISSIONS.ADMIN_ROLES_MANAGE]: 'Manage roles and their permissions',
  [PERMISSIONS.CATALOG_VIEW]: 'View the product catalog',
  [PERMISSIONS.CATALOG_MANAGE]: 'Create and edit the product catalog',
  [PERMISSIONS.ORDERS_VIEW]: 'View orders',
  [PERMISSIONS.ORDERS_MANAGE]: 'Update and fulfil orders',
  [PERMISSIONS.QUOTES_MANAGE]: 'Manage bulk-order quotes',
  [PERMISSIONS.REVIEWS_MODERATE]: 'Approve and reject product reviews',
  [PERMISSIONS.CONTENT_MANAGE]: 'Manage content pages and blogs',
  [PERMISSIONS.COUPONS_MANAGE]: 'Manage coupons and promotions',
  [PERMISSIONS.DASHBOARD_VIEW]: 'View the legacy dashboard',
  [PERMISSIONS.CMS_VIEW]: 'View CMS content',
  [PERMISSIONS.CMS_BLOGS_VIEW]: 'View blog management',
  [PERMISSIONS.AUDIT_VIEW]: 'View audit logs',
  [PERMISSIONS.USERS_VIEW]: 'View customer and app user records'
});

const LEGACY_ROLE_PERMISSIONS = Object.freeze({
  admin: ['admin.login', 'admin.dashboard.view', 'admin.users.manage', 'admin.roles.manage', 'content.manage', 'cms.view', 'cms.blogs.view', 'audit.view', 'users.view'],
  editor: ['admin.login', 'admin.dashboard.view', 'content.manage', 'cms.view', 'cms.blogs.view']
});

export const getEffectivePermissions = (admin, role = null) => {
  if (admin?.role === SUPER_ADMIN_LEGACY_ROLE) return PERMISSION_KEYS;
  if (role) return Array.isArray(role.permissionKeys) ? role.permissionKeys : [];
  return LEGACY_ROLE_PERMISSIONS[admin?.role] || [];
};
