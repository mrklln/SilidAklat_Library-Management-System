import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Undo2, Library } from "lucide-react";
import ConfirmModal from "../../components/common/ConfirmModal";
import BookCover from "../../components/common/BookCover";
import Pagination from "../../components/common/Pagination";
import { finesAPI } from "../../api";
import { useAuthStore } from "../../store/useAuthStore";
import {
  useLoanStore,
  displayStatus,
  daysOverdue,
} from "../../store/useLoanStore";
import { useNotificationStore } from "../../store/useNotificationStore";

const TABS = ["All", "Pending", "Borrowed", "Overdue", "Returned"];
const PAGE_SIZE = 8;

const statusStyles = {
  Pending: "bg-amber-100 text-amber-700",
  Borrowed: "bg-green-100 text-green-700",
  Overdue: "bg-red-100 text-red-700",
  Returned: "bg-slate-200 text-slate-600",
  Rejected: "bg-red-100 text-red-700",
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    : "-";

const peso = (n) =>
  n == null ? "—" : `₱${Number(n || 0).toLocaleString()}`;

function MemberLoansSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 w-20 rounded-full bg-slate-200" />
          ))}
        </div>

        <div className="mt-5 space-y-4">
          <div className="h-10 rounded-lg bg-slate-200" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-slate-100 py-4"
            >
              <div className="h-12 w-10 shrink-0 rounded bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-slate-200" />
              </div>
              <div className="hidden h-4 w-20 rounded bg-slate-200 sm:block" />
              <div className="hidden h-4 w-20 rounded bg-slate-200 md:block" />
              <div className="h-6 w-20 rounded-full bg-slate-200" />
              <div className="h-8 w-16 rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MemberLoans() {
  const user = useAuthStore((s) => s.user);
  const allLoans = useLoanStore((s) => s.loans);
  const returnBook = useLoanStore((s) => s.returnBook);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);
  const addNotification = useNotificationStore((s) => s.add);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [finePerDay, setFinePerDay] = useState(null);
  const [estimatedByLoan, setEstimatedByLoan] = useState({});
  const [tab, setTab] = useState("All");
  const [page, setPage] = useState(1);
  const [returning, setReturning] = useState(null);
  const [returningBusy, setReturningBusy] = useState(false);
  const [returningError, setReturningError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setWarning("");

      const results = await Promise.allSettled([
        fetchLoans({ user_id: user.id }),
        finesAPI.list(),
      ]);
      if (cancelled) return;

      if (results[0].status === "rejected") {
        setError(
          results[0].reason?.response?.data?.message ||
            results[0].reason?.message ||
            "Failed to load loans."
        );
        setLoading(false);
        return;
      }

      if (results[1].status === "fulfilled") {
        const finesData = results[1].value?.data || {};
        setFinePerDay(Number(finesData.fine_per_day) || null);
        setEstimatedByLoan(
          Object.fromEntries(
            (finesData.estimated_fines || []).map((fine) => [
              String(fine.loanId),
              fine.estimatedFine,
            ])
          )
        );
      } else {
        setFinePerDay(null);
        setEstimatedByLoan({});
        setWarning("Fine estimates could not be loaded. Fines will be calculated when you return a book.");
      }

      setLoading(false);
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [user, fetchLoans, reloadKey]);

  const loans = useMemo(
    () =>
      allLoans
        .filter((l) => l.userId === user?.id)
        .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)),
    [allLoans, user]
  );

  const counts = useMemo(() => {
    const c = { All: loans.length };
    TABS.slice(1).forEach(
      (t) => (c[t] = loans.filter((l) => displayStatus(l) === t).length)
    );
    return c;
  }, [loans]);

  const filtered = useMemo(
    () =>
      tab === "All"
        ? loans
        : loans.filter((l) => displayStatus(l) === tab),
    [loans, tab]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const returningFine = returning
    ? estimatedByLoan[String(returning.id)] ??
      (finePerDay != null ? daysOverdue(returning) * finePerDay : null)
    : null;

  const confirmReturn = async () => {
    if (!returning || returningBusy) return;

    setReturningError("");
    setNotice("");
    setReturningBusy(true);

    const result = await returnBook(returning.id);

    setReturningBusy(false);

    if (!result.ok) {
      setReturningError(result.message || "Return failed.");
      return;
    }

    const msg =
      result.fine > 0
        ? `You returned "${returning.title}". Fine to settle: ${peso(result.fine)}.`
        : `You returned "${returning.title}". Thank you!`;
    setNotice(msg);
    addNotification(msg);
    setReturning(null);
  };

  if (loading) {
    return <MemberLoansSkeleton />;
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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Borrowed Books</h1>
        <p className="text-slate-600">Track your requests, due dates and returns.</p>
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </p>
      )}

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

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                tab === t
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t} <span className="opacity-70">({counts[t]})</span>
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="rounded-l-lg px-3 py-2.5 font-medium">Book</th>
                <th className="px-3 py-2.5 font-medium">Requested</th>
                <th className="px-3 py-2.5 font-medium">Borrowed</th>
                <th className="px-3 py-2.5 font-medium">Due Date</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="rounded-r-lg px-3 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-12 text-center">
                    <p className="text-slate-500">
                      {loans.length === 0
                        ? "You haven't borrowed any books yet."
                        : `No ${tab.toLowerCase()} books.`}
                    </p>
                    {loans.length === 0 && (
                      <Link
                        to="/member/books"
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
                      >
                        <Library className="h-4 w-4" /> Browse Books
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                visible.map((loan) => {
                  const status = displayStatus(loan);
                  const overdueDays = daysOverdue(loan);
                  const canReturn = loan.status === "Borrowed";
                  const overdueFine =
                    estimatedByLoan[String(loan.id)] ??
                    (finePerDay != null ? overdueDays * finePerDay : null);

                  return (
                    <tr key={loan.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <BookCover
                            book={loan}
                            className="h-10 w-7 shrink-0 rounded"
                            showTitle={false}
                          />
                          <span>
                            <span className="block font-medium text-slate-900">{loan.title}</span>
                            <span className="block text-xs text-slate-500">{loan.author}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(loan.requestedAt)}</td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(loan.borrowedAt)}</td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(loan.dueDate)}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            statusStyles[status] || "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {status}
                        </span>
                        {status === "Overdue" && (
                          <p className="mt-1 text-xs text-red-600">
                            {overdueDays} day{overdueDays > 1 ? "s" : ""} late
                            {overdueFine != null ? ` · ${peso(overdueFine)}` : ""}
                          </p>
                        )}
                        {status === "Returned" && loan.fine > 0 && (
                          <p className="mt-1 text-xs text-red-600">Fine: {peso(loan.fine)}</p>
                        )}
                        {status === "Pending" && (
                          <p className="mt-1 text-xs text-slate-500">Waiting for approval</p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {canReturn && (
                          <button
                            type="button"
                            onClick={() => {
                              setReturningError("");
                              setReturning(loan);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900"
                          >
                            <Undo2 className="h-4 w-4" /> Return
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={filtered.length}
          onChange={setPage}
        />
      </section>

      <ConfirmModal
        open={!!returning}
        title="Return this book?"
        message={
          returning
            ? returningFine != null && returningFine > 0
              ? `"${returning.title}" is ${daysOverdue(returning)} day(s) overdue. A fine of ${peso(returningFine)} will be recorded.`
              : `Confirm that you are returning "${returning.title}".`
            : ""
        }
        error={returningError}
        confirmText={returningBusy ? "Returning..." : "Return book"}
        confirmDisabled={returningBusy}
        onConfirm={confirmReturn}
        onCancel={() => {
          if (returningBusy) return;
          setReturningError("");
          setReturning(null);
        }}
      />
    </div>
  );
}
