import { DesignEditorView } from "@/views/editor/DesignEditorView";

export default async function ProductDesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variantId?: string; designId?: string; quantity?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <DesignEditorView slug={slug} requestedVariantId={query.variantId} requestedDesignId={query.designId} requestedQuantity={query.quantity} />;
}
