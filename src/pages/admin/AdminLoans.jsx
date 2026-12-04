import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  useLoanStore,
  daysOverdue,
} from "../../store/useLoanStore";
import TableSkeleton from "../../components/common/TableSkeleton";
import ConfirmModal from "../../components/common/ConfirmModal";
import Pagination from "../../components/common/Pagination";
import BookCover from "../../components/common/BookCover";
import { reportsAPI, usersAPI } from "../../api";

const TABS = ["All", "Pending", "Borrowed", "Returned", "Overdue"];
const PAGE_SIZE = 10;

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

export default function AdminLoans() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim().toLowerCase();

  const allLoans = useLoanStore((s) => s.loans);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);
  const approve = useLoanStore((s) => s.approve);
  const reject = useLoanStore((s) => s.reject);
  const returnBook = useLoanStore((s) => s.returnBook);

  const [tab, setTab] = useState("All");
  const [acting, setActing] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [members, setMembers] = useState([]);
  const [finePerDay, setFinePerDay] = useState(5);
  const [pendingAction, setPendingAction] = useState(null);
  const [paging, setPaging] = useState({ key: "All|", page: 1 });

  const loadData = useCallback(async () => {
    const [loansResult, usersResult, reportsResult] = await Promise.allSettled([
      fetchLoans(),
      usersAPI.list(),
      reportsAPI.get(),
    ]);

    if (loansResult.status === "rejected") {
      setLoadError(
        loansResult.reason?.response?.data?.message || "Failed to load loans."
      );
    } else {
      setLoadError("");
    }

    if (usersResult.status === "fulfilled") {
      setMembers(usersResult.value.data || []);
    }

    if (reportsResult.status === "fulfilled") {
      const rate = Number(reportsResult.value.data?.fine_per_day);
      if (Number.isFinite(rate)) setFinePerDay(rate);
    }

    setLoading(false);
  }, [fetchLoans]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const memberNames = useMemo(() => {
    const names = new Map();
    members.forEach((member) => {
      names.set(String(member.id), member.name);
    });
    return names;
  }, [members]);

  const loans = useMemo(
    () =>
      [...allLoans].sort(
        (a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)
      ),
    [allLoans]
  );

  const matchesTab = (loan, activeTab) => {
    if (activeTab === "All") return true;
    if (activeTab === "Overdue") return daysOverdue(loan) > 0;
    return loan.status === activeTab;
  };

  const counts = useMemo(() => {
    const next = { All: loans.length };
    TABS.slice(1).forEach((activeTab) => {
      next[activeTab] = loans.filter((loan) =>
        matchesTab(loan, activeTab)
      ).length;
    });
    return next;
  }, [loans]);

  const visible = loans
    .filter((loan) => matchesTab(loan, tab))
    .filter((loan) => {
      if (!query) return true;
      const memberName = memberNames.get(String(loan.userId)) || "";
      return `${memberName} ${loan.title} ${loan.author}`
        .toLowerCase()
        .includes(query);
    });

  const pageKey = `${tab}|${query}`;
  const rawPage = paging.key === pageKey ? paging.page : 1;
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const page = Math.min(rawPage, totalPages);

  const setPage = (nextPage) => {
    setPaging({ key: pageKey, page: nextPage });
  };

  const pageLoans = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const runAction = async (loanId, action) => {
    setActing(loanId);
    setMsg({ type: "", text: "" });

    try {
      let result;

      if (action === "approve") {
        result = await approve(loanId);
      } else if (action === "reject") {
        result = await reject(loanId);
      } else {
        result = await returnBook(loanId);
      }

      if (!result.ok) {
        setMsg({
          type: "error",
          text: result.message || "Action failed.",
        });
        return;
      }

      if (action === "return") {
        setMsg({
          type: "success",
          text:
            result.fine > 0
              ? `Book returned. Fine: ${peso(result.fine)}`
              : "Book returned.",
        });
      } else {
        setMsg({
          type: "success",
          text:
            action === "approve"
              ? "Request approved."
              : "Request rejected.",
        });
      }
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Action failed.",
      });
    } finally {
      setActing(null);
      setPendingAction(null);
    }
  };

  const requestAction = (loan, action) => {
    if (action === "approve") {
      runAction(loan.id, action);
      return;
    }

    setMsg({ type: "", text: "" });
    setPendingAction({ loan, action });
  };

  const pendingLoan = pendingAction?.loan;
  const pendingFine = pendingLoan
    ? daysOverdue(pendingLoan) * finePerDay
    : 0;
  const pendingMemberName = pendingLoan
    ? memberNames.get(String(pendingLoan.userId)) ||
      `Member #${pendingLoan.userId}`
    : "";

  if (loading) {
    return (
      <TableSkeleton
        showTitle
        showSubtitle
        tabs={5}
        columns={6}
        rows={6}
        showCover
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Borrow Requests & Returns
        </h1>
        <p className="text-slate-600">
          Approve or reject requests, and process returns with fines.
        </p>
      </div>

      {msg.text && (
        <p
          role={msg.type === "error" ? "alert" : "status"}
          className={`rounded-lg px-3 py-2 text-sm ${
            msg.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => {
              setLoadError("");
              setLoading(true);
              loadData();
            }}
            className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white transition hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((currentTab) => (
          <button
            key={currentTab}
            type="button"
            onClick={() => setTab(currentTab)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              tab === currentTab
                ? "bg-slate-800 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {currentTab}{" "}
            <span className="opacity-70">({counts[currentTab]})</span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="rounded-l-lg px-3 py-2.5 font-medium">Member</th>
                <th className="px-3 py-2.5 font-medium">Book</th>
                <th className="px-3 py-2.5 font-medium">Requested</th>
                <th className="px-3 py-2.5 font-medium">Due Date</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="rounded-r-lg px-3 py-2.5 text-right font-medium">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageLoans.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-10 text-center text-slate-500"
                  >
                    {query ? "No loans match your search." : "No loans found."}
                  </td>
                </tr>
              ) : (
                pageLoans.map((loan) => {
                  const overdueDays = daysOverdue(loan);
                  const display =
                    overdueDays > 0 ? "Overdue" : loan.status;
                  const memberName =
                    memberNames.get(String(loan.userId)) ||
                    `Member #${loan.userId}`;

                  return (
                    <tr key={loan.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
                            {memberName.charAt(0).toUpperCase()}
                          </span>
                          <span className="text-slate-700">{memberName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <BookCover
                            book={loan}
                            className="h-10 w-7 shrink-0 rounded"
                            showTitle={false}
                          />
                          <div>
                            <span className="block font-medium text-slate-900">
                              {loan.title}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {loan.author || "-"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {formatDate(loan.requestedAt)}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {formatDate(loan.dueDate)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            statusStyles[display] || "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {display}
                        </span>
                        {overdueDays > 0 && (
                          <p className="mt-1 text-xs text-red-600">
                            Overdue · Fine: {peso(overdueDays * finePerDay)}
                          </p>
                        )}
                        {loan.status === "Returned" && loan.fine > 0 && (
                          <p className="mt-1 text-xs text-red-600">
                            Fine: {peso(loan.fine)}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {loan.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => requestAction(loan, "approve")}
                              disabled={acting !== null}
                              className="mr-2 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => requestAction(loan, "reject")}
                              disabled={acting !== null}
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {loan.status === "Borrowed" && (
                          <button
                            type="button"
                            onClick={() => requestAction(loan, "return")}
                            disabled={acting !== null}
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

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={visible.length}
          onChange={setPage}
        />
      </div>

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === "return"
            ? "Process return?"
            : "Reject request?"
        }
        message={
          pendingAction?.action === "return"
            ? `Return "${pendingLoan?.title}"?${
                pendingFine > 0
                  ? ` A fine of ${peso(pendingFine)} will be recorded.`
                  : ""
              }`
            : `Reject "${pendingLoan?.title}" requested by ${pendingMemberName}?`
        }
        confirmText={
          acting === pendingLoan?.id
            ? pendingAction?.action === "return"
              ? "Processing..."
              : "Rejecting..."
            : pendingAction?.action === "return"
              ? "Process Return"
              : "Reject"
        }
        confirmDisabled={acting === pendingLoan?.id}
        onConfirm={() =>
          pendingAction &&
          runAction(pendingAction.loan.id, pendingAction.action)
        }
        onCancel={() => {
          if (acting === null) setPendingAction(null);
        }}
      />
    </div>
  );
}
