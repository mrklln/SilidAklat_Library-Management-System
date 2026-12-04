
import { useEffect, useState } from "react";
import { coverColor } from "../../store/useBookStore";

const BOOK_COVERS = {
  "1984": "/covers/1984.svg",
  "A Brief History of Time": "/covers/a-brief-history-of-time.svg",
  "Atomic Habits": "/covers/atomic-habits.svg",
  "Clean Code": "/covers/clean-code.svg",
  "Dune": "/covers/dune.svg",
  "Noli Me Tangere": "/covers/noli-me-tangere.svg",
  "Project Hail Mary": "/covers/project-hail-mary.svg",
  "Rich Dad Poor Dad": "/covers/rich-dad-poor-dad.svg",
  "Sapiens": "/covers/sapiens.svg",
  "The Great Gatsby": "/covers/the-great-gatsby.svg",
  "The Hobbit": "/covers/the-hobbit.svg",
  "The Pragmatic Programmer": "/covers/the-pragmatic-programmer.svg",
};

export default function BookCover({
  book,
  className = "",
  textClassName = "",
  showTitle = true,
}) {
  const [failed, setFailed] = useState(false);

  const cover =
    BOOK_COVERS[book?.title] ||
    book?.cover ||
    book?.coverUrl ||
    book?.cover_url ||
    "";

  useEffect(() => {
    setFailed(false);
  }, [book?.id, cover]);

  if (cover && !failed) {
    return (
      <img
        src={cover}
        alt={`${book?.title || "Book"} cover`}
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-end overflow-hidden text-white ${coverColor(
        book?.category
      )} ${textClassName} ${className}`}
    >
      {showTitle ? book?.title : null}
    </div>
  );
}
