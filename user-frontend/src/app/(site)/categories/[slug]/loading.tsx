export default function CategoryLoading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14" aria-label="Loading category">
      <div className="h-4 w-32 animate-pulse rounded bg-surface" />
      <div className="mt-6 h-10 w-2/3 animate-pulse rounded bg-surface" />
      <div className="mt-3 h-4 w-40 animate-pulse rounded bg-surface" />
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border bg-card">
            <div className="aspect-[4/3] animate-pulse bg-surface" />
            <div className="space-y-2 p-3">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
