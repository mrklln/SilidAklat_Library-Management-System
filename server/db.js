
import sqljs from "sql.js";
import { Pool } from "pg";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

let Database;
const sqlReady = sqljs.default().then((m) => {
  Database = m.Database;
});

const DB_PATH = path.resolve(
  process.env.DB_PATH || path.join(process.cwd(), "library.sqlite")
);
const DATABASE_URL = process.env.DATABASE_URL;

let db = null;
let pgPool = null;
let usePostgres = false;

const SCHEMA_POSTGRES = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  phone TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  copies INTEGER NOT NULL DEFAULT 1,
  year INTEGER,
  description TEXT,
  cover_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  book_id INTEGER NOT NULL REFERENCES books(id),
  status TEXT NOT NULL DEFAULT 'Pending',
  borrow_days INTEGER NOT NULL DEFAULT 14,
  requested_at TIMESTAMP DEFAULT NOW(),
  borrowed_at TIMESTAMP,
  due_date TIMESTAMP,
  returned_at TIMESTAMP,
  fine INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT NOW(),
  read INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fine_payments (
  id SERIAL PRIMARY KEY,
  loan_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  paid_at TEXT NOT NULL
);
`;

const SCHEMA_SQLITE = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  phone TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  copies INTEGER NOT NULL DEFAULT 1,
  year INTEGER,
  description TEXT,
  cover_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  book_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  borrow_days INTEGER NOT NULL DEFAULT 14,
  requested_at TEXT NOT NULL,
  borrowed_at TEXT,
  due_date TEXT,
  returned_at TEXT,
  fine INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (book_id) REFERENCES books(id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fine_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  paid_at TEXT NOT NULL
);
`;

const SEED_BOOKS = [
  { title: "Clean Code", author: "Robert C. Martin", category: "Technology", copies: 3, year: 2008, description: "A handbook of agile software craftsmanship that shows how to write code that is easy to read and maintain.", coverUrl: "/covers/clean-code.svg" },
  { title: "Atomic Habits", author: "James Clear", category: "Self-Help", copies: 4, year: 2018, description: "A practical guide to building good habits and breaking bad ones through small, steady changes.", coverUrl: "/covers/atomic-habits.svg" },
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: "Fiction", copies: 2, year: 1925, description: "A story of wealth, love and the American dream in the Jazz Age.", coverUrl: "/covers/the-great-gatsby.svg" },
  { title: "Dune", author: "Frank Herbert", category: "Science Fiction", copies: 2, year: 1965, description: "On the desert planet Arrakis, a young heir is drawn into a struggle over the most valuable resource in the universe.", coverUrl: "/covers/dune.svg" },
  { title: "Project Hail Mary", author: "Andy Weir", category: "Science Fiction", copies: 1, year: 2021, description: "A lone astronaut wakes up on a spaceship with no memory and must save humanity.", coverUrl: "/covers/project-hail-mary.svg" },
  { title: "1984", author: "George Orwell", category: "Fiction", copies: 3, year: 1949, description: "A classic novel about surveillance, propaganda and the loss of individual freedom.", coverUrl: "/covers/1984.svg" },
  { title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", copies: 2, year: 1988, description: "An accessible tour of black holes, the Big Bang and the nature of time.", coverUrl: "/covers/a-brief-history-of-time.svg" },
  { title: "Sapiens", author: "Yuval Noah Harari", category: "History", copies: 3, year: 2011, description: "A sweeping history of humankind, from early humans to the modern age.", coverUrl: "/covers/sapiens.svg" },
  { title: "The Pragmatic Programmer", author: "Andrew Hunt and David Thomas", category: "Technology", copies: 2, year: 1999, description: "Practical advice for developers on tools, habits and ways of thinking.", coverUrl: "/covers/the-pragmatic-programmer.svg" },
  { title: "Noli Me Tangere", author: "Jose Rizal", category: "Fiction", copies: 5, year: 1887, description: "Rizal's novel about colonial Philippine society and the need for reform.", coverUrl: "/covers/noli-me-tangere.svg" },
  { title: "Rich Dad Poor Dad", author: "Robert T. Kiyosaki", category: "Business", copies: 3, year: 1997, description: "Lessons on money and investing drawn from two very different father figures.", coverUrl: "/covers/rich-dad-poor-dad.svg" },
  { title: "The Hobbit", author: "J.R.R. Tolkien", category: "Fantasy", copies: 3, year: 1937, description: "Bilbo Baggins leaves his quiet home for an adventure with dwarves and a dragon.", coverUrl: "/covers/the-hobbit.svg" },
];

