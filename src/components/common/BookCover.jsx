import { useState } from "react";
import { coverColor } from "../../store/useBookStore";

export default function BookCover({
  book,
  className = "",
  textClassName = "",
  showTitle = true,
}) {
  const [failed, setFailed] = useState(false);
  const cover = book?.cover;

  if (cover && !failed) {
    return (
      <img
        src={cover}
        alt=""
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-end overflow-hidden text-white ${coverColor(book?.category)} ${textClassName} ${className}`}
    >
      {showTitle ? book?.title : null}
    </div>
  );
}
