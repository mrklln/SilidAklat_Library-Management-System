import { Router } from "express";
import { authenticateToken, requireRole } from "../middleware/auth.js";
import { queryAll, queryOne, queryRun, hashPassword, comparePassword } from "../db.js";

const router = Router();

// Admin: list all members
router.get("/", authenticateToken, requireRole("admin"), async (req, res) => {
  const rows = await queryAll("SELECT id, name, email, role, phone, created_at FROM users ORDER BY created_at DESC");
  res.json(rows);
});

// Admin: activate/deactivate / change role
router.patch("/:id", authenticateToken, requireRole("admin"), async (req, res) => {
  const { role } = req.body || {};
  const existing = await queryOne("SELECT id FROM users WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ message: "User not found" });

  await queryRun("UPDATE users SET role = ? WHERE id = ?", [role, req.params.id]);
  const user = await queryOne("SELECT id, name, email, role FROM users WHERE id = ?", [req.params.id]);
  res.json(user);
});

// Member: update own profile
router.patch("/me", authenticateToken, async (req, res) => {
  const { name, email, phone } = req.body || {};
  const userId = req.user.id;

  if (email) {
    const existing = await queryOne("SELECT id FROM users WHERE email = ? AND id <> ?", [email.toLowerCase(), userId]);
    if (existing) return res.status(400).json({ message: "This email is already used by another account." });
  }

  await queryRun(
    "UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ?",
    [name || null, email ? email.toLowerCase() : null, phone || null, userId]
  );
  const user = await queryOne("SELECT id, name, email, role, phone FROM users WHERE id = ?", [userId]);
  res.json({ ok: true, user });
});

// Member: change own password
router.patch("/me/password", authenticateToken, async (req, res) => {
  const { current, next } = req.body || {};
  const userId = req.user.id;

  if (!current || !next) {
    return res.status(400).json({ message: "Current and new password are required." });
  }
  if (next.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters." });
  }

  const user = await queryOne("SELECT password_hash FROM users WHERE id = ?", [userId]);
  if (!user || !(await comparePassword(current, user.password_hash))) {
    return res.status(400).json({ message: "Current password is incorrect." });
  }

  const password_hash = await hashPassword(next);
  await queryRun("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, userId]);
  await queryRun("DELETE FROM password_reset_tokens WHERE user_id = ?", [userId]);
  res.json({ ok: true });
});

export default router;
