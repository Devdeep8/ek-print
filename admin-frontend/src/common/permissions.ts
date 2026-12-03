// src/common/permissions.ts
// Permission registry — keys are exactly TEAM_AND_SPRINTS.md §4
// (docs/design/admin/ADMIN_PANEL.md §4): sidebar modules map 1:1 to these
// keys, and an item whose key is missing is NOT rendered at all.
//
// LEGACY keys keep the pre-registry screens (Blogs, Audit Logs, App Users)
// visible until later sprints absorb them — do not invent interim keys.

import type { AdminRole } from "@/services/auth.service";

// --- Sprint 1 registry (drives nav + gating) ---
export const PERMISSIONS = [
  "admin.login",
  "admin.dashboard.view",
  "admin.users.manage",
  "admin.roles.manage",
  "catalog.view",
  "catalog.manage",
  "orders.view",
  "orders.manage",
  "quotes.manage",
  "reviews.moderate",
  "content.manage",
  "coupons.manage",
] as const;

// --- Legacy keys (pre-registry screens keep their entries) ---
export const LEGACY_PERMISSIONS = [
  "dashboard.view",
  "cms.view",
  "cms.blogs.view",
  "audit.view",
  "users.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type LegacyPermission = (typeof LEGACY_PERMISSIONS)[number];
/** Any key usable in nav/permission checks. */
export type AnyPermission = Permission | LegacyPermission;

const ALL_PERMISSIONS: readonly AnyPermission[] = [...PERMISSIONS, ...LEGACY_PERMISSIONS];

// PLACEHOLDER FALLBACK (standing rule 3, TEAM_AND_SPRINTS.md): the RBAC APIs
// (BE1 — /admin-roles + permissions[] on login/me) are not live yet, so
// effective permissions are derived from the legacy single `role` column.
// It mirrors today's role behavior (editors cannot manage users) and maps
// the new registry keys onto it. When BE1 ships permissions[], the server
// list wins automatically and this map becomes dead code to delete.
const ROLE_FALLBACK: Record<AdminRole, readonly AnyPermission[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: [
    "admin.dashboard.view",
    "admin.users.manage",
    "admin.roles.manage",
    "cms.view",
    "cms.blogs.view",
    "audit.view",
    "users.view",
  ],
  editor: [
    "admin.dashboard.view",
    "cms.view",
    "cms.blogs.view",
  ],
};

/**
 * Effective permission keys for the signed-in admin. The server list (BE1)
 * is authoritative when present; until then the legacy role decides.
 */
export const resolvePermissions = (
  role: AdminRole | null | undefined,
  serverPermissions?: readonly string[] | null
): readonly string[] => {
  if (Array.isArray(serverPermissions)) return serverPermissions;
  if (!role) return [];
  return ROLE_FALLBACK[role] ?? [];
};

export const hasPermission = (
  permissions: readonly string[],
  key: AnyPermission
): boolean => permissions.includes(key);

export const hasAnyPermission = (
  permissions: readonly string[],
  keys: readonly AnyPermission[]
): boolean => keys.some((key) => hasPermission(permissions, key));
