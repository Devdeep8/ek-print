"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDesignEditor = /^\/products\/[^/]+\/design$/.test(pathname);

  if (isDesignEditor) return <>{children}</>;

  return (
    <>
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
