import { API_BASE_URL, getAuthToken } from "./api.service";

export type DesignSurface = {
  id: string;
  label: string;
  canvas: Record<string, unknown>;
};

export type DesignDocument = {
  version: 1;
  productSlug: string;
  variantId: string | null;
  surfaces: DesignSurface[];
  updatedAt: string;
  printSpec: {
    trimWidthMm: number;
    trimHeightMm: number;
    bleedMm: number;
    safeMarginMm: number;
  };
};

export interface DesignProject {
  id: string;
  productId: string;
  name: string;
  schemaVersion: number;
  revision: number;
  documentJson: DesignDocument;
  createdAt: string;
  updatedAt: string;
}

export interface DesignAsset {
  id: string;
  fileName: string;
  mimeType: string;
  byteSize: number;
  url: string;
}

type ApiEnvelope<T> = { success: true; data: T; message?: string };

async function designRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, credentials: "include" });
  } catch {
    throw new Error("Could not reach the design service. Check your connection and try again.");
  }
  const payload = await response.json().catch(() => null) as ApiEnvelope<T> | { errors?: { message?: string } } | null;
  if (!response.ok || !payload || !("success" in payload) || payload.success !== true) {
    const message = payload && "errors" in payload ? payload.errors?.message : undefined;
    throw new Error(message || `Design request failed (${response.status}).`);
  }
  return payload.data;
}

async function assetBlob(assetId: string): Promise<Blob> {
  const headers = new Headers();
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}/api/v1/designs/assets/${encodeURIComponent(assetId)}`, {
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { errors?: { message?: string } } | null;
    throw new Error(payload?.errors?.message || "Could not load this design image.");
  }
  return response.blob();
}

export const designService = {
  list: (productId: string) =>
    designRequest<DesignProject[]>(`/api/v1/designs?productId=${encodeURIComponent(productId)}`),

  get: (id: string) => designRequest<DesignProject>(`/api/v1/designs/${encodeURIComponent(id)}`),

  create: (payload: { productId: string; name: string; schemaVersion: number; documentJson: DesignDocument }) =>
    designRequest<DesignProject>("/api/v1/designs", { method: "POST", body: JSON.stringify(payload) }),

  update: (id: string, payload: { name: string; expectedRevision: number; documentJson: DesignDocument }) =>
    designRequest<DesignProject>(`/api/v1/designs/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  uploadImage: async (file: File): Promise<DesignAsset> => {
    const body = new FormData();
    body.set("file", file);
    return designRequest<DesignAsset>("/api/v1/designs/assets", { method: "POST", body });
  },
  assetBlob,
};
