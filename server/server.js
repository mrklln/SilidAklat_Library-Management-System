import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { initDB, save, usePostgres, queryOne, getDB } from "./db.js";
import authRoutes from "./routes/auth.js";
import bookRoutes from "./routes/books.js";
import loanRoutes from "./routes/loans.js";
import fineRoutes from "./routes/fines.js";
import userRoutes from "./routes/users.js";
import reportRoutes from "./routes/reports.js";
import messageRoutes from "./routes/messages.js";
import settingsRoutes from "./routes/settings.js";

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
});

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "https://library-mangement-system-ivory.vercel.app",
  "https://library-mangement-system-pqqowpwph-jimrie-parado.vercel.app",
  "https://library-mangement-system-3eq2.onrender.com",
  process.env.CORS_ORIGIN,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/fines", fineRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/settings", settingsRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.get("/api/debug/db", async (req, res) => {
  let dbType = "unknown";
  let adminExists = false;
  let bookCount = 0;

  try {
    const { usePostgres: isPostgres, pgPool } = getDB();

    if (isPostgres && pgPool) {
      dbType = "postgresql";
      try {
        const admin = await pgPool.query("SELECT id FROM users WHERE email = $1", ["admin@library.com"]);
        adminExists = admin.rows.length > 0;
        const count = await pgPool.query("SELECT COUNT(*) FROM books");
        bookCount = parseInt(count.rows[0].count);
      } catch (e) {
        dbType = "postgresql (error: " + e.message + ")";
      }
    } else {
      dbType = "sqlite";
      try {
        const admin = await queryOne("SELECT id FROM users WHERE email = ?", ["admin@library.com"]);
        adminExists = !!admin;
        const count = await queryOne("SELECT COUNT(*) FROM books");
        bookCount = parseInt(count?.c || count?.count || 0);
      } catch (e) {
        dbType = "sqlite (error: " + e.message + ")";
      }
    }
  } catch (e) {
    dbType = "error (" + e.message + ")";
  }

  res.json({
    database: dbType,
    adminExists,
    bookCount,
    databaseUrl: !!process.env.DATABASE_URL,
  });
});

const isProduction = process.env.NODE_ENV === "production";
const distPath = path.resolve(__dirname, "..", "dist");

if (isProduction && fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

initDB().then(({ usePostgres }) => {
  // Only auto-save for SQLite; PostgreSQL persists automatically
  if (!usePostgres) {
    setInterval(save, 30000);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Library API running on http://0.0.0.0:${PORT}`);
    console.log(`Database: ${usePostgres ? "PostgreSQL (Supabase)" : "SQLite (library.sqlite)"}`);
  });
}).catch((err) => {
  console.error("Failed to init DB:", err);
  process.exit(1);
});
