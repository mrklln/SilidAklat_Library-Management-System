export default function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-lg bg-slate-200" />
        <div className="h-4 w-64 max-w-full rounded bg-slate-200" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <aside className="h-fit rounded-2xl bg-white p-6 text-center shadow-sm">
          <div className="mx-auto h-24 w-24 rounded-full bg-slate-200" />
          <div className="mx-auto mt-4 h-5 w-40 rounded bg-slate-200" />
          <div className="mx-auto mt-2 h-4 w-48 max-w-full rounded bg-slate-200" />
          <div className="mx-auto mt-3 h-6 w-20 rounded-full bg-slate-200" />
        </aside>

        <div className="space-y-5">
          {Array.from({ length: 2 }).map((_, i) => (
            <section key={i} className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="h-6 w-48 rounded bg-slate-200" />

              <div className="mt-4 space-y-4">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="space-y-2">
                    <div className="h-4 w-28 rounded bg-slate-200" />
                    <div className="h-12 rounded-xl bg-slate-200" />
                  </div>
                ))}
              </div>

              <div className="mt-4 h-12 w-40 rounded-xl bg-slate-200" />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
