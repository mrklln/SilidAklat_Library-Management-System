export default function SettingsSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="h-6 w-48 rounded bg-slate-200" />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-4">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="mt-3 h-7 w-12 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-72 max-w-full rounded bg-slate-200" />

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-32 rounded bg-slate-200" />
              <div className="h-12 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>

        <div className="mt-4 h-12 w-40 rounded-xl bg-slate-200" />
      </section>
    </div>
  );
}
