import type { Book } from "@/components/books/BookShelf/BookShelf";

// Series numbers are text, like "2", "1.5" or "0.1-0.5". parseFloat reads the
// first number, so "0.1-0.5" sorts as 0.1.
function seriesOrder(book: Book): number {
  return parseFloat(book.series?.number ?? "") || 0;
}

// Puts books from the same series next to each other, first to last.
// A series sits where its first book was in the list, and books without a
// series stay in their own spot.
export function groupBySeries(books: Book[]): Book[] {
  const groups = new Map<string, Book[]>();

  for (const book of books) {
    const key = book.series ? `series:${book.series.name}` : `book:${book.id}`;
    groups.set(key, [...(groups.get(key) ?? []), book]);
  }

  return [...groups.values()].flatMap((group) =>
    group.sort((a, b) => seriesOrder(a) - seriesOrder(b))
  );
}

// Joins the page count and rating into one line, skipping whatever is missing.
export function getBookFacts(book: Book) {
  return [
    book.pages !== null && `${book.pages} pages`,
    book.rating !== null && `${book.rating} out of 5 stars`,
  ]
    .filter(Boolean)
    .join(" · ");
}
