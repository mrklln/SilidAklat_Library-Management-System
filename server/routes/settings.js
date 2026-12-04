import { Router } from "express";
import { getSetting } from "../db.js";
import { getBorrowOptions, getMaxLoanDays } from "../loanRules.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const loanDays = await getMaxLoanDays();
    const finePerDay =
      Number.parseInt(await getSetting("fine_per_day", "5"), 10) || 5;

    res.json({
      loan_days: loanDays,
      fine_per_day: finePerDay,
      borrow_options: await getBorrowOptions(),
    });
  } catch (err) {
    console.error("Public settings error:", err);
    res.status(500).json({ message: "Failed to load settings." });
  }
});

export default router;
