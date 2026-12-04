export default function TableSkeleton({
  showTitle = true,
  showSubtitle = true,
  tabs = 0,
  columns = 6,
  rows = 6,
  showCover = false,
}) {
  return (
    <div className="animate-pulse space-y-5">
      {(showTitle || showSubtitle) && (
        <div className="space-y-2">
          {showTitle && <div className="h-7 w-56 rounded-lg bg-slate-200" />}
          {showSubtitle && <div className="h-4 w-72 max-w-full rounded bg-slate-200" />}
        </div>
      )}

      {tabs > 0 && (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: tabs }).map((_, i) => (
            <div key={i} className="h-8 w-20 rounded-full bg-slate-200" />
          ))}
        </div>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="h-10 rounded-lg bg-slate-200" />

        <div className="mt-4 space-y-4">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-slate-100 py-4">
              {showCover && <div className="h-10 w-7 shrink-0 rounded bg-slate-200" />}

              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-slate-200" />
              </div>

              {Array.from({ length: Math.max(columns - 3, 0) }).map((_, j) => (
                <div key={j} className="hidden h-4 w-20 rounded bg-slate-200 md:block" />
              ))}

              <div className="h-6 w-20 rounded-full bg-slate-200" />
              <div className="h-8 w-16 rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
