import { useEffect, useMemo, useState } from "react";
import { useLoanStore } from "../../store/useLoanStore";
import { useAuthStore } from "../../store/useAuthStore";
import TableSkeleton from "../../components/common/TableSkeleton";

const TABS = ["All", "Pending", "Borrowed", "Returned", "Overdue"];

const statusStyles = {
  Pending: "bg-amber-100 text-amber-700",
  Borrowed: "bg-green-100 text-green-700",
  Returned: "bg-slate-200 text-slate-600",
  Overdue: "bg-red-100 text-red-700",
  Rejected: "bg-red-100 text-red-700",
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "-";

const peso = (n) => `₱${n.toLocaleString()}`;

export default function AdminLoans() {
  const user = useAuthStore((s) => s.user);
  const allLoans = useLoanStore((s) => s.loans);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);
  const approve = useLoanStore((s) => s.approve);
  const reject = useLoanStore((s) => s.reject);
  const returnBook = useLoanStore((s) => s.returnBook);
  const [tab, setTab] = useState("All");
  const [acting, setActing] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadLoans = async () => {
      try {
        if (user) await fetchLoans();
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLoans();

    return () => {
      cancelled = true;
    };
  }, [user, fetchLoans]);

  const loans = useMemo(
    () =>
      allLoans.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)),
    [allLoans]
  );

  const counts = useMemo(() => {
    const c = { All: loans.length };
    TABS.slice(1).forEach((t) => (c[t] = loans.filter((l) => {
      if (t === "Overdue") return l.status === "Borrowed" && new Date(l.dueDate) < new Date();
      return l.status === t;
    }).length));
    return c;
  }, [loans]);

  const visible = tab === "All"
    ? loans
    : loans.filter((l) => {
      if (tab === "Overdue") return l.status === "Borrowed" && new Date(l.dueDate) < new Date();
      return l.status === tab;
    });

  const handleAction = async (id, action) => {
    setActing(id);
    try {
      if (action === "approve") {
        await approve(id);
        setMsg({ type: "success", text: "Request approved." });
      } else if (action === "reject") {
        await reject(id);
        setMsg({ type: "success", text: "Request rejected." });
      } else if (action === "return") {
        const result = await returnBook(id);
        if (result.ok) {
          setMsg({ type: "success", text: result.fine > 0 ? `Book returned. Fine: ${peso(result.fine)}` : "Book returned." });
        }
      }
    } catch (err) {
      setMsg({ type: "error", text: "Action failed." });
    } finally {
      setActing(null);
    }
  };

  if (loading) {
    return <TableSkeleton showTitle showSubtitle tabs={5} columns={6} rows={6} />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Borrow Requests & Returns</h1>
        <p className="text-slate-600">Approve or reject requests, and process returns with fines.</p>
      </div>

      {msg && (
        <p role={msg.type === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${msg.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {msg.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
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

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-3 py-2.5 font-medium">Member</th>
                <th className="px-3 py-2.5 font-medium">Book</th>
                <th className="px-3 py-2.5 font-medium">Requested</th>
                <th className="px-3 py-2.5 font-medium">Due Date</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-slate-500">
                    No loans found.
                  </td>
                </tr>
              ) : (
                visible.map((loan) => {
                  const overdue = loan.status === "Borrowed" && loan.dueDate && new Date(loan.dueDate) < new Date();
                  const display = overdue ? "Overdue" : loan.status;
                  return (
                    <tr key={loan.id}>
                      <td className="px-3 py-3 text-slate-700">Member #{loan.userId}</td>
                      <td className="px-3 py-3 font-medium text-slate-900">{loan.title}</td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(loan.requestedAt)}</td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(loan.dueDate)}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[display] || "bg-slate-200 text-slate-600"}`}>
                          {display}
                        </span>
                        {overdue && (
                          <p className="mt-1 text-xs text-red-600">
                            Overdue · Fine: {peso(Math.ceil((Date.now() - new Date(loan.dueDate).getTime()) / 86400000) * 5)}
                          </p>
                        )}
                        {loan.status === "Returned" && loan.fine > 0 && (
                          <p className="mt-1 text-xs text-red-600">Fine: {peso(loan.fine)}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {loan.status === "Pending" && (
                          <>
                            <button
                              onClick={() => handleAction(loan.id, "approve")}
                              disabled={acting === loan.id}
                              className="mr-2 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(loan.id, "reject")}
                              disabled={acting === loan.id}
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {loan.status === "Borrowed" && (
                          <button
                            onClick={() => handleAction(loan.id, "return")}
                            disabled={acting === loan.id}
                            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900 disabled:opacity-60"
                          >
                            Process Return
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
      </div>
    </div>
  );
}
