
export default function PageSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-8 w-48 rounded-lg bg-slate-200" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 rounded-xl bg-white shadow-sm"
            />
          ))}
        </div>

        <div className="h-64 rounded-xl bg-white shadow-sm" />
      </div>
    </div>
  );
}
