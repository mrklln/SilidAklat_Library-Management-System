import { Router } from "express";
import { authenticateToken } from "../middleware/auth.js";
import { queryAll, queryOne, queryRun, getSetting } from "../db.js";

const router = Router();
const DAY = 86400000;

function value(row, camelKey, snakeKey) {
  return row[camelKey] ?? row[snakeKey];
}

function daysOverdue(dueDate) {
  const due = new Date(dueDate).getTime();
  if (!Number.isFinite(due)) return 0;
  return Math.max(0, Math.floor((Date.now() - due) / DAY));
}

router.get("/", authenticateToken, async (req, res) => {
  try {
    const rows = await queryAll(
      `SELECT l.id AS loan_id, l.book_id, l.user_id, l.fine, l.returned_at, l.due_date,
              b.title, b.author,
              fp.id AS payment_id, fp.amount AS paid_amount, fp.paid_at
       FROM loans l
       LEFT JOIN books b ON l.book_id = b.id
       LEFT JOIN fine_payments fp ON fp.loan_id = l.id
       WHERE l.user_id = ? AND l.fine > 0
       ORDER BY l.returned_at DESC`,
      [req.user.id]
    );

    const fines = rows.map((row) => {
      const paidAmount = Number(value(row, "paidAmount", "paid_amount") || 0);
      return {
        loanId: Number(value(row, "loanId", "loan_id")),
        bookId: Number(value(row, "bookId", "book_id")),
        title: value(row, "title", "title"),
        author: value(row, "author", "author"),
        fine: Number(value(row, "fine", "fine") || 0),
        dueDate: value(row, "dueDate", "due_date"),
        returnedAt: value(row, "returnedAt", "returned_at"),
        paid: Boolean(value(row, "paymentId", "payment_id")),
        paidAmount,
        paidAt: value(row, "paidAt", "paid_at") || null,
      };
    });

    const outstandingTotal = fines
      .filter((fine) => !fine.paid)
      .reduce((sum, fine) => sum + fine.fine, 0);
    const paidTotal = fines
      .filter((fine) => fine.paid)
      .reduce((sum, fine) => sum + (fine.paidAmount || fine.fine), 0);

    const finePerDay = Number.parseInt(await getSetting("fine_per_day", "5"), 10) || 5;
    const activeRows = await queryAll(
      `SELECT l.id AS loan_id, l.due_date, b.title, b.author
       FROM loans l
       LEFT JOIN books b ON l.book_id = b.id
       WHERE l.user_id = ? AND l.status = 'Borrowed'`,
      [req.user.id]
    );

    const estimatedFines = activeRows
      .map((row) => {
        const overdueDays = daysOverdue(value(row, "dueDate", "due_date"));
        return {
          loanId: Number(value(row, "loanId", "loan_id")),
          title: value(row, "title", "title"),
          author: value(row, "author", "author"),
          dueDate: value(row, "dueDate", "due_date"),
          daysOverdue: overdueDays,
          estimatedFine: overdueDays * finePerDay,
        };
      })
      .filter((row) => row.daysOverdue > 0)
      .sort((a, b) => b.daysOverdue - a.daysOverdue);

    res.json({
      fines,
      outstanding_total: outstandingTotal,
      paid_total: paidTotal,
      fine_per_day: finePerDay,
      estimated_fines: estimatedFines,
      estimated_total: estimatedFines.reduce((sum, fine) => sum + fine.estimatedFine, 0),
    });
  } catch (err) {
    console.error("List fines error:", err);
    res.status(500).json({ message: "Failed to load fines." });
  }
});

router.post("/:loanId/pay", authenticateToken, async (req, res) => {
  try {
    const loan = await queryOne("SELECT * FROM loans WHERE id = ?", [req.params.loanId]);
    if (!loan) return res.status(404).json({ message: "Loan not found." });

    const ownerId = Number(value(loan, "userId", "user_id"));
    if (req.user.role !== "admin" && ownerId !== Number(req.user.id)) {
      return res.status(403).json({ message: "You can only pay your own fines." });
    }
    if (loan.status !== "Returned") {
      return res.status(400).json({ message: "Only returned book fines can be paid." });
    }

    const fine = Number(value(loan, "fine", "fine") || 0);
    if (fine <= 0) {
      return res.status(400).json({ message: "This loan has no fine to pay." });
    }

    const existing = await queryOne("SELECT id FROM fine_payments WHERE loan_id = ?", [loan.id]);
    if (existing) {
      return res.status(400).json({ message: "This fine has already been paid." });
    }

    const paidAt = new Date().toISOString();
    await queryRun(
      "INSERT INTO fine_payments (loan_id, user_id, amount, paid_at) VALUES (?, ?, ?, ?)",
      [loan.id, ownerId, fine, paidAt]
    );

    res.json({
      ok: true,
      payment: { loanId: Number(loan.id), amount: fine, paidAt },
    });
  } catch (err) {
    console.error("Pay fine error:", err);
    if (String(err.message || "").toLowerCase().includes("unique")) {
      return res.status(409).json({ message: "This fine has already been paid." });
    }
    res.status(500).json({ message: "Failed to pay the fine." });
  }
});

export default router;
