import { useEffect, useState } from "react";
import { BookOpen, Users, ClipboardList, Calendar, CreditCard } from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { reportsAPI } from "../../api";
import WelcomeBanner from "../../components/member/WelcomeBanner";

const statCards = [
  { Icon: BookOpen, label: "Total Books", key: "total_books", tone: "slate" },
  { Icon: Users, label: "Total Members", key: "total_members", tone: "purple" },
  { Icon: ClipboardList, label: "Pending Requests", key: "pending_requests", tone: "amber" },
  { Icon: Calendar, label: "Active Loans", key: "active_loans", tone: "green" },
  { Icon: CreditCard, label: "Total Fines", key: "total_fines", tone: "red" },
];

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsAPI.get().then((r) => {
      setReports(r.data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="py-10 text-center">
        <p className="text-slate-500">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <WelcomeBanner
        name={user?.name?.split(" ")[0]}
        heading={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}!`}
        subtitle="Manage the library catalog, members, and borrow requests."
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => {
          const value = reports?.[card.key] ?? 0;
          return (
            <div key={card.label} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{card.label}</p>
                  <p className="text-3xl font-extrabold text-slate-900">{value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <card.Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a
              href="/admin/books"
              className="block px-4 py-3 rounded-xl bg-slate-800 text-white font-medium text-center hover:bg-slate-900 transition"
            >
              Manage Books
            </a>
            <a
              href="/admin/members"
              className="block px-4 py-3 rounded-xl bg-slate-800 text-white font-medium text-center hover:bg-slate-900 transition"
            >
              Manage Members
            </a>
            <a
              href="/admin/loans"
              className="block px-4 py-3 rounded-xl bg-slate-800 text-white font-medium text-center hover:bg-slate-900 transition"
            >
              Process Requests & Returns
            </a>
            <a
              href="/admin/settings"
              className="block px-4 py-3 rounded-xl bg-slate-800 text-white font-medium text-center hover:bg-slate-900 transition"
            >
              Reports & Settings
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