function nowISO() {
  return new Date().toISOString();
}

function rowToCamel(row) {
  if (!row) return row;

  const result = {};

  for (const [key, value] of Object.entries(row)) {
    const camelKey = key.replace(
      /_([a-z])/g,
      (_, letter) => letter.toUpperCase()
    );

    result[camelKey] = value;
  }

  return result;
}

export async function initDB() {
  await sqlReady;

  if (DATABASE_URL) {
    // Online mode: PostgreSQL (Neon)
    const pgConfig = {
      connectionString: DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    };

    pgConfig.family = 4;
    pgConfig.connectionTimeoutMillis = 10000;

    try {
      pgPool = new Pool(pgConfig);

      await pgPool.query(SCHEMA_POSTGRES);

      // Migration for existing PostgreSQL databases
      await pgPool.query(`
        ALTER TABLE loans
        ADD COLUMN IF NOT EXISTS borrow_days INTEGER NOT NULL DEFAULT 14
      `);

      // Seed admin if not exists
      try {
        const adminExists = await pgPool.query(
          "SELECT id FROM users WHERE email = $1",
          ["admin@library.com"]
        );

        if (adminExists.rows.length === 0) {
          const hash = await bcrypt.hash("admin123", 10);

          await pgPool.query(
            "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
            ["Admin", "admin@library.com", hash, "admin", "", new Date().toISOString()]
          );

          console.log("Seeded admin user in PostgreSQL");
        }
      } catch (seedErr) {
        console.error("Admin seed error:", seedErr.message);
      }

      // Seed books if empty
      try {
        const bookCount = await pgPool.query(
          "SELECT COUNT(*) FROM books"
        );

        if (parseInt(bookCount.rows[0].count) === 0) {
          for (const b of SEED_BOOKS) {
            await pgPool.query(
              "INSERT INTO books (title, author, category, copies, year, description, cover_url, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
              [
                b.title,
                b.author,
                b.category,
                b.copies,
                b.year,
                b.description,
                b.coverUrl,
                new Date().toISOString(),
              ]
            );
          }

          console.log("Seeded books in PostgreSQL");
        }
      } catch (seedErr) {
        console.error("Book seed error:", seedErr.message);
      }

      // Backfill covers for books seeded before covers existed
      try {
        for (const b of SEED_BOOKS) {
          if (!b.coverUrl) continue;

          await pgPool.query(
            "UPDATE books SET cover_url = $1 WHERE title = $2 AND (cover_url IS NULL OR cover_url = '')",
            [b.coverUrl, b.title]
          );
        }
      } catch (seedErr) {
        console.error("Cover backfill error:", seedErr.message);
      }

      // Seed settings
      try {
        const settingsCount = await pgPool.query(
          "SELECT COUNT(*) FROM settings"
        );

        if (parseInt(settingsCount.rows[0].count) === 0) {
          await pgPool.query(
            "INSERT INTO settings (key, value) VALUES ($1, $2)",
            ["loan_days", "14"]
          );

          await pgPool.query(
            "INSERT INTO settings (key, value) VALUES ($1, $2)",
            ["fine_per_day", "5"]
          );

          console.log("Seeded settings in PostgreSQL");
        }
      } catch (seedErr) {
        console.error("Settings seed error:", seedErr.message);
      }

      usePostgres = true;
      console.log("PostgreSQL database initialized");
    } catch (err) {
      console.error("PostgreSQL connection failed:", err.message);
      console.error("Falling back to SQLite - data will reset on server restart");

      pgPool = null;
      usePostgres = false;
    }
  }

  if (!usePostgres) {
    // Offline mode: SQLite file
    usePostgres = false;

    const exists = fs.existsSync(DB_PATH);

    if (exists) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new Database(buffer);
    } else {
      db = new Database();
    }

    db.exec(SCHEMA_SQLITE);

    // Migration for existing SQLite databases
    const loanColumns = db.exec("PRAGMA table_info(loans)");
    const hasBorrowDays = loanColumns.some((result) =>
      result.values.some((column) => column[1] === "borrow_days")
    );

    if (!hasBorrowDays) {
      db.exec(
        "ALTER TABLE loans ADD COLUMN borrow_days INTEGER NOT NULL DEFAULT 14"
      );
    }

    // Always check if admin exists, seed if missing
    const adminCheck = await queryOne(
      "SELECT id FROM users WHERE email = ?",
      ["admin@library.com"]
    );

    if (!adminCheck) {
      const hash = await bcrypt.hash("admin123", 10);
      const now = nowISO();

      await queryRun(
        "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        ["Admin", "admin@library.com", hash, "admin", "", now]
      );

      console.log("Seeded admin user in SQLite");
    }

    // Always seed books if empty
    try {
      const bookCount = await queryOne(
        "SELECT COUNT(*) AS c FROM books"
      );

      if (parseInt(bookCount?.c || bookCount?.count || 0) === 0) {
        const now = nowISO();

        for (const b of SEED_BOOKS) {
          await queryRun(
            "INSERT INTO books (title, author, category, copies, year, description, cover_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
              b.title,
              b.author,
              b.category,
              b.copies,
              b.year,
              b.description,
              b.coverUrl,
              now,
            ]
          );
        }

        console.log("Seeded books in SQLite");
      }
    } catch (seedErr) {
      console.error("Book seed error:", seedErr.message);
    }

    // Backfill covers for books seeded before covers existed
    try {
      for (const b of SEED_BOOKS) {
        if (!b.coverUrl) continue;

        await queryRun(
          "UPDATE books SET cover_url = ? WHERE title = ? AND (cover_url IS NULL OR cover_url = '')",
          [b.coverUrl, b.title]
        );
      }
    } catch (seedErr) {
      console.error("Cover backfill error:", seedErr.message);
    }

    // Always seed settings if empty
    try {
      const settingsCount = await queryOne(
        "SELECT COUNT(*) AS c FROM settings"
      );

      if (parseInt(settingsCount?.c || settingsCount?.count || 0) === 0) {
        await queryRun(
          "INSERT INTO settings (key, value) VALUES (?, ?)",
          ["loan_days", "14"]
        );

        await queryRun(
          "INSERT INTO settings (key, value) VALUES (?, ?)",
          ["fine_per_day", "5"]
        );

        console.log("Seeded settings in SQLite");
      }
    } catch (seedErr) {
      console.error("Settings seed error:", seedErr.message);
    }

    save();

    console.log("SQLite database initialized:", DB_PATH);
  }

  return { usePostgres, pgPool, db };
}

