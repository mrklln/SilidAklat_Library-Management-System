import { Router } from "express";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "crypto";
import { queryOne, queryRun, hashPassword, comparePassword, usePostgres } from "../db.js";
import { isEmailConfigured, sendPasswordResetEmail } from "../mail.js";

const router = Router();

const FORGOT_WINDOW_MS = 15 * 60 * 1000;
const FORGOT_MAX_ATTEMPTS = 5;
const forgotAttempts = new Map();

function isForgotRateLimited(key) {
  const now = Date.now();
  const recent = (forgotAttempts.get(key) || []).filter((time) => now - time < FORGOT_WINDOW_MS);
  recent.push(now);
  forgotAttempts.set(key, recent);

  if (forgotAttempts.size > 1000) {
    for (const [mapKey, times] of forgotAttempts) {
      if (!times.some((time) => now - time < FORGOT_WINDOW_MS)) {
        forgotAttempts.delete(mapKey);
      }
    }
  }

  return recent.length > FORGOT_MAX_ATTEMPTS;
}

function hashResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function getResetTtlMinutes() {
  const value = Number.parseInt(process.env.RESET_TOKEN_TTL_MINUTES || "30", 10);
  return Number.isFinite(value) && value > 0 ? value : 30;
}

function buildResetLink(token) {
  const baseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
  return `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ ok: false, message: "Please fill in all fields." });
    }
    if (password.length < 8) {
      return res.status(400).json({ ok: false, message: "Password must be at least 8 characters." });
    }

    const existing = await queryOne("SELECT id FROM users WHERE email = ?", [email.toLowerCase()]);
    if (existing) {
      return res.status(400).json({ ok: false, message: "This email is already registered." });
    }

    const password_hash = await hashPassword(password);
    const now = new Date().toISOString();
    await queryRun(
      "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES (?, ?, ?, ?, ?, ?)" + (usePostgres ? " RETURNING id" : ""),
      [name.trim(), email.toLowerCase(), password_hash, "member", "", now]
    );

    const user = await queryOne("SELECT id, name, email, role FROM users WHERE email = ?", [email.toLowerCase()]);
    res.json({ ok: true, user });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ ok: false, message: err.message || "Registration failed due to server error." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ ok: false, message: "Please enter your email and password." });
    }

    const user = await queryOne("SELECT * FROM users WHERE email = ?", [email.toLowerCase()]);
    const passwordHash = user?.passwordHash ?? user?.password_hash;
    if (!user || !passwordHash || !(await comparePassword(password, passwordHash))) {
      return res.status(400).json({ ok: false, message: "Invalid email or password." });
    }

    const token = signToken(user);
    const { password_hash: _snakePasswordHash, passwordHash: _camelPasswordHash, ...safeUser } = user;
    res.json({ ok: true, token, user: safeUser });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ ok: false, message: "Login failed due to server error." });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const genericMessage = "If an account exists for that email, a password reset link has been sent.";

    if (!email || !email.includes("@")) {
      return res.status(400).json({ ok: false, message: "Please enter a valid email address." });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        ok: false,
        message: "Email recovery is unavailable. Please contact the administrator.",
      });
    }

    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    if (isForgotRateLimited(`${ip}:${email}`)) {
      return res.status(429).json({ ok: false, message: "Too many reset requests. Please try again later." });
    }

    const user = await queryOne("SELECT id, name, email FROM users WHERE email = ?", [email]);
    if (!user) {
      return res.json({ ok: true, message: genericMessage });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(token);
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + getResetTtlMinutes() * 60 * 1000).toISOString();

    await queryRun("DELETE FROM password_reset_tokens WHERE user_id = ? OR expires_at < ?", [user.id, nowIso]);
    await queryRun(
      "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)",
      [user.id, tokenHash, expiresAt, nowIso]
    );

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        link: buildResetLink(token),
        expiresMinutes: getResetTtlMinutes(),
      });
    } catch (mailError) {
      console.error("Password reset email failed:", mailError.message);
    }

    res.json({ ok: true, message: genericMessage });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ ok: false, message: "Could not process the password reset request." });
  }
});

router.get("/reset-password/validate", async (req, res) => {
  try {
    const token = String(req.query.token || "");
    if (!token) return res.json({ valid: false });

    const nowIso = new Date().toISOString();
    const row = await queryOne(
      "SELECT id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
      [hashResetToken(token), nowIso]
    );

    res.json({ valid: Boolean(row) });
  } catch (err) {
    console.error("Reset token validation error:", err);
    res.status(500).json({ valid: false });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const token = String(req.body?.token || "");
    const password = String(req.body?.password || "");

    if (!token) {
      return res.status(400).json({ ok: false, message: "This reset link is invalid or has expired." });
    }
    if (password.length < 8) {
      return res.status(400).json({ ok: false, message: "Password must be at least 8 characters." });
    }

    const nowIso = new Date().toISOString();
    const row = await queryOne(
      "SELECT id, user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
      [hashResetToken(token), nowIso]
    );

    if (!row) {
      return res.status(400).json({ ok: false, message: "This reset link is invalid or has expired." });
    }

    const userId = row.user_id ?? row.userId;
    const password_hash = await hashPassword(password);

    await queryRun("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, userId]);
    await queryRun("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?", [nowIso, row.id]);
    await queryRun("DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL", [userId]);

    res.json({ ok: true, message: "Your password has been reset. You can now log in." });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ ok: false, message: "Could not reset the password." });
  }
});

router.get("/me", (req, res) => {
  res.json({ ok: true });
});

export default router;
