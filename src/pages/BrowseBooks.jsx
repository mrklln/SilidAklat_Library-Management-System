import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X, LogIn, UserPlus, ArrowRight } from "lucide-react";
import PublicLayout from "../components/layout/PublicLayout";
import PageBanner from "../components/layout/PageBanner";
import BookCard from "../components/member/BookCard";
import BookCover from "../components/common/BookCover";
import { useAuthStore } from "../store/useAuthStore";
import { useBookStore, availableCopies } from "../store/useBookStore";
import { useLoanStore } from "../store/useLoanStore";



function BookGridSkeleton() {
  return (
    <div className="animate-pulse">
      {/* Page banner placeholder */}
      <div className="h-40 bg-slate-200" />

      <div className="mx-auto max-w-7xl space-y-5 px-6 py-10">
        {/* Search and filter placeholder */}
        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
          <div className="h-12 rounded-xl bg-slate-200" />

          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-8 w-20 rounded-full bg-slate-200"
              />
            ))}
          </div>

          <div className="flex justify-between">
            <div className="h-4 w-28 rounded bg-slate-200" />
            <div className="h-4 w-16 rounded bg-slate-200" />
          </div>
        </section>

        {/* Book cards placeholder */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl bg-white p-3 shadow-sm"
            >
              <div className="aspect-[2/3] rounded-lg bg-slate-200" />

              <div className="mt-3 space-y-2">
                <div className="h-4 w-4/5 rounded bg-slate-200" />
                <div className="h-3 w-3/5 rounded bg-slate-200" />
                <div className="h-8 rounded-lg bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


function BookModal({ book, available, user, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
          <BookCover
            book={book}
            className="aspect-[2/3] w-40 rounded-xl"
            textClassName="p-3 text-sm font-bold leading-tight"
          />

          <div>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">{book.category}</span>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{book.title}</h2>
            <p className="text-slate-600">by {book.author}</p>
            <p className="mt-2 text-sm text-slate-500">
              Published {book.year} · {available} of {book.copies} copies available
            </p>
            <p className="mt-4 text-slate-700">{book.description}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          {user?.role === "member" ? (
            <Link to={`/member/books/${book.id}`} className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 font-semibold text-white hover:bg-slate-900">
              Go to book page <ArrowRight className="h-4 w-4" />
            </Link>
          ) : user ? null : (
            <>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 font-semibold text-white hover:bg-slate-900">
                <LogIn className="h-4 w-4" /> Login to borrow
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50">
                <UserPlus className="h-4 w-4" /> Create Account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BrowseBooksPage() {
  const books = useBookStore((s) => s.books);
  const loans = useLoanStore((s) => s.loans);
  const fetchBooks = useBookStore((s) => s.fetchBooks);
  const fetchLoans = useLoanStore((s) => s.fetchLoans);
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        await fetchBooks();
        if (user) await fetchLoans({ user_id: user.id });
      } catch (err) {
        setError(err.message || "Failed to load books.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadData();
    return () => { cancelled = true; };
  }, [fetchBooks, fetchLoans, user]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selected, setSelected] = useState(null);

  const categories = useMemo(
    () => ["All", ...[...new Set(books.map((b) => b.category))].sort()],
    [books]
  );

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      books
        .filter((b) => category === "All" || b.category === category)
        .filter((b) => !q || `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(q))
        .map((b) => ({ book: b, available: availableCopies(b, loans) }))
        .filter(({ available }) => !availableOnly || available > 0)
        .sort((a, b) => a.book.title.localeCompare(b.book.title)),
    [books, loans, category, q, availableOnly]
  );

  if (loading) {
    return (
      <PublicLayout>
        <BookGridSkeleton />
      </PublicLayout>
    );
  }

  if (error) {
    return (
      <PublicLayout>
        <div className="py-20 text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => { setLoading(true); window.location.reload(); }}
            className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-white font-medium hover:bg-slate-900"
          >
            Retry
          </button>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <PageBanner title="Browse Books" text="Explore the collection. Log in to send a borrow request." />

      <div className="mx-auto max-w-7xl space-y-5 px-6 py-10">
        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, author or category..."
              aria-label="Search books"
              className="w-full rounded-xl bg-slate-100 py-3 pl-12 pr-4 text-slate-800 outline-none placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-300"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  category === c ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-400 accent-slate-800"
              />
              Available only
            </label>
            <span>{results.length} book{results.length === 1 ? "" : "s"}</span>
          </div>
        </section>

        {results.length === 0 ? (
          <p className="rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">No books match your search.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {results.map(({ book, available }) => (
              <BookCard key={book.id} book={book} available={available} onSelect={setSelected} />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <BookModal
          book={selected}
          available={availableCopies(selected, loans)}
          user={user}
          onClose={() => setSelected(null)}
        />
      )}
    </PublicLayout>
  );
}