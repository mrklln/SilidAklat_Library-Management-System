import { Link } from "react-router-dom";
import { Clock, CalendarDays, ArrowRight } from "lucide-react";

export default function DueReminderCard({ reminder }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Clock className="h-6 w-6" /> Due Date Reminder
        </h2>
        <Link
          to="/member/loans"
          className="flex items-center gap-1 text-sm font-medium text-slate-700 hover:underline"
        >
          View All <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {reminder ? (
        <div
          className={`mt-4 flex items-center gap-4 rounded-xl p-4 ${
            reminder.overdue ? "bg-red-50" : "bg-amber-50"
          }`}
        >
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
              reminder.overdue
                ? "bg-red-100 text-red-500"
                : "bg-amber-100 text-amber-600"
            }`}
          >
            <CalendarDays className="h-6 w-6" />
          </span>
          <div>
            <p
              className={`font-bold ${
                reminder.overdue ? "text-red-600" : "text-amber-700"
              }`}
            >
              {reminder.count} Book{reminder.count === 1 ? "" : "s"}{" "}
              {reminder.overdue ? "Overdue" : "Due Soon"}
            </p>
            <p className="text-sm font-medium text-slate-900">{reminder.title}</p>
            <p className="text-sm text-slate-600">Due: {reminder.due}</p>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">
          Nothing is due soon. You're all caught up.
        </p>
      )}
    </section>
  );
}