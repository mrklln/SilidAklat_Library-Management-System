import { Router } from "express";
import { queryAll, queryOne, queryRun, usePostgres } from "../db.js";

const router = Router();

async function availableCopies(bookId) {
  const book = await queryOne("SELECT copies FROM books WHERE id = ?", [bookId]);
  if (!book) return 0;
  const taken = await queryOne(
    "SELECT COUNT(*) AS cnt FROM loans WHERE book_id = ? AND status IN ('Pending', 'Borrowed')",
    [bookId]
  );
  return Math.max(book.copies - (taken ? taken.cnt : 0), 0);
}

router.get("/", async (req, res) => {
  const { q, category, available_only } = req.query;

  let sql = "SELECT * FROM books";
  const params = [];
  const conditions = [];

  if (q) {
    conditions.push("(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(category) LIKE ?)");
    const like = `%${q.toLowerCase()}%`;
    params.push(like, like, like);
  }
  if (category && category !== "All") {
    conditions.push("category = ?");
    params.push(category);
  }

  if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
  sql += " ORDER BY title ASC";

  const books = await queryAll(sql, params);
  const results = [];
  for (const b of books) {
    results.push({ ...b, available: await availableCopies(b.id) });
  }

  if (available_only === "true") {
    return res.json(results.filter((b) => b.available > 0));
  }

  res.json(results);
});

router.post("/", async (req, res) => {
  const { title, author, category, copies, year, description, cover_url } = req.body || {};
  if (!title || !author || !category) {
    return res.status(400).json({ message: "Title, author and category are required." });
  }

  const now = new Date().toISOString();
  const result = await queryRun(
    "INSERT INTO books (title, author, category, copies, year, description, cover_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)" + (usePostgres ? " RETURNING id" : ""),
    [title, author, category, parseInt(copies) || 1, year || null, description || null, cover_url || null, now]
  );
  const insertId = usePostgres ? result.rows[0].id : result.lastInsertRowid;
  const book = await queryOne("SELECT * FROM books WHERE id = ?", [insertId]);
  res.status(201).json(book);
});

router.put("/:id", async (req, res) => {
  const existing = await queryOne("SELECT id, cover_url FROM books WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ message: "Book not found" });

  const { title, author, category, copies, year, description, cover_url } = req.body || {};
  const nextCover = cover_url === undefined ? existing.cover_url : cover_url || null;
  await queryRun(
    "UPDATE books SET title = ?, author = ?, category = ?, copies = ?, year = ?, description = ?, cover_url = ? WHERE id = ?",
    [title, author, category, parseInt(copies) || 1, year || null, description || null, nextCover, req.params.id]
  );
  const book = await queryOne("SELECT * FROM books WHERE id = ?", [req.params.id]);
  res.json(book);
});

router.delete("/:id", async (req, res) => {
  const existing = await queryOne("SELECT id FROM books WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ message: "Book not found" });

  await queryRun("DELETE FROM books WHERE id = ?", [req.params.id]);
  res.json({ message: "Book deleted" });
});

export default router;
