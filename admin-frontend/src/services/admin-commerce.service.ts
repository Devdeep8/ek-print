import { apiRequest, API_BASE_URL, getAuthToken } from "./api.service";

export type AdminRecord = Record<string, any> & { id: string; name?: string; title?: string };
export type AdminList = { items: AdminRecord[]; pagination: { page: number; limit: number; total: number; totalPages: number } };

export const adminCommerce = {
  list(resource: string, params: Record<string, string | number> = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => query.set(key, String(value)));
    return apiRequest<AdminList>(`/api/v1/admin-commerce/${resource}${query.size ? `?${query}` : ""}`);
  },
  get(resource: string, id: string) {
    return apiRequest<AdminRecord>(`/api/v1/admin-commerce/${resource}/${id}`);
  },
  create(resource: string, body: Record<string, unknown>) {
    return apiRequest<AdminRecord>(`/api/v1/admin-commerce/${resource}`, { method: "POST", body });
  },
  update(resource: string, id: string, body: Record<string, unknown>) {
    return apiRequest<AdminRecord>(`/api/v1/admin-commerce/${resource}/${id}`, { method: "PATCH", body });
  },
  remove(resource: string, id: string) {
    return apiRequest<{ id: string }>(`/api/v1/admin-commerce/${resource}/${id}`, { method: "DELETE" });
  },
  async bulkImport(file: File) {
    const form = new FormData(); form.append("file", file);
    const headers: Record<string,string> = {};
    if (getAuthToken()) headers.Authorization = `Bearer ${getAuthToken()}`;
    const response = await fetch(`${API_BASE_URL}/api/v1/admin-commerce/products/bulk-import`, { method:"POST", headers, credentials:"include", body:form });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) throw new Error(payload?.errors?.message || "Bulk import failed");
    return payload.data as { created:number; updated:number; failed:number; errors:{row:number;message:string}[] };
  }
};
