
import { Router } from "express";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth.js";
import {
  queryAll,
  queryOne,
  queryRun,
  hashPassword,
  comparePassword,
} from "../db.js";

const router = Router();

const SUPER_ADMIN_EMAIL = "admin@library.com";

const isSuperAdmin = (user) =>
  user?.email?.toLowerCase().trim() === SUPER_ADMIN_EMAIL;

// Admin: list all members
router.get(
  "/",
  authenticateToken,
  requireRole("admin"),
  async (req, res) => {
    try {
      const rows = await queryAll(
        `SELECT id, name, email, role, phone, created_at
         FROM users
         ORDER BY created_at DESC`
      );

      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: "Failed to load users." });
    }
  }
);

// Member: update own profile
// Keep this BEFORE /:id so "me" is not treated as a user ID.
router.patch("/me", authenticateToken, async (req, res) => {
  try {
    const { name, email, phone } = req.body || {};
    const userId = req.user.id;

    const currentUser = await queryOne(
      "SELECT id, email FROM users WHERE id = ?",
      [userId]
    );

    if (!currentUser) {
      return res.status(404).json({ message: "User not found." });
    }

    // Protect the Super Admin email.
    if (
      isSuperAdmin(currentUser) &&
      email &&
      email.toLowerCase().trim() !== SUPER_ADMIN_EMAIL
    ) {
      return res.status(403).json({
        message: "The Super Admin email cannot be changed.",
      });
    }

    if (email) {
      const existing = await queryOne(
        "SELECT id FROM users WHERE email = ? AND id <> ?",
        [email.toLowerCase().trim(), userId]
      );

      if (existing) {
        return res.status(400).json({
          message: "This email is already used by another account.",
        });
      }
    }

    await queryRun(
      `UPDATE users
       SET name = COALESCE(?, name),
           email = COALESCE(?, email),
           phone = COALESCE(?, phone)
       WHERE id = ?`,
      [
        name || null,
        email ? email.toLowerCase().trim() : null,
        phone || null,
        userId,
      ]
    );

    const user = await queryOne(
      "SELECT id, name, email, role, phone FROM users WHERE id = ?",
      [userId]
    );

    res.json({ ok: true, user });
  } catch (err) {
    res.status(500).json({ message: "Failed to update profile." });
  }
});

// Admin: change another user's role
router.patch(
  "/:id",
  authenticateToken,
  requireRole("admin"),
  async (req, res) => {
    try {
      const { role } = req.body || {};

      // Only allow valid roles.
      if (!["admin", "member"].includes(role)) {
        return res.status(400).json({
          message: "Invalid role.",
        });
      }

      // Verify the requesting user's current database identity.
      const requestingUser = await queryOne(
        "SELECT id, email FROM users WHERE id = ?",
        [req.user.id]
      );

      if (!requestingUser || !isSuperAdmin(requestingUser)) {
        return res.status(403).json({
          message: "Only the Super Admin can change user roles.",
        });
      }

      const targetUser = await queryOne(
        "SELECT id, email FROM users WHERE id = ?",
        [req.params.id]
      );

      if (!targetUser) {
        return res.status(404).json({
          message: "User not found.",
        });
      }

      // Never allow the Super Admin account to be modified.
      if (isSuperAdmin(targetUser)) {
        return res.status(403).json({
          message: "The Super Admin account is protected.",
        });
      }

      await queryRun(
        "UPDATE users SET role = ? WHERE id = ?",
        [role, req.params.id]
      );

      const user = await queryOne(
        "SELECT id, name, email, role FROM users WHERE id = ?",
        [req.params.id]
      );

      res.json(user);
    } catch (err) {
      res.status(500).json({
        message: "Failed to update user role.",
      });
    }
  }
);

// Member: change own password
router.patch(
  "/me/password",
  authenticateToken,
  async (req, res) => {
    try {
      const { current, next } = req.body || {};
      const userId = req.user.id;

      if (!current || !next) {
        return res.status(400).json({
          message: "Current and new password are required.",
        });
      }

      if (next.length < 8) {
        return res.status(400).json({
          message: "New password must be at least 8 characters.",
        });
      }

      const user = await queryOne(
        "SELECT password_hash FROM users WHERE id = ?",
        [userId]
      );

      if (
        !user ||
        !(await comparePassword(current, user.password_hash))
      ) {
        return res.status(400).json({
          message: "Current password is incorrect.",
        });
      }

      const password_hash = await hashPassword(next);

      await queryRun(
        "UPDATE users SET password_hash = ? WHERE id = ?",
        [password_hash, userId]
      );

      await queryRun(
        "DELETE FROM password_reset_tokens WHERE user_id = ?",
        [userId]
      );

      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        message: "Failed to change password.",
      });
    }
  }
);

export default router;
