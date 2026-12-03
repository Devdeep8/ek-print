import { apiRequest } from "./api.service";

export type PermissionDefinition = { key: string; label: string; group: string };
export type AdminRole = {
  id: string;
  name: string;
  description: string | null;
  permissionKeys: string[];
  isSystem: boolean;
  memberCount: number;
  updatedAt: string;
};

export const adminRolesService = {
  permissions: () => apiRequest<{ items: PermissionDefinition[] }>("/api/v1/admin-roles/permissions"),
  list: () => apiRequest<{ items: AdminRole[] }>("/api/v1/admin-roles"),
  create: (body: { name: string; description?: string }) =>
    apiRequest<AdminRole>("/api/v1/admin-roles", { method: "POST", body }),
  updatePermissions: (id: string, permissionKeys: string[]) =>
    apiRequest<AdminRole>(`/api/v1/admin-roles/${id}/permissions`, { method: "PATCH", body: { permissionKeys } }),
  remove: (id: string) => apiRequest<{ id: string }>(`/api/v1/admin-roles/${id}`, { method: "DELETE" })
};
