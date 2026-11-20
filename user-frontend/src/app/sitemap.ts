import type { MetadataRoute } from "next";

// Base URL is only set once a real domain is configured — no invented URLs
// go into the world. Without it the sitemap lists just the login page.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) {
    return [{ url: "/login", lastModified: new Date() }];
  }
  const base = SITE_URL.replace(/\/$/, "");
  const routes = ["/login", "/dashboard"];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
  }));
}
