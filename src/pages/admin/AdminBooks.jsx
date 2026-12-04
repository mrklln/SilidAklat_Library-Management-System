
import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Edit3 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useBookStore } from "../../store/useBookStore";
import ConfirmModal from "../../components/common/ConfirmModal";
import TableSkeleton from "../../components/common/TableSkeleton";
import BookCover from "../../components/common/BookCover";
import { useModalA11y } from "../../hooks/useModalA11y";

function formatYear(y) {
  return y ? String(y) : "-";
}

const emptyForm = {
  title: "",
  author: "",
  category: "",
  copies: 1,
  year: "",
  description: "",
};

export default function AdminBooks() {
  const books = useBookStore((s) => s.books);
  const fetchBooks = useBookStore((s) => s.fetchBooks);
  const addBook = useBookStore((s) => s.addBook);
  const updateBook = useBookStore((s) => s.updateBook);
  const deleteBook = useBookStore((s) => s.deleteBook);

  const [searchParams] = useSearchParams();

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [initialForm, setInitialForm] = useState(emptyForm);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(true);
  const dialogRef = useRef(null);

  const categories = [
    "Technology",
    "Self-Help",
    "Fiction",
    "Science Fiction",
    "Science",
    "History",
    "Business",
    "Fantasy",
  ];

  useEffect(() => {
    let cancelled = false;

    const loadBooks = async () => {
      try {
        await fetchBooks();
      } catch (err) {
        if (!cancelled) {
          setMsg({
            type: "error",
            text: err.message || "Failed to load books.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadBooks();

    return () => {
      cancelled = true;
    };
  }, [fetchBooks]);

  const isNew = editing === "new";
  const book = editing && !isNew ? editing : null;

  const searchQuery = (searchParams.get("q") || "")
    .trim()
    .toLowerCase();

  const visibleBooks = books.filter((b) =>
    `${b.title} ${b.author} ${b.category}`
      .toLowerCase()
      .includes(searchQuery)
  );

  const formIsDirty = Object.keys(emptyForm).some(
    (key) => String(form[key] ?? "") !== String(initialForm[key] ?? "")
  );

  const openAddForm = () => {
    const nextForm = { ...emptyForm };
    setEditing("new");
    setForm(nextForm);
    setInitialForm(nextForm);
    setConfirmDiscard(false);
    setMsg({ type: "", text: "" });
  };

  const openEditForm = (selectedBook) => {
    const nextForm = {
      title: selectedBook.title || "",
      author: selectedBook.author || "",
      category: selectedBook.category || "",
      copies: selectedBook.copies ?? 1,
      year: selectedBook.year || "",
      description: selectedBook.description || "",
    };

    setEditing(selectedBook);
    setForm(nextForm);
    setInitialForm(nextForm);
    setConfirmDiscard(false);
    setMsg({ type: "", text: "" });
  };

  const closeForm = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setInitialForm({ ...emptyForm });
    setConfirmDiscard(false);
    setMsg({ type: "", text: "" });
  };

  const requestClose = () => {
    if (saving) return;
    if (formIsDirty) {
      setConfirmDiscard(true);
      return;
    }
    closeForm();
  };

  useModalA11y({
    open: editing !== null,
    onClose: requestClose,
    containerRef: dialogRef,
  });

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.author.trim() || !form.category) {
      setMsg({
        type: "error",
        text: "Title, author and category are required.",
      });
      return;
    }

    const copies = Number(form.copies);

    if (!Number.isInteger(copies) || copies < 1) {
      setMsg({
        type: "error",
        text: "Copies must be a whole number of at least 1.",
      });
      return;
    }

    const year = form.year === "" ? null : Number(form.year);

    if (year !== null && (!Number.isInteger(year) || year < 0 || year > 2100)) {
      setMsg({
        type: "error",
        text: "Year must be a whole number between 0 and 2100.",
      });
      return;
    }

    if (!isNew && !book) {
      setMsg({
        type: "error",
        text: "The selected book could not be found.",
      });
      return;
    }

    setSaving(true);

    try {
      const bookData = {
        ...form,
        title: form.title.trim(),
        author: form.author.trim(),
        copies,
        year,
      };

      if (isNew) {
        await addBook(bookData);
      } else {
        await updateBook(book.id, bookData);
      }

      closeForm();

      setMsg({
        type: "success",
        text: isNew ? "Book added successfully." : "Book updated successfully.",
      });
    } catch (err) {
      setMsg({
        type: "error",
        text: err.message || "Failed to save book.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setDeleting(id);

    try {
      await deleteBook(id);
      setMsg({ type: "success", text: "Book deleted successfully." });
    } catch (err) {
      setMsg({
        type: "error",
        text: err.message || "Failed to delete book.",
      });
    } finally {
      setDeleting(null);
      setPendingDelete(null);
    }
  };

  if (loading) {
    return (
      <TableSkeleton
        showTitle
        showSubtitle
        columns={6}
        rows={6}
        showCover
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Manage Books
          </h1>
          <p className="text-slate-600">
            Add, edit, or remove books from the catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900"
        >
          <Plus className="h-5 w-5" />
          Add Book
        </button>
      </div>

      {msg.text && editing === null && (
        <p
          role={msg.type === "error" ? "alert" : "status"}
          className={`rounded-lg px-3 py-2 text-sm ${
            msg.type === "error"
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="rounded-l-lg px-3 py-2.5 font-medium">Title</th>
                <th className="px-3 py-2.5 font-medium">Author</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 font-medium">Copies</th>
                <th className="px-3 py-2.5 font-medium">Year</th>
                <th className="rounded-r-lg px-3 py-2.5 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {visibleBooks.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-10 text-center text-slate-500"
                  >
                    {searchQuery
                      ? "No books match your search."
                      : "No books in catalog."}
                  </td>
                </tr>
              ) : (
                visibleBooks.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <BookCover
                          book={b}
                          className="h-10 w-7 shrink-0 rounded"
                          showTitle={false}
                        />
                        <span className="font-medium text-slate-900">
                          {b.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {b.author}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {b.category}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {b.copies}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {formatYear(b.year)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditForm(b)}
                        className="mr-2 cursor-pointer text-slate-600 hover:text-blue-600"
                        title="Edit"
                        aria-label={`Edit ${b.title}`}
                      >
                        <Edit3 className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPendingDelete(b)}
                        disabled={deleting === b.id}
                        className="text-slate-600 hover:text-red-600 disabled:opacity-50"
                        title="Delete"
                        aria-label={`Delete ${b.title}`}
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete book?"
        message={`Are you sure you want to delete "${pendingDelete?.title}" from the catalog?`}
        confirmText={
          deleting === pendingDelete?.id ? "Deleting..." : "Delete"
        }
        confirmDisabled={deleting === pendingDelete?.id}
        onConfirm={() =>
          pendingDelete && handleDelete(pendingDelete.id)
        }
        onCancel={() => {
          if (deleting === null) setPendingDelete(null);
        }}
      />

      {editing !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
          onClick={requestClose}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-form-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="book-form-title"
              className="mb-4 text-lg font-bold text-slate-900"
            >
              {isNew ? "Add New Book" : `Edit Book — ${book?.title ?? ""}`}
            </h2>

            {msg.type === "error" && msg.text && (
              <p
                role="alert"
                className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {msg.text}
              </p>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    autoFocus
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Author
                  </label>
                  <input
                    type="text"
                    name="author"
                    value={form.author}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, author: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Copies
                  </label>
                  <input
                    type="number"
                    name="copies"
                    value={form.copies}
                    min="1"
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        copies:
                          e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Year
                  </label>
                  <input
                    type="number"
                    name="year"
                    value={form.year}
                    min="0"
                    max="2100"
                    onChange={(e) =>
                      setForm((f) => ({ ...f, year: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  name="description"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={requestClose}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : isNew
                      ? "Add Book"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDiscard}
        title="Discard changes?"
        message="Your unsaved changes will be lost."
        confirmText="Discard"
        onConfirm={closeForm}
        onCancel={() => setConfirmDiscard(false)}
      />
    </div>
  );
}