"use client";

import { useState } from "react";
import { IconUpload } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GenericResourceView } from "@/views/AdminCommerce/GenericResourceView";
import { adminCommerce } from "@/services/admin-commerce.service";

type BulkImportResult = Awaited<ReturnType<typeof adminCommerce.bulkImport>>;

export default function ProductsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<BulkImportResult | { error: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const importFile = async () => {
    if (!file) return;
    setBusy(true);
    try {
      setResult(await adminCommerce.bulkImport(file));
    } catch (cause) {
      setResult({ error: cause instanceof Error ? cause.message : "Bulk import failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <GenericResourceView
        resource="products"
        title="Products"
        description="Manage storefront product details and bulk import catalog rows."
        fields={[
          { key: "categoryId", label: "Category ID", required: true },
          { key: "name", label: "Name", required: true },
          { key: "slug", label: "Slug" },
          { key: "description", label: "Description", type: "textarea" },
          { key: "specJson", label: "Specifications (JSON)", type: "textarea" },
          { key: "baseImage", label: "Base image", type: "image" },
          { key: "imagesJson", label: "Image URLs (JSON)", type: "textarea" },
          { key: "artworkMethods", label: "Artwork methods (comma-separated)" },
          { key: "leadTimeDaysMin", label: "Min lead time (days)", type: "number" },
          { key: "leadTimeDaysMax", label: "Max lead time (days)", type: "number" },
          { key: "isActive", label: "Active", type: "checkbox" },
          { key: "isFeatured", label: "Featured", type: "checkbox" }
        ]}
      />
      <div className="mx-auto max-w-6xl rounded-lg border bg-card p-4">
        <h2 className="font-heading font-semibold">Bulk CSV upload</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Columns: name, slug, category_slug or category_id, description, spec_json, base_image,
          images_json, artwork_methods, lead_time_days_min, lead_time_days_max, is_active, is_featured
        </p>
        <div className="flex flex-wrap gap-2">
          <Input
            type="file"
            accept=".csv,text/csv"
            onChange={event => setFile(event.target.files?.[0] || null)}
            className="max-w-sm"
          />
          <Button onClick={importFile} disabled={!file || busy}>
            <IconUpload />
            Import CSV
          </Button>
        </div>
        {result && (
          <pre className="mt-3 max-h-40 overflow-auto rounded-md bg-muted p-3 text-xs">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
