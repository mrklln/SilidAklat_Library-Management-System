import { Link } from "react-router-dom";
import { History, ArrowRight } from "lucide-react";
import BookCover from "../common/BookCover";

// Statuses from the flowchart: Pending (waiting for admin), Borrowed (approved), Returned, Overdue.
const statusStyles = {
  Pending: "bg-amber-100 text-amber-700",
  Borrowed: "bg-green-100 text-green-700",
  Returned: "bg-slate-200 text-slate-600",
  Overdue: "bg-red-100 text-red-700",
  Rejected: "bg-red-100 text-red-700",
};

export default function LoansTable({ loans = [] }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <History className="h-6 w-6" /> My Current Loans
        </h2>
        <Link
          to="/member/loans"
          className="flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
        >
          View All <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="rounded-l-lg px-3 py-2.5 font-medium">Book Title</th>
              <th className="px-3 py-2.5 font-medium">Author</th>
              <th className="px-3 py-2.5 font-medium">Borrow Date</th>
              <th className="px-3 py-2.5 font-medium">Due Date</th>
              <th className="rounded-r-lg px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loans.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-10 text-center text-slate-500">
                  You have no loans yet.
                </td>
              </tr>
            ) : (
              loans.map((loan) => (
                <tr key={loan.id}>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <BookCover
                        book={loan}
                        className="h-10 w-7 shrink-0 rounded"
                        showTitle={false}
                      />
                      <span className="font-medium text-slate-900">{loan.title}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-700">{loan.author}</td>
                  <td className="px-3 py-3 text-slate-700">{loan.borrowed || "-"}</td>
                  <td className="px-3 py-3 text-slate-700">{loan.due || "-"}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[loan.status] || "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {loan.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}