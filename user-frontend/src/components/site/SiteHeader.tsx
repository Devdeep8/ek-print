"use client";

// src/components/site/SiteHeader.tsx
// Public storefront header: logo, category nav, sign-in. Compact, modern
// e-commerce chrome — no oversized controls, no language switcher here
// (footer-only language control).
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/lib/i18n";

export function SiteHeader() {
  const { t } = useLanguage();

  const navItems = [
    { href: "/#categories", label: t("nav.stationery") },
    { href: "/#categories", label: t("nav.marketing") },
    { href: "/#categories", label: t("nav.identity") },
    { href: "/#categories", label: t("nav.packaging") },
    { href: "/#categories", label: t("nav.labels") },
    { href: "/bulk-orders", label: t("nav.custom") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center rounded-md focus-visible:outline-2" aria-label="EK Print home">
          <Image src="/images/brand/logo-full.png" alt="EK Print" width={122} height={34} priority className="h-8 w-auto" />
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center gap-5 lg:flex" aria-label="Product categories">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="truncate text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-dark"
          >
            {t("nav.login")}
          </Link>
        </div>
      </div>
    </header>
  );
}
