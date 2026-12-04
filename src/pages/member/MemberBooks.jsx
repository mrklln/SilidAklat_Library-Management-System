
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import BookCard from "../../components/member/BookCard";
import { useBookStore, availableCopies } from "../../store/useBookStore";

function MemberBookGridSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      {/* Heading */}
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
      </div>

      {/* Filters */}
      <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 w-20 rounded-full bg-slate-200" />
          ))}
        </div>

        <div className="flex justify-between">
          <div className="h-4 w-28 rounded bg-slate-200" />
          <div className="h-4 w-20 rounded bg-slate-200" />
        </div>
      </section>

      {/* Book cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl bg-white p-3 shadow-sm"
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
  );
}

export default function MemberBooks() {
  const books = useBookStore((s) => s.books);
  const fetchBooks = useBookStore((s) => s.fetchBooks);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        await fetchBooks();
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || "Failed to load books.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [fetchBooks, reloadKey]);

  const [params, setParams] = useSearchParams();
  const rawQuery = params.get("q") || "";
  const q = rawQuery.trim().toLowerCase();

  const [category, setCategory] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(books.map((b) => b.category)),
    ].sort((a, b) =>
      a === "All" ? -1 : a.localeCompare(b)
    ),
    [books]
  );

  const results = useMemo(
    () =>
      books
        .filter((b) => category === "All" || b.category === category)
        .filter(
          (b) =>
            !q ||
            `${b.title} ${b.author} ${b.category}`
              .toLowerCase()
              .includes(q)
        )
        .map((b) => ({
          book: b,
          available: availableCopies(b),
        }))
        .filter(({ available }) => !availableOnly || available > 0)
        .sort((a, b) => a.book.title.localeCompare(b.book.title)),
    [books, category, q, availableOnly]
  );

  const clearFilters = () => {
    setParams({});
    setCategory("All");
    setAvailableOnly(false);
  };

  if (loading) {
    return <MemberBookGridSkeleton />;
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 rounded-xl bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-900"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Browse Books
        </h1>
        <p className="text-slate-600">
          Find your next read and send a borrow request.
        </p>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={rawQuery}
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})}
            placeholder="Search by title, author or category..."
            aria-label="Search books"
            className="w-full rounded-xl bg-slate-100 py-3 pl-12 pr-4 text-slate-800 outline-none placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-300"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                category === c
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-700">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-400 accent-slate-800"
            />
            Available only
          </label>

          <div className="flex items-center gap-3 text-slate-600">
            <span>
              {results.length} book{results.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </section>

      {results.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="text-slate-500">
            {q
              ? `No books match “${rawQuery.trim()}”.`
              : category !== "All" || availableOnly
                ? "No books match these filters."
                : "No books are available yet."}
          </p>
          {(q || category !== "All" || availableOnly) && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {results.map(({ book, available }) => (
            <BookCard
              key={book.id}
              book={book}
              available={available}
            />
          ))}
        </div>
      )}
    </div>
  );
}
