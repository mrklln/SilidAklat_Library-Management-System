export default function DashboardSkeleton({ admin = false }) {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-36 rounded-2xl bg-slate-200" />

      {admin ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-white shadow-sm" />
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-white shadow-sm" />
            ))}
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
            <div className="h-72 rounded-xl bg-white shadow-sm" />
            <div className="h-40 rounded-xl bg-white shadow-sm" />
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-white shadow-sm" />
            ))}
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-28 rounded-xl bg-white shadow-sm" />
                ))}
              </div>

              <div className="h-64 rounded-xl bg-white shadow-sm" />
            </div>

            <div className="space-y-5">
              <div className="h-40 rounded-xl bg-white shadow-sm" />
              <div className="h-64 rounded-xl bg-white shadow-sm" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