// Convert SQLite ? placeholders to PostgreSQL $1, $2, etc.
function pgParams(sql, params) {
  let paramIndex = 1;

  const convertedSql = sql.replace(
    /\?/g,
    () => `$${paramIndex++}`
  );

  return { sql: convertedSql, params };
}

// ---------- PostgreSQL query helpers ----------

export async function queryAll(sql, params = []) {
  if (usePostgres) {
    const {
      sql: convertedSql,
      params: pgParamsArr,
    } = pgParams(sql, params);

    const result = await pgPool.query(convertedSql, pgParamsArr);

    return result.rows.map(rowToCamel);
  }

  const stmt = db.prepare(sql);
  stmt.bind(params);

  const rows = [];

  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }

  stmt.free();

  return rows;
}

export async function queryOne(sql, params = []) {
  if (usePostgres) {
    const {
      sql: convertedSql,
      params: pgParamsArr,
    } = pgParams(sql, params);

    const result = await pgPool.query(convertedSql, pgParamsArr);

    return rowToCamel(result.rows[0] || null);
  }

  const stmt = db.prepare(sql);
  stmt.bind(params);

  let row = undefined;

  if (stmt.step()) {
    row = stmt.getAsObject();
  }

  stmt.free();

  return row;
}

export async function queryRun(sql, params = []) {
  if (usePostgres) {
    const {
      sql: convertedSql,
      params: pgParamsArr,
    } = pgParams(sql, params);

    const result = await pgPool.query(convertedSql, pgParamsArr);

    return result;
  }

  const stmt = db.prepare(sql);
  const result = stmt.run(params);

  stmt.free();

  return result;
}

export async function save() {
  if (!usePostgres && db) {
    const buffer = db.export();
    fs.writeFileSync(DB_PATH, buffer);
  }
}

export { usePostgres };

export function getDB() {
  if (!db && !pgPool) {
    throw new Error("Database not initialized");
  }

  return { usePostgres, pgPool, db };
}

export async function getSetting(key, fallback) {
  const row = await queryOne(
    "SELECT value FROM settings WHERE key = ?",
    [key]
  );

  return row ? row.value : fallback;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}
