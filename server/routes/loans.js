
import { Router } from "express";
import {
  queryAll,
  queryOne,
  queryRun,
  usePostgres,
} from "../db.js";
import { getBorrowOptions } from "../loanRules.js";

const router = Router();

async function availableCopies(bookId) {
  const book = await queryOne(
    "SELECT copies FROM books WHERE id = ?",
    [bookId]
  );

  if (!book) return 0;

  const taken = await queryOne(
    "SELECT COUNT(*) AS cnt FROM loans WHERE book_id = ? AND status IN ('Pending', 'Borrowed')",
    [bookId]
  );

  return Math.max(book.copies - (taken ? Number(taken.cnt) : 0), 0);
}

function daysOverdue(dueDate) {
  if (!dueDate) return 0;

  const DAY = 86400000;
  const days = Math.floor(
    (Date.now() - new Date(dueDate).getTime()) / DAY
  );

  return days > 0 ? days : 0;
}

router.get("/", async (req, res) => {
  try {
    const userId = req.query.user_id;
    const status = req.query.status;

    let sql =
      "SELECT l.*, b.title, b.author, b.category, b.cover_url FROM loans l LEFT JOIN books b ON l.book_id = b.id";

    const params = [];
    const conditions = [];

    if (userId) {
      conditions.push("l.user_id = ?");
      params.push(userId);
    }

    if (status) {
      conditions.push("l.status = ?");
      params.push(status);
    }

    if (conditions.length) {
      sql += " WHERE " + conditions.join(" AND ");
    }

    sql += " ORDER BY l.requested_at DESC";

    const rows = await queryAll(sql, params);

    const loans = rows.map((l) => ({
      ...l,
      status:
        daysOverdue(l.dueDate ?? l.due_date) > 0 &&
        l.status === "Borrowed"
          ? "Overdue"
          : l.status,
    }));

    res.json(loans);
  } catch (err) {
    console.error("Fetch loans error:", err);
    res.status(500).json({
      ok: false,
      message: "Failed to fetch loans.",
    });
  }
});

// Member requests a book
router.post("/", async (req, res) => {
  try {
    const { user_id, book_id } = req.body || {};

    const rawBorrowDays =
      req.body?.borrow_days ?? req.body?.borrowDays ?? 14;

    const borrowDays = Number(rawBorrowDays);

    if (!user_id || !book_id) {
      return res.status(400).json({
        ok: false,
        message: "User and book are required.",
      });
    }

    const borrowOptions = await getBorrowOptions();

    if (!borrowOptions.includes(borrowDays)) {
      return res.status(400).json({
        ok: false,
        message: `Choose a borrowing duration of ${borrowOptions.join(", ")} days.`,
      });
    }

    const active = await queryOne(
      "SELECT id FROM loans WHERE user_id = ? AND book_id = ? AND status IN ('Pending', 'Borrowed')",
      [user_id, book_id]
    );

    if (active) {
      return res.status(400).json({
        ok: false,
        message: "You already have this book.",
      });
    }

    const avail = await availableCopies(book_id);

    if (avail === 0) {
      return res.status(400).json({
        ok: false,
        message: "No copies are available right now.",
      });
    }

    const book = await queryOne(
      "SELECT title, author FROM books WHERE id = ?",
      [book_id]
    );

    if (!book) {
      return res.status(404).json({
        ok: false,
        message: "Book not found.",
      });
    }

    const now = new Date().toISOString();

    const result = await queryRun(
      "INSERT INTO loans (user_id, book_id, status, borrow_days, requested_at, borrowed_at, due_date, returned_at, fine) VALUES (?, ?, 'Pending', ?, ?, NULL, NULL, NULL, 0)" +
        (usePostgres ? " RETURNING id" : ""),
      [user_id, book_id, borrowDays, now]
    );

    const insertId = usePostgres
    ? result.rows[0].id
    : (await queryOne("SELECT last_insert_rowid() AS id")).id;

    const loan = await queryOne(
      "SELECT l.*, b.title, b.author, b.category, b.cover_url FROM loans l LEFT JOIN books b ON l.book_id = b.id WHERE l.id = ?",
      [insertId]
    );

    res.json({ ok: true, loan });
  } catch (err) {
    console.error("Create loan error:", err);

    res.status(500).json({
      ok: false,
      message: "Failed to submit borrowing request.",
    });
  }
});

