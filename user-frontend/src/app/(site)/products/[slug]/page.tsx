import type { Metadata } from "next";
import { ProductView } from "@/views/catalog/ProductView";

export const metadata: Metadata = {
  title: "Product details",
};

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variantId?: string; designId?: string; quantity?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <ProductView slug={slug} selection={query} />;
}
