import { useEffect, useMemo, useState } from "react";
import { Library, ListChecks, CreditCard, UserCog, BookOpen, CalendarDays, Check } from "lucide-react";
import WelcomeBanner from "../../components/member/WelcomeBanner";
import QuickActionCard from "../../components/member/QuickActionCard";
import StatCard from "../../components/member/StatCard";
import LoansTable from "../../components/member/LoansTable";
import DueReminderCard from "../../components/member/DueReminderCard";
import RecommendedBooks from "../../components/member/RecommendedBooks";
import { finesAPI } from "../../api";
import { useAuthStore } from "../../store/useAuthStore";
import { useBookStore, availableCopies } from "../../store/useBookStore";
import { useLoanStore, displayStatus, daysOverdue } from "../../store/useLoanStore";
import DashboardSkeleton from "../../components/common/DashboardSkeleton";

const quickActions = [
  { to: "/member/books", Icon: Library, title: "Browse Books", text: "Find your next read" },
  { to: "/member/loans", Icon: ListChecks, title: "My Borrowed Books", text: "Check your loans" },
  { to: "/member/fines", Icon: CreditCard, title: "Pay Fine", text: "Settle outstanding fines" },
  { to: "/member/profile", Icon: UserCog, title: "Update Profile", text: "Keep your info current" },
];

const DAY = 86400000;
const fmt = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "";
const peso = (n) => `₱${Number(n || 0).toLocaleString()}`;

export default function MemberDashboard() {
  const user = useAuthStore((s) => s.user);
  const books = useBookStore((s) => s.books);
  const allLoans = useLoanStore((s) => s.loans);
  const fetchBooks = useBookStore((s) => s.fetchBooks);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [outstandingFines, setOutstandingFines] = useState(0);
  const [now, setNow] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");
      setWarning("");
      setNow(Date.now());

      const tasks = [
        { label: "the book catalog", promise: fetchBooks() },
        {
          label: "your loans",
          promise: user ? fetchLoans({ user_id: user.id }) : Promise.resolve(),
        },
        {
          label: "your fines",
          promise: user ? finesAPI.list() : Promise.resolve({ data: {} }),
        },
      ];

      const results = await Promise.allSettled(tasks.map((task) => task.promise));
      if (cancelled) return;

      const failures = tasks
        .filter((_, index) => results[index].status === "rejected")
        .map((task) => task.label);

      if (failures.length === tasks.length) {
        setError("Failed to load your dashboard.");
      } else if (failures.length > 0) {
        setWarning(`Some data could not be loaded: ${failures.join(", ")}.`);
      }

      const finesResult = results[2];
      if (finesResult.status === "fulfilled") {
        const finesData = finesResult.value?.data || {};
        setOutstandingFines(
          Number(finesData.outstanding_total || 0) +
            Number(finesData.estimated_total || 0)
        );
      }

      setLoading(false);
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [fetchBooks, fetchLoans, user, reloadKey]);

  const myLoans = useMemo(
    () => allLoans.filter((l) => l.userId === user?.id),
    [allLoans, user]
  );

  const stats = useMemo(
    () => ({
      borrowed: myLoans.filter((l) => ["Borrowed", "Returned"].includes(l.status)).length,
      active: myLoans.filter((l) => l.status === "Borrowed").length,
      available: books.filter((b) => availableCopies(b) > 0).length,
    }),
    [myLoans, books]
  );

  const currentLoans = useMemo(
    () =>
      myLoans
        .filter((l) => ["Pending", "Borrowed"].includes(l.status))
        .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt))
        .slice(0, 5)
        .map((l) => ({
          id: l.id,
          title: l.title,
          author: l.author,
          category: l.category,
          cover: l.cover,
          borrowed: fmt(l.borrowedAt),
          due: fmt(l.dueDate),
          status: displayStatus(l),
        })),
    [myLoans]
  );

  const reminder = useMemo(() => {
    const soon = myLoans
      .filter((l) => l.status === "Borrowed" && l.dueDate)
      .filter((l) => new Date(l.dueDate).getTime() - now <= 3 * DAY)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    if (soon.length === 0) return null;
    return {
      count: soon.length,
      title: soon[0].title,
      due: fmt(soon[0].dueDate),
      overdue: daysOverdue(soon[0], now) > 0,
    };
  }, [myLoans, now]);

  const recommended = useMemo(() => {
    const held = new Set(
      myLoans.filter((l) => ["Pending", "Borrowed"].includes(l.status)).map((l) => String(l.bookId))
    );
    return books
      .map((b) => ({ ...b, free: availableCopies(b) }))
      .filter((b) => b.free > 0 && !held.has(String(b.id)))
      .sort((a, b) => b.free - a.free || a.title.localeCompare(b.title))
      .slice(0, 3);
  }, [books, myLoans]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 rounded-xl bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-900"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <WelcomeBanner name={user?.name?.split(" ")[0]} />

      {warning && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <span>{warning}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="rounded-lg border border-amber-300 px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4">
        {quickActions.map((action) => (
          <QuickActionCard key={action.title} {...action} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard Icon={BookOpen} value={stats.borrowed} label="Total Borrowed" tone="slate" />
            <StatCard Icon={CalendarDays} value={stats.active} label="Active Loans" tone="purple" />
            <StatCard Icon={Check} value={stats.available} label="Available Titles" tone="green" />
            <StatCard Icon={CreditCard} value={peso(outstandingFines)} label="Fines Due" tone="red" />
          </div>
          <LoansTable loans={currentLoans} />
        </div>

        <div className="space-y-5">
          <DueReminderCard reminder={reminder} />
          <RecommendedBooks books={recommended} />
        </div>
      </div>
    </div>
  );
}