// Admin approves or rejects a borrowing request
router.patch("/:id", async (req, res) => {
  try {
    const { status, due_date } = req.body || {};

    const loan = await queryOne(
      "SELECT * FROM loans WHERE id = ?",
      [req.params.id]
    );

    if (!loan) {
      return res.status(404).json({
        message: "Loan not found",
      });
    }

    if (status === "Borrowed") {
      const requestedDays = Number(
        loan.borrowDays ?? loan.borrow_days ?? 14
      );
      const borrowOptions = await getBorrowOptions();
      const validBorrowDays =
        borrowOptions.includes(requestedDays)
          ? requestedDays
          : [...borrowOptions].reverse().find((days) => days <= requestedDays) ??
            borrowOptions[borrowOptions.length - 1] ??
            requestedDays;

      // Calculate due date from the approval date
      const borrowedAt = new Date();
      const due = new Date(
        borrowedAt.getTime() + validBorrowDays * 86400000
      );

      await queryRun(
        "UPDATE loans SET status = 'Borrowed', borrow_days = ?, borrowed_at = ?, due_date = ? WHERE id = ?",
        [
          validBorrowDays,
          borrowedAt.toISOString(),
          due.toISOString(),
          req.params.id,
        ]
      );
    } else if (status === "Rejected") {
      await queryRun(
        "UPDATE loans SET status = 'Rejected' WHERE id = ?",
        [req.params.id]
      );
    } else if (status) {
      await queryRun(
        "UPDATE loans SET status = ? WHERE id = ?",
        [status, req.params.id]
      );
    } else if (due_date) {
      await queryRun(
        "UPDATE loans SET due_date = ? WHERE id = ?",
        [due_date, req.params.id]
      );
    }

    const updated = await queryOne(
      "SELECT l.*, b.title, b.author, b.category, b.cover_url FROM loans l LEFT JOIN books b ON l.book_id = b.id WHERE l.id = ?",
      [req.params.id]
    );

    res.json(updated);
  } catch (err) {
    console.error("Update loan error:", err);

    res.status(500).json({
      message: "Failed to update loan.",
    });
  }
});

// Return a borrowed book and calculate its fine
router.patch("/:id/return", async (req, res) => {
  try {
    const loan = await queryOne(
      "SELECT * FROM loans WHERE id = ?",
      [req.params.id]
    );

    if (!loan || loan.status !== "Borrowed") {
      return res.status(400).json({
        ok: false,
        message: "Loan is not currently borrowed.",
      });
    }

    const finePerDay = parseInt(
      await getSetting("fine_per_day", "5")
    );

    const overdueDays = daysOverdue(
      loan.dueDate ?? loan.due_date
    );

    const fine =
      overdueDays > 0 ? overdueDays * finePerDay : 0;

    await queryRun(
      "UPDATE loans SET status = 'Returned', returned_at = ?, fine = ? WHERE id = ?",
      [new Date().toISOString(), fine, req.params.id]
    );

    const updated = await queryOne(
      "SELECT l.*, b.title, b.author, b.category, b.cover_url FROM loans l LEFT JOIN books b ON l.book_id = b.id WHERE l.id = ?",
      [req.params.id]
    );

    res.json({
      ok: true,
      fine,
      loan: updated,
    });
  } catch (err) {
    console.error("Return loan error:", err);

    res.status(500).json({
      ok: false,
      message: "Failed to return book.",
    });
  }
});

export default router;
