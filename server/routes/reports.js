import { Router } from "express";
import { authenticateToken, requireRole } from "../middleware/auth.js";
import { queryOne, queryRun, getSetting } from "../db.js";
import { BORROW_OPTIONS } from "../loanRules.js";

const router = Router();

router.patch("/settings", authenticateToken, requireRole("admin"), async (req, res) => {
  const { loan_days, fine_per_day } = req.body || {};
  const loanDays = Number(loan_days);
  const finePerDay = Number(fine_per_day);

  if (
    loan_days == null ||
    fine_per_day == null ||
    !Number.isInteger(loanDays) ||
    !BORROW_OPTIONS.includes(loanDays) ||
    !Number.isInteger(finePerDay) ||
    finePerDay < 0
  ) {
    return res.status(400).json({
      message: `Loan period must be one of ${BORROW_OPTIONS.join(", ")} days and fine per day must be a non-negative whole number.`,
    });
  }

  try {
    await queryRun(
      "INSERT INTO settings (key, value) VALUES (?, ?), (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ["loan_days", String(loanDays), "fine_per_day", String(finePerDay)]
    );
    res.json({ ok: true, loan_days: loanDays, fine_per_day: finePerDay });
  } catch (err) {
    console.error("Settings update error:", err);
    res.status(500).json({ message: "Failed to save settings." });
  }
});

router.get("/", authenticateToken, requireRole("admin"), async (req, res) => {
  const totalBooks = (await queryOne("SELECT COUNT(*) AS c FROM books")).c;
  const totalUsers = (await queryOne("SELECT COUNT(*) AS c FROM users WHERE role = 'member'")).c;
  const activeLoans = (await queryOne("SELECT COUNT(*) AS c FROM loans WHERE status = 'Borrowed'")).c;
  const pendingRequests = (await queryOne("SELECT COUNT(*) AS c FROM loans WHERE status = 'Pending'")).c;
  const overdue = (await queryOne(
    "SELECT COUNT(*) AS c FROM loans WHERE status = 'Borrowed' AND due_date < ?",
    [new Date().toISOString()]
  )).c;
  const totalFines = (await queryOne("SELECT COALESCE(SUM(fine), 0) AS c FROM loans WHERE status = 'Returned' AND fine > 0")).c;

  res.json({
    total_books: totalBooks,
    total_members: totalUsers,
    active_loans: activeLoans,
    pending_requests: pendingRequests,
    overdue_loans: overdue,
    total_fines: totalFines,
    loan_days: parseInt(await getSetting("loan_days", "14")),
    fine_per_day: parseInt(await getSetting("fine_per_day", "5")),
  });
});

export default router;
