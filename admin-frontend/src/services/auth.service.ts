// src/services/auth.service.ts
import { apiRequest } from "./api.service";

export type AdminRole = "super_admin" | "admin" | "editor";

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  admin: AdminProfile;
  /**
   * Effective permission keys (docs/design/admin/ADMIN_PANEL.md §6.2).
   * Sent once the RBAC backend (BE1) lands; absent until then and the
   * frontend falls back to the legacy single `role` (common/permissions.ts).
   */
  permissions?: string[] | null;
  /** Tokens are set as httpOnly cookies by the backend; kept in the body for non-browser clients. */
  accessToken: string;
  refreshToken: string;
}

/**
 * GET /auth/me returns the profile directly today; BE1 will return the
 * richer `{ admin, permissions }` shape. Both are accepted.
 */
export type ProfileResponse = AdminProfile | { admin: AdminProfile; permissions?: string[] | null };

/** Normalizes either /me shape into the profile + optional server permissions. */
export const normalizeProfile = (
  payload: ProfileResponse
): { admin: AdminProfile; permissions?: string[] | null } => {
  if ("admin" in payload) {
    return { admin: payload.admin as AdminProfile, permissions: payload.permissions };
  }
  return { admin: payload as AdminProfile };
};

export const authService = {
  /** POST /api/v1/auth/login — backend sets the auth cookies */
  login: (payload: LoginPayload) =>
    apiRequest<LoginResponse>("/api/v1/auth/login", { method: "POST", body: payload }),

  /** POST /api/v1/auth/refresh — rotates cookies, returns a fresh token pair */
  refresh: () => apiRequest<LoginResponse>("/api/v1/auth/refresh", { method: "POST" }),

  /** GET /api/v1/auth/me */
  getProfile: () => apiRequest<ProfileResponse>("/api/v1/auth/me"),

  /** POST /api/v1/auth/logout */
  logout: () => apiRequest<Record<string, never>>("/api/v1/auth/logout", { method: "POST" }),
};
