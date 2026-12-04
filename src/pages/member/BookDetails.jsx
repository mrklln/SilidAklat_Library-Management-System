
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookPlus } from "lucide-react";
import ConfirmModal from "../../components/common/ConfirmModal";
import BookDetailsSkeleton from "../../components/common/BookDetailsSkeleton";
import BookCover from "../../components/common/BookCover";
import { useAuthStore } from "../../store/useAuthStore";
import {
  useBookStore,
  availableCopies,
} from "../../store/useBookStore";
import { useLoanStore, BORROW_OPTIONS } from "../../store/useLoanStore";
import { useNotificationStore } from "../../store/useNotificationStore";

export default function BookDetails() {
  const { id } = useParams();

  const user = useAuthStore((s) => s.user);
  const book = useBookStore((s) =>
    s.books.find((b) => String(b.id) === id)
  );
  const fetchBooks = useBookStore((s) => s.fetchBooks);
  const loans = useLoanStore((s) => s.loans);
  const requestBorrow = useLoanStore((s) => s.requestBorrow);
  const addNotification = useNotificationStore((s) => s.add);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const [borrowDays, setBorrowDays] = useState(14);
  const [fetchDone, setFetchDone] = useState(false);

  useEffect(() => {
    if (book) return;

    let cancelled = false;

    fetchBooks()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFetchDone(true);
      });

    return () => {
      cancelled = true;
    };
  }, [book, fetchBooks]);

  if (!book && !fetchDone) {
    return <BookDetailsSkeleton />;
  }

  if (!book) {
    return (
      <div className="space-y-3">
        <p className="text-slate-700">
          That book could not be found.
        </p>

        <Link
          to="/member/books"
          className="font-semibold text-slate-900 underline"
        >
          Back to Browse Books
        </Link>
      </div>
    );
  }

  const available = availableCopies(book, loans);

  const myActive = loans.find(
    (l) =>
      l.userId === user.id &&
      String(l.bookId) === String(book.id) &&
      ["Pending", "Borrowed"].includes(l.status)
  );

  const handleBorrow = async () => {
    setConfirmOpen(false);

    const result = await requestBorrow(
      book,
      user.id,
      borrowDays
    );

    if (!result.ok) {
      setError(result.message);
      return;
    }

    addNotification(
      `Your ${borrowDays}-day request for "${book.title}" was sent. Waiting for approval.`
    );
  };

  let blocked = "";

  if (myActive) {
    blocked =
      myActive.status === "Pending"
        ? "You already requested this book."
        : "You are currently borrowing this book.";
  } else if (available === 0) {
    blocked = "No copies are available right now.";
  }

  return (
    <div className="space-y-5">
      <Link
        to="/member/books"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Books
      </Link>

      <section className="grid gap-6 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-[14rem_1fr]">
        <BookCover
          book={book}
          className="aspect-[2/3] w-full max-w-[14rem] rounded-xl"
          textClassName="p-4 text-lg font-bold leading-tight"
        />

        <div>
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            {book.category}
          </span>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
            {book.title}
          </h1>

          <p className="mt-1 text-lg text-slate-600">
            by {book.author}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Published</dt>
              <dd className="font-semibold text-slate-900">
                {book.year}
              </dd>
            </div>

            <div>
              <dt className="text-slate-500">Copies available</dt>
              <dd className="font-semibold text-slate-900">
                {available} of {book.copies}
              </dd>
            </div>

            <div>
              <dt className="text-slate-500">Maximum loan period</dt>
              <dd className="font-semibold text-slate-900">
                14 days
              </dd>
            </div>
          </dl>

          <p className="mt-5 max-w-prose text-slate-700">
            {book.description}
          </p>

          {!blocked && (
            <div className="mt-5 max-w-xs">
              <label
                htmlFor="borrowDays"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Choose borrowing duration
              </label>

              <select
                id="borrowDays"
                value={borrowDays}
                onChange={(e) => {
                  setBorrowDays(Number(e.target.value));
                  setError("");
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
              >
                {BORROW_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs text-slate-500">
                Your due date will be calculated when the librarian approves your request.
              </p>
            </div>
          )}

          {(error || blocked) && (
            <p
              role="alert"
              className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"
            >
              {error || blocked}
            </p>
          )}

          <button
            type="button"
            disabled={!!blocked}
            onClick={() => setConfirmOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <BookPlus className="h-5 w-5" />
            Borrow this book
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmOpen}
        title="Send borrow request?"
        message={`Request "${book.title}" for ${borrowDays} days? A librarian will review it, and your due date will be calculated when it is approved.`}
        confirmText="Send request"
        onConfirm={handleBorrow}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
