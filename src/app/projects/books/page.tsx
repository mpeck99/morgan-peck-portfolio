import booksData from "@/data/books.json";
import BookShelf, { type Book } from "@/components/books/BookShelf/BookShelf";
import Container from "@/components/layout/Container/Container";
import Section from "@/components/layout/Section/Section";

const books = booksData as Book[];

export default function BooksPage() {
  return (
    <main>
      <Section>
        <Container>
          <h1>My Bookshelf</h1>
          <BookShelf
            title="Currently reading"
            alwaysOpen
            books={books.filter((b) => b.shelf === "currently-reading")}
          />
          <BookShelf title="Read" books={books.filter((b) => b.shelf === "read")} />
          <BookShelf title="Want to read" books={books.filter((b) => b.shelf === "to-read")} />
        </Container>
      </Section>
    </main>
  );
}
