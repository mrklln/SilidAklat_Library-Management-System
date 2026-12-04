
import { create } from "zustand";
import { loansAPI } from "../api";

export const LOAN_DAYS = 14;
export const FINE_PER_DAY = 5;
export const BORROW_OPTIONS = [3, 7, 10, 14];

const DAY = 86400000;

function normalize(loan) {
  if (!loan) return loan;

  return {
    id: loan.id,
    userId: loan.userId ?? loan.user_id,
    bookId: loan.bookId ?? loan.book_id,
    title: loan.title,
    author: loan.author,
    category: loan.category,
    cover: loan.cover ?? loan.coverUrl ?? loan.cover_url ?? "",
    status: loan.status,
    borrowDays: loan.borrowDays ?? loan.borrow_days ?? 14,
    requestedAt: loan.requestedAt ?? loan.requested_at,
    borrowedAt: loan.borrowedAt ?? loan.borrowed_at,
    dueDate: loan.dueDate ?? loan.due_date,
    returnedAt: loan.returnedAt ?? loan.returned_at,
    fine: loan.fine,
  };
}

export function daysOverdue(loan, now = Date.now()) {
  if (loan.status !== "Borrowed" || !loan.dueDate) return 0;

  const days = Math.floor(
    (now - new Date(loan.dueDate).getTime()) / DAY
  );

  return days > 0 ? days : 0;
}

// "Overdue" is worked out from the due date, so it is never stored.
export function displayStatus(loan) {
  return daysOverdue(loan) > 0 ? "Overdue" : loan.status;
}

export const useLoanStore = create((set, get) => ({
  loans: [],

  fetchLoans: async (params) => {
    const result = await loansAPI.list(params);
    const loans = (result.data || []).map(normalize);

    set({ loans });

    return loans;
  },

  requestBorrow: async (book, userId, borrowDays = 14) => {
    const active = get().loans.some(
      (l) =>
        l.userId === userId &&
        l.bookId === book.id &&
        ["Pending", "Borrowed"].includes(l.status)
    );

    if (active) {
      return {
        ok: false,
        message: "You already have this book.",
      };
    }

    if (!BORROW_OPTIONS.includes(Number(borrowDays))) {
      return {
        ok: false,
        message: "Please choose a valid borrowing duration.",
      };
    }

    try {
      const result = await loansAPI.create({
        user_id: userId,
        book_id: book.id,
        borrow_days: Number(borrowDays),
      });

      const loan = normalize(result.data.loan);

      set((s) => ({
        loans: [loan, ...s.loans],
      }));

      return { ok: true };
    } catch (err) {
      const msg =
        err.response?.data?.message || "Request failed.";

      return { ok: false, message: msg };
    }
  },

  approve: async (id) => {
    try {
      const result = await loansAPI.update(id, {
        status: "Borrowed",
      });

      const loan = normalize(result.data);

      set((s) => ({
        loans: s.loans.map((l) =>
          l.id === id ? loan : l
        ),
      }));

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err.response?.data?.message || "Approve failed.",
      };
    }
  },

  reject: async (id) => {
    try {
      const result = await loansAPI.update(id, {
        status: "Rejected",
      });

      const loan = normalize(result.data);

      set((s) => ({
        loans: s.loans.map((l) =>
          l.id === id ? loan : l
        ),
      }));

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err.response?.data?.message || "Reject failed.",
      };
    }
  },

  returnBook: async (id) => {
    try {
      const result = await loansAPI.return(id);
      const loan = normalize(result.data.loan);

      set((s) => ({
        loans: s.loans.map((l) =>
          l.id === id ? loan : l
        ),
      }));

      return {
        ok: true,
        fine: result.data.fine,
      };
    } catch (err) {
      return {
        ok: false,
        message: err.response?.data?.message || "Return failed.",
      };
    }
  },

  // DEV ONLY: moves the due date so you can test overdue fines.
  devBackdate: async (id, days) => {
    const dueDate = new Date(
      Date.now() - days * DAY
    ).toISOString();

    try {
      const result = await loansAPI.update(id, {
        status: "Borrowed",
        due_date: dueDate,
      });

      const loan = normalize(result.data);

      set((s) => ({
        loans: s.loans.map((l) =>
          l.id === id ? loan : l
        ),
      }));
    } catch (err) {
      console.error("devBackdate failed:", err);
    }
  },
}));
