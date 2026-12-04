import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Users,
  ClipboardList,
  CalendarDays,
  CreditCard,
  Settings,
  Wallet,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { useLoanStore, displayStatus } from "../../store/useLoanStore";
import { reportsAPI, usersAPI } from "../../api";
import WelcomeBanner from "../../components/member/WelcomeBanner";
import QuickActionCard from "../../components/member/QuickActionCard";
import StatCard from "../../components/member/StatCard";
import BookCover from "../../components/common/BookCover";
import DashboardSkeleton from "../../components/common/DashboardSkeleton";

const quickActions = [
  {
    to: "/admin/books",
    Icon: BookOpen,
    title: "Manage Books",
    text: "Add, edit, and remove titles",
  },
  {
    to: "/admin/members",
    Icon: Users,
    title: "Manage Members",
    text: "View members and manage roles",
  },
  {
    to: "/admin/loans",
    Icon: ClipboardList,
    title: "Borrow Requests",
    text: "Approve requests and returns",
  },
  {
    to: "/admin/settings",
    Icon: Settings,
    title: "Reports & Settings",
    text: "Review stats and loan rules",
  },
];

const statusStyles = {
  Pending: "bg-amber-100 text-amber-700",
  Borrowed: "bg-green-100 text-green-700",
  Returned: "bg-slate-200 text-slate-600",
  Overdue: "bg-red-100 text-red-700",
  Rejected: "bg-red-100 text-red-700",
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : "-";

const peso = (n) => `₱${Number(n || 0).toLocaleString()}`;

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const allLoans = useLoanStore((s) => s.loans);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);

  const [reports, setReports] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      setLoading(true);
      setWarning("");

      const [reportsResult, loansResult, membersResult] = await Promise.allSettled([
        reportsAPI.get(),
        fetchLoans(),
        usersAPI.list(),
      ]);

      if (cancelled) return;

      const failures = [];

      if (reportsResult.status === "fulfilled") {
        setReports(reportsResult.value.data);
      } else {
        failures.push("statistics");
      }

      if (membersResult.status === "fulfilled") {
        setMembers(membersResult.value.data || []);
      } else {
        failures.push("members");
      }

      if (loansResult.status === "rejected") {
        failures.push("loans");
      }

      if (failures.length > 0) {
        setWarning(`Some data could not be loaded: ${failures.join(", ")}.`);
      }

      setLoading(false);
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [fetchLoans, reloadKey]);

  const memberNames = useMemo(() => {
    const names = new Map();

    members.forEach((member) => {
      names.set(String(member.id), member.name);
    });

    return names;
  }, [members]);

  const recentLoans = useMemo(
    () =>
      [...allLoans]
        .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt))
        .slice(0, 5),
    [allLoans]
  );

  if (loading) {
    return <DashboardSkeleton admin />;
  }

  return (
    <div className="space-y-5">
      <WelcomeBanner
        name={user?.name?.split(" ")[0]}
        heading={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}!`}
        subtitle="Manage the library catalog, members, and borrow requests."
      />

      {warning && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>{warning}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white transition hover:bg-amber-700"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          Icon={BookOpen}
          value={reports ? reports.total_books ?? 0 : "—"}
          label="Total Books"
          tone="slate"
        />
        <StatCard
          Icon={Users}
          value={reports ? reports.total_members ?? 0 : "—"}
          label="Total Members"
          tone="purple"
        />
        <StatCard
          Icon={ClipboardList}
          value={reports ? reports.pending_requests ?? 0 : "—"}
          label="Pending Requests"
          tone="amber"
        />
        <StatCard
          Icon={CalendarDays}
          value={reports ? reports.active_loans ?? 0 : "—"}
          label="Active Loans"
          tone="green"
        />
        <StatCard
          Icon={CreditCard}
          value={reports ? peso(reports.total_fines) : "—"}
          label="Total Fines"
          tone="red"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((action) => (
          <QuickActionCard key={action.title} {...action} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Recent Activity
            </h2>
            <Link
              to="/admin/loans"
              className="flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="rounded-l-lg px-3 py-2.5 font-medium">Book</th>
                  <th className="px-3 py-2.5 font-medium">Member</th>
                  <th className="px-3 py-2.5 font-medium">Requested</th>
                  <th className="rounded-r-lg px-3 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLoans.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-10 text-center text-slate-500"
                    >
                      No recent activity yet.
                    </td>
                  </tr>
                ) : (
                  recentLoans.map((loan) => {
                    const status = displayStatus(loan);

                    return (
                      <tr key={loan.id}>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <BookCover
                              book={loan}
                              className="h-10 w-7 shrink-0 rounded"
                              showTitle={false}
                            />
                            <span className="font-medium text-slate-900">
                              {loan.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {memberNames.get(String(loan.userId)) ??
                            `Member #${loan.userId}`}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {formatDate(loan.requestedAt)}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              statusStyles[status] ||
                              "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Loan Rules</h2>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <CalendarDays className="h-4 w-4" /> Loan period
                </span>
                <span className="font-semibold text-slate-900">
                  {reports?.loan_days ?? 14} days
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <Wallet className="h-4 w-4" /> Fine per day
                </span>
                <span className="font-semibold text-slate-900">
                  {peso(reports?.fine_per_day ?? 5)}
                </span>
              </div>
            </div>

            <Link
              to="/admin/settings"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
            >
              Edit loan rules <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
