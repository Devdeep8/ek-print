"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/services/api.service";
import { siteContentService, type SiteContentPage } from "@/services/site-content.service";

export function CmsContentPageView({ slug }: { slug: string }) {
  const [page, setPage] = useState<SiteContentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void siteContentService.getPage(slug).then((contentPage) => {
      if (active) setPage(contentPage);
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof ApiError && cause.statusCode === 404
        ? "This page could not be found."
        : cause instanceof Error
          ? cause.message
          : "Unable to load this page.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <main className="mx-auto min-h-[50vh] max-w-4xl px-4 py-16 sm:px-6"><div className="h-8 w-2/3 animate-pulse rounded bg-surface" /><div className="mt-8 h-40 animate-pulse rounded bg-surface" /></main>;
  }

  if (error || !page) {
    return <main className="mx-auto min-h-[50vh] max-w-4xl px-4 py-16 sm:px-6"><h1 className="font-display text-2xl font-bold">{error || "This page could not be found."}</h1></main>;
  }

  return (
    <main className="mx-auto min-h-[50vh] max-w-4xl px-4 py-12 sm:px-6">
      <article>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
        {page.content ? (
          <div
            className="mt-8 space-y-4 text-base leading-7 text-foreground [&_a]:text-brand [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_li]:ml-6 [&_ol]:list-decimal [&_p]:mt-4 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-4 [&_ul]:list-disc"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
        ) : null}
      </article>
    </main>
  );
}
