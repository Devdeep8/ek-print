import type { Metadata } from "next";
import { CategoryView } from "@/views/catalog/CategoryView";

export const metadata: Metadata = {
  title: "Shop by category",
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryView slug={slug} />;
}
