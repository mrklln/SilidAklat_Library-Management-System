import { create } from "zustand";
import { booksAPI } from "../api";

export const useBookStore = create((set) => ({
  books: [],
  loading: false,

  fetchBooks: async () => {
    set({ loading: true });
    try {
      const result = await booksAPI.list();
      const books = result.data.map((b) => ({
        ...b,
        cover: b.cover ?? b.coverUrl ?? b.cover_url ?? "",
        copies: b.copies ?? 1,
        available: b.available ?? b.copies,
      }));
      set({ books, loading: false });
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  addBook: async (data) => {
    const result = await booksAPI.create(data);
    set((s) => ({ books: [...s.books, result.data] }));
    return result.data;
  },

  updateBook: async (id, data) => {
    const result = await booksAPI.update(id, data);
    set((s) => ({
      books: s.books.map((b) => (b.id === id ? result.data : b)),
    }));
    return result.data;
  },

  deleteBook: async (id) => {
    await booksAPI.remove(id);
    set((s) => ({ books: s.books.filter((b) => b.id !== id) }));
  },
}));

// Prefer the server-calculated count; fall back to loaded loans when absent.
export function availableCopies(book, loans = []) {
  const serverAvailable = Number(book?.available);
  if (Number.isFinite(serverAvailable)) {
    return Math.max(serverAvailable, 0);
  }

  const taken = loans.filter(
    (l) => String(l.bookId) === String(book.id) && ["Pending", "Borrowed"].includes(l.status)
  ).length;
  return Math.max((book?.copies ?? 0) - taken, 0);
}

// Placeholder cover colors until real cover images exist.
const COVER_COLORS = {
  Technology: "bg-sky-800",
  "Self-Help": "bg-amber-600",
  Fiction: "bg-rose-800",
  "Science Fiction": "bg-indigo-900",
  Science: "bg-teal-800",
  History: "bg-stone-700",
  Business: "bg-emerald-800",
  Fantasy: "bg-purple-800",
};
export const coverColor = (category) => COVER_COLORS[category] || "bg-slate-700";
