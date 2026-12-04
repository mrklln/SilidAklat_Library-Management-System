import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, BookOpen, CheckCircle2, CreditCard, Wallet } from "lucide-react";
import ConfirmModal from "../../components/common/ConfirmModal";
import Pagination from "../../components/common/Pagination";
import StatCard from "../../components/member/StatCard";
import { finesAPI } from "../../api";

const PAGE_SIZE = 8;

const peso = (n) => `₱${Number(n || 0).toLocaleString()}`;

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    : "-";

const emptyData = {
  fines: [],
  outstanding_total: 0,
  paid_total: 0,
  fine_per_day: 5,
  estimated_fines: [],
  estimated_total: 0,
};

function MemberFinesSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-lg bg-slate-200" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-200" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="mt-5 h-7 w-24 rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <section className="rounded-2xl bg-amber-50 p-5">
        <div className="h-6 w-48 rounded bg-amber-200" />
        <div className="mt-3 h-4 w-72 max-w-full rounded bg-amber-200" />

        <div className="mt-5 space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-amber-200 py-4">
              <div className="h-4 flex-1 rounded bg-amber-200" />
              <div className="h-4 w-24 rounded bg-amber-200" />
              <div className="h-4 w-20 rounded bg-amber-200" />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="h-6 w-36 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-64 rounded bg-slate-200" />

        <div className="mt-5 space-y-4">
          <div className="h-10 rounded-lg bg-slate-200" />

          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-slate-100 py-4">
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-slate-200" />
              </div>
              <div className="h-4 w-20 rounded bg-slate-200" />
              <div className="h-4 w-16 rounded bg-slate-200" />
              <div className="h-8 w-20 rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MemberFines() {
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [unpaidPage, setUnpaidPage] = useState(1);
  const [paidPage, setPaidPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    const loadFines = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const result = await finesAPI.list();
        if (cancelled) return;
        setData({ ...emptyData, ...result.data });
        setLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message || "Failed to load your fines."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadFines();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const confirmPay = async () => {
    if (!selected || paying) return;

    setPaying(true);
    setPayError("");

    try {
      await finesAPI.pay(selected.loanId);
      setNotice(`Fine paid for "${selected.title}".`);
      setSelected(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setPayError(
        err.response?.data?.message || "Failed to pay the fine."
      );
    } finally {
      setPaying(false);
    }
  };

  const unpaid = data.fines.filter((fine) => !fine.paid);
  const paid = data.fines.filter((fine) => fine.paid);
  const hasFines = data.fines.length > 0 || data.estimated_fines.length > 0;

  const unpaidPages = Math.max(1, Math.ceil(unpaid.length / PAGE_SIZE));
  const safeUnpaidPage = Math.min(unpaidPage, unpaidPages);
  const unpaidVisible = unpaid.slice(
    (safeUnpaidPage - 1) * PAGE_SIZE,
    safeUnpaidPage * PAGE_SIZE
  );

  const paidPages = Math.max(1, Math.ceil(paid.length / PAGE_SIZE));
  const safePaidPage = Math.min(paidPage, paidPages);
  const paidVisible = paid.slice(
    (safePaidPage - 1) * PAGE_SIZE,
    safePaidPage * PAGE_SIZE
  );

  if (loading && !loaded) {
    return <MemberFinesSkeleton />;
  }

  if (loadError && !loaded) {
    return (
      <div className="py-20 text-center">
        <p className="text-red-600">{loadError}</p>
        <button
          type="button"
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
        <h1 className="text-2xl font-bold text-slate-900">My Fines</h1>
        <p className="text-slate-600">
          Settle fines for late returns. The current rate is {peso(data.fine_per_day)} per overdue day.
        </p>
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </p>
      )}

      {loadError && loaded && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="rounded-lg border border-red-200 px-3 py-1 font-semibold text-red-800 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard Icon={CreditCard} value={peso(data.outstanding_total)} label="Outstanding Fines" tone="red" />
        <StatCard Icon={AlertTriangle} value={peso(data.estimated_total)} label="Estimated (Overdue)" tone="purple" />
        <StatCard Icon={CheckCircle2} value={peso(data.paid_total)} label="Total Paid" tone="green" />
      </div>

      {!hasFines ? (
        <section className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <Wallet className="mx-auto h-14 w-14 text-slate-400" strokeWidth={1.6} />
          <h2 className="mt-3 text-xl font-bold text-slate-900">No fines</h2>
          <p className="mt-1 text-slate-600">You have no overdue or unpaid fines. Keep returning books on time.</p>
          <Link
            to="/member/loans"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            <BookOpen className="h-4 w-4" /> View My Loans
          </Link>
        </section>
      ) : (
        <>
          {data.estimated_fines.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold text-amber-900">
                <AlertTriangle className="h-5 w-5" /> Currently Overdue
              </h2>
              <p className="mt-1 text-sm text-amber-800">
                These books are still borrowed. The final fine is recorded when you return them.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead className="text-amber-900">
                    <tr>
                      <th className="px-3 py-2 font-medium">Book</th>
                      <th className="px-3 py-2 font-medium">Due Date</th>
                      <th className="px-3 py-2 font-medium">Days Late</th>
                      <th className="px-3 py-2 text-right font-medium">Estimated Fine</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-200/70">
                    {data.estimated_fines.map((fine) => (
                      <tr key={fine.loanId}>
                        <td className="px-3 py-3">
                          <span className="block font-medium text-amber-950">{fine.title}</span>
                          <span className="block text-xs text-amber-800">{fine.author}</span>
                        </td>
                        <td className="px-3 py-3 text-amber-900">{formatDate(fine.dueDate)}</td>
                        <td className="px-3 py-3 text-amber-900">{fine.daysOverdue}</td>
                        <td className="px-3 py-3 text-right font-semibold text-amber-950">{peso(fine.estimatedFine)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Link
                to="/member/loans"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-950"
              >
                <BookOpen className="h-4 w-4" /> Return an Overdue Book
              </Link>
            </section>
          )}

          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Unpaid Fines</h2>
            <p className="text-sm text-slate-600">Pay a fine to mark it as settled.</p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[38rem] text-left text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="rounded-l-lg px-3 py-2.5 font-medium">Book</th>
                    <th className="px-3 py-2.5 font-medium">Due Date</th>
                    <th className="px-3 py-2.5 font-medium">Returned</th>
                    <th className="px-3 py-2.5 font-medium">Fine</th>
                    <th className="rounded-r-lg px-3 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unpaidVisible.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                        You have no unpaid fines.
                      </td>
                    </tr>
                  ) : (
                    unpaidVisible.map((fine) => (
                      <tr key={fine.loanId}>
                        <td className="px-3 py-3">
                          <span className="block font-medium text-slate-900">{fine.title}</span>
                          <span className="block text-xs text-slate-500">{fine.author}</span>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{formatDate(fine.dueDate)}</td>
                        <td className="px-3 py-3 text-slate-700">{formatDate(fine.returnedAt)}</td>
                        <td className="px-3 py-3 font-semibold text-red-600">{peso(fine.fine)}</td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setPayError("");
                              setSelected(fine);
                            }}
                            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900"
                          >
                            Pay Fine
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={safeUnpaidPage}
              pageSize={PAGE_SIZE}
              total={unpaid.length}
              onChange={setUnpaidPage}
            />
          </section>

          {paid.length > 0 && (
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">Payment History</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="rounded-l-lg px-3 py-2.5 font-medium">Book</th>
                      <th className="px-3 py-2.5 font-medium">Amount</th>
                      <th className="rounded-r-lg px-3 py-2.5 font-medium">Paid On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paidVisible.map((fine) => (
                      <tr key={fine.loanId}>
                        <td className="px-3 py-3">
                          <span className="block font-medium text-slate-900">{fine.title}</span>
                          <span className="block text-xs text-slate-500">{fine.author}</span>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{peso(fine.paidAmount || fine.fine)}</td>
                        <td className="px-3 py-3 text-slate-700">{formatDate(fine.paidAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={safePaidPage}
                pageSize={PAGE_SIZE}
                total={paid.length}
                onChange={setPaidPage}
              />
            </section>
          )}
        </>
      )}

      <ConfirmModal
        open={!!selected}
        title="Pay this fine?"
        message={
          selected
            ? `Pay ${peso(selected.fine)} for "${selected.title}"? This demo marks the fine as settled.`
            : ""
        }
        error={payError}
        confirmText={paying ? "Paying..." : "Pay Fine"}
        confirmDisabled={paying}
        onConfirm={confirmPay}
        onCancel={() => {
          if (paying) return;
          setPayError("");
          setSelected(null);
        }}
      />
    </div>
  );
}
