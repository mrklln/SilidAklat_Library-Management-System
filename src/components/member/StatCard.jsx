
const tones = {
  slate: { icon: "bg-slate-700 text-white", wave: "text-blue-100" },
  purple: { icon: "bg-indigo-500 text-white", wave: "text-indigo-100" },
  amber: { icon: "bg-amber-500 text-white", wave: "text-amber-100" },
  green: { icon: "bg-green-600 text-white", wave: "text-green-100" },
  red: { icon: "bg-red-600 text-white", wave: "text-red-100" },
};

export default function StatCard({ Icon, value, label, tone = "slate" }) {
  const t = tones[tone];

  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl bg-white p-4 shadow-sm">
      <div className="relative z-10 flex min-w-0 items-center gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${t.icon}`}
        >
          <Icon className="h-6 w-6" />
        </span>

        <div className="min-w-0">
          <p className="truncate text-3xl font-extrabold leading-tight text-slate-900">
            {value}
          </p>
          <p className="text-sm leading-tight text-slate-600">
            {label}
          </p>
        </div>
      </div>

      <svg
        className={`pointer-events-none absolute bottom-0 right-0 h-16 w-3/4 ${t.wave}`}
        viewBox="0 0 200 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0,60 C50,50 70,10 110,25 C150,40 170,20 200,10 L200,60 Z"
        />
      </svg>
    </div>
  );
}
