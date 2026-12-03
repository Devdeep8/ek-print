// src/app/(site)/bulk-orders/page.tsx
// B2B / Bulk Orders landing — placeholder until the quote request form
// (Phase 4 quote module) is live. Linked from the header and home business band.
import Link from "next/link";

export default function BulkOrdersPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight">Bulk Orders & Business Printing</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Corporate stationery, employee ID cards, custom packaging and recurring
          print programs — with dedicated business pricing. Send us your
          requirements and quantity and our team will follow up. You can also email{" "}
          <a href="mailto:hello@ekprint.in" className="font-medium text-brand hover:text-brand-dark">
            hello@ekprint.in
          </a>{" "}
          with your requirement and quantity.
        </p>
        <Link
          href="/contact"
          className="mt-6 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
        >
          Send an enquiry
        </Link>
        <Link
          href="/"
          className="ml-3 mt-6 inline-flex h-9 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-muted"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
