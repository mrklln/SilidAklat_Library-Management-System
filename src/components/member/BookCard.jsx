import { Link } from "react-router-dom";
import BookCover from "../common/BookCover";

export default function BookCard({ book, available, onSelect }) {
  const inStock = available > 0;
  const cls =
    "group flex cursor-pointer flex-col rounded-2xl bg-white p-3 text-left shadow-sm transition hover:shadow-md";

  const inner = (
    <>
      <BookCover
        book={book}
        className="aspect-[2/3] w-full rounded-xl"
        textClassName="p-3 text-sm font-bold leading-tight"
      />

      <div className="mt-3 flex flex-1 flex-col">
        <h3 className="font-bold leading-tight text-slate-900 group-hover:underline">{book.title}</h3>
        <p className="mt-0.5 text-sm text-slate-500">{book.author}</p>
        <p className="mt-2 text-xs text-slate-500">{book.category}</p>
        <span
          className={`mt-3 w-fit rounded-full px-3 py-1 text-xs font-semibold ${
            inStock ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}
        >
          {inStock ? `Available (${available})` : "Unavailable"}
        </span>
      </div>
    </>
  );

  if (onSelect) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(book)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(book))}
        className={cls}
      >
        {inner}
      </div>
    );
  }

  return (
    <Link to={`/member/books/${book.id}`} className={cls}>
      {inner}
    </Link>
  );
}