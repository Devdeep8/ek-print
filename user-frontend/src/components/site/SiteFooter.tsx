"use client";

// src/components/site/SiteFooter.tsx
// Public storefront footer: forest band with categories, support info and
// the ONLY language control in the app (small text link, per brand direction).
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/catalog.data";
import { siteContentService, type SiteContentPageSummary } from "@/services/site-content.service";

export function SiteFooter() {
  const { t, lang, setLang } = useLanguage();
  const [contentPages, setContentPages] = useState<SiteContentPageSummary[]>([]);
  const [contentPagesError, setContentPagesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void siteContentService.getPages().then((pages) => {
      if (active) setContentPages(pages);
    }).catch((cause: unknown) => {
      if (active) setContentPagesError(cause instanceof Error ? cause.message : "Unable to load website pages.");
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="bg-forest text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <p className="font-display text-lg font-bold">EK Print</p>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{t("footer.tagline")}</p>
            <p className="mt-4 text-xs text-white/50">{t("common.tagline")}</p>
          </div>

          <div>
            <p className="text-sm font-semibold">{t("footer.categoriesTitle")}</p>
            <ul className="mt-3 space-y-2">
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link href="/#categories" className="text-sm text-white/70 transition-colors hover:text-white">
                    {lang === "hi" ? c.nameHi : c.nameEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold">{t("footer.supportTitle")}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>{t("footer.linkFaqs")}</li>
              <li>{t("footer.linkShipping")}</li>
              <li>{t("footer.linkReturns")}</li>
              <li>{t("footer.linkPrivacy")}</li>
              <li>{t("footer.linkTerms")}</li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">Contact us</Link>
              </li>
              {contentPages.map((page) => (
                <li key={page.id}>
                  <Link href={`/pages/${encodeURIComponent(page.slug)}`} className="transition-colors hover:text-white">
                    {page.title}
                  </Link>
                </li>
              ))}
              {contentPagesError && <li className="text-xs text-white/50">{contentPagesError}</li>}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold">{t("footer.contactTitle")}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>{t("footer.contactEmail")}</li>
              <li>{t("footer.contactHours")}</li>
              <li>
                <Link href="/bulk-orders" className="text-ek-orange-soft/90 underline-offset-4 transition-colors hover:text-white hover:underline">
                  {t("footer.bulkOrders")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-white/60">© 2026 EK Print. {t("footer.rights")}</p>
          <button
            type="button"
            onClick={() => setLang(lang === "hi" ? "en" : "hi")}
            className="text-xs font-medium text-white/60 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            {t("common.languageName")}
          </button>
        </div>
      </div>
    </footer>
  );
}
