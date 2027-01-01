import booksData from "@/data/books.json";
import BookShelf, { type Book } from "@/components/books/BookShelf/BookShelf";
import CurrentlyReading from "@/components/books/CurrentlyReading/CurrentlyReading";
import Container from "@/components/layout/Container/Container";
import Section from "@/components/layout/Section/Section";
import { groupBySeries } from "@/lib/books";

const books = booksData as Book[];
const currentBook = books.find((b) => b.shelf === "currently-reading");
const read = groupBySeries(books.filter((b) => b.shelf === "read"));
const wantToRead = groupBySeries(books.filter((b) => b.shelf === "to-read"));

export default function BooksPage() {
  return (
    <main>
      <Section>
        <Container>
          <h1>My Bookshelf</h1>
          {currentBook && <CurrentlyReading book={currentBook} />}
          <BookShelf title="Read" books={read} />
          <BookShelf title="Want to read" books={wantToRead} />
        </Container>
      </Section>
    </main>
  );
}
