export default function ProductLoading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12" aria-label="Loading product">
      <div className="h-4 w-44 animate-pulse rounded bg-surface" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-[4/3] animate-pulse rounded-xl border bg-surface" />
          <div className="mt-5 h-8 w-2/3 animate-pulse rounded bg-surface" />
          <div className="mt-3 h-4 w-full animate-pulse rounded bg-surface" />
        </div>
        <div className="space-y-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="rounded-xl border p-4">
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface" />
              <div className="mt-4 h-10 w-full animate-pulse rounded bg-surface" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
