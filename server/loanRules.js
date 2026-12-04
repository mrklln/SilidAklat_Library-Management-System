import { getSetting } from "./db.js";

export const BORROW_OPTIONS = [3, 7, 10, 14];

export async function getMaxLoanDays() {
  const value = Number.parseInt(await getSetting("loan_days", "14"), 10);
  return BORROW_OPTIONS.includes(value) ? value : 14;
}

export async function getBorrowOptions() {
  const max = await getMaxLoanDays();
  return BORROW_OPTIONS.filter((days) => days <= max);
}
