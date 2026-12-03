import { apiRequest } from "./api.service";

export type SiteBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  content: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  placement: string;
  sortOrder: number;
};

export type SiteContentPageSummary = {
  id: string;
  title: string;
  slug: string;
  metaTitle: string | null;
  metaDescription: string | null;
};

export type SiteContentPage = SiteContentPageSummary & {
  content: string | null;
  publishedAt: string | null;
};

export type NewEnquiry = {
  name: string;
  email?: string;
  phone: string;
  subject?: string;
  message: string;
};

export const siteContentService = {
  getBanners: (placement = "home"): Promise<SiteBanner[]> =>
    apiRequest<SiteBanner[]>(`/api/v1/banners?placement=${encodeURIComponent(placement)}`),

  getPages: (): Promise<SiteContentPageSummary[]> =>
    apiRequest<SiteContentPageSummary[]>("/api/v1/pages"),

  getPage: (slug: string): Promise<SiteContentPage> =>
    apiRequest<SiteContentPage>(`/api/v1/pages/${encodeURIComponent(slug)}`),

  submitEnquiry: (enquiry: NewEnquiry): Promise<{ id: string }> =>
    apiRequest<{ id: string }>("/api/v1/enquiries", { method: "POST", body: enquiry })
};
