
export default function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      {/* Welcome banner */}
      <div className="h-36 rounded-2xl bg-slate-200" />

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-white shadow-sm" />
        ))}
      </div>

      {/* Dashboard content */}
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-white shadow-sm" />
            ))}
          </div>

          {/* Loans table */}
          <div className="h-64 rounded-xl bg-white shadow-sm" />
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <div className="h-40 rounded-xl bg-white shadow-sm" />
          <div className="h-64 rounded-xl bg-white shadow-sm" />
        </div>
      </div>
    </div>
  );
}
