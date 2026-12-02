"use client";

// src/components/site/SiteHeader.tsx
// Public storefront header: logo, category nav, sign-in. Compact, modern
// e-commerce chrome — no oversized controls, no language switcher here
// (footer-only language control).
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { authStore, useAuthStore } from "@/store/auth.store";

export function SiteHeader() {
  const { t } = useLanguage();
  const { hydrated, authenticated, user } = useAuthStore();

  const navItems = [
    { href: "/categories/corporate-stationery", label: t("nav.stationery") },
    { href: "/categories/marketing-materials", label: t("nav.marketing") },
    { href: "/categories/corporate-identity", label: t("nav.identity") },
    { href: "/categories/packaging", label: t("nav.packaging") },
    { href: "/categories/labels-stickers", label: t("nav.labels") },
    { href: "/categories/custom-printing", label: t("nav.custom") },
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
          {!hydrated ? (
            <span className="h-9 w-20 animate-pulse rounded-md bg-surface" aria-hidden="true" />
          ) : authenticated && user ? (
            <details className="group relative">
              <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border bg-card px-3 text-sm font-medium hover:bg-surface [&::-webkit-details-marker]:hidden">
                <UserRound className="size-4 text-brand" aria-hidden="true" />
                <span className="max-w-28 truncate">{user.name}</span>
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border bg-card p-2 shadow-[var(--shadow-card)]">
                <div className="border-b px-3 py-2">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Link
                  href="/dashboard"
                  className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-surface"
                >
                  <UserRound className="size-4" aria-hidden="true" />
                  {t("header.profile")}
                </Link>
                <button
                  type="button"
                  onClick={() => void authStore.logout()}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {t("header.logout")}
                </button>
              </div>
            </details>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-dark"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
