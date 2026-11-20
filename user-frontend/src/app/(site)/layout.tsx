// src/app/(site)/layout.tsx
// Public storefront shell — no auth. SiteHeader/SiteFooter around every
// public page (home, search, bulk orders, future category/PDP routes).
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
