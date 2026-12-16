export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-6" aria-busy="true" aria-label="Cargando panel">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-beige-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-beige-200 bg-ivory-100" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-beige-200 bg-ivory-100" />
        <div className="h-72 animate-pulse rounded-xl border border-beige-200 bg-ivory-100" />
      </div>
    </div>
  );
}