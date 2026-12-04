export default function BookDetailsSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-4 w-40 rounded bg-slate-200" />

      <section className="grid gap-6 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-[14rem_1fr]">
        <div className="aspect-[2/3] w-full max-w-[14rem] rounded-xl bg-slate-200" />

        <div className="space-y-4">
          <div className="h-6 w-24 rounded-full bg-slate-200" />
          <div className="h-9 w-3/4 rounded bg-slate-200" />
          <div className="h-5 w-48 rounded bg-slate-200" />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-20 rounded bg-slate-200" />
                <div className="h-4 w-16 rounded bg-slate-200" />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-200" />
            <div className="h-4 w-2/3 rounded bg-slate-200" />
          </div>

          <div className="h-12 w-48 rounded-xl bg-slate-200" />
        </div>
      </section>
    </div>
  );
}
