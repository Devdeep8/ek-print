"use client";

import { useParams } from "next/navigation";
import { CmsContentPageView } from "@/views/content/CmsContentPageView";

export default function CmsPage() {
  const { slug } = useParams<{ slug: string }>();
  return <CmsContentPageView key={slug} slug={slug} />;
}
