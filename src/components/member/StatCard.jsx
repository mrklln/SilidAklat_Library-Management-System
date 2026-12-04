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
    <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm">
      <div className="relative z-10 flex items-center gap-4">
        <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${t.icon}`}>
          <Icon className="h-8 w-8" />
        </span>
        <div>
          <p className="text-4xl font-extrabold text-slate-900">{value}</p>
          <p className="text-slate-600">{label}</p>
        </div>
      </div>
      <svg
        className={`absolute bottom-0 right-0 h-16 w-3/4 ${t.wave}`}
        viewBox="0 0 200 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path fill="currentColor" d="M0,60 C50,50 70,10 110,25 C150,40 170,20 200,10 L200,60 Z" />
      </svg>
    </div>
  );
}