"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { getBookFacts } from "@/lib/books";
import styles from "./BookShelf.module.scss";

export type Book = {
  id: string;
  title: string;
  series: { name: string; number: string } | null;
  author: string;
  shelf: "currently-reading" | "read" | "to-read";
  rating: number | null;
  pages: number | null;
  description: string | null;
  cover: string | null;
  dateRead: string | null;
  categories: string[];
  subjects: string[];
  subtitle: string | null;
  authors: string[];
  language: string | null;
  averageRating: number | null;
  ratingCount: number;
  isbn10: string | null;
  isbn13: string | null;
};

type BookShelfProps = { title: string; books: Book[] };

export default function BookShelf({ title, books }: BookShelfProps) {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();

  const selectedFacts = selectedBook && getBookFacts(selectedBook);

  function openBook(book: Book) {
    flushSync(() => setSelectedBook(book));
    dialogRef.current?.showModal();
    contentRef.current?.scrollTo(0, 0);
    closeRef.current?.focus();
  }

  function closeBook() {
    dialogRef.current?.close();
  }

  return (
    <div className={styles.shelf}>
      <h2>{title}</h2>
      <ul className={styles.books}>
        {books.map((book) => (
          <li key={book.id} className={styles.book}>
            <button
              type="button"
              className={styles.cover}
              aria-haspopup="dialog"
              onClick={() => openBook(book)}
            >
              {book.cover ? <img src={book.cover} alt={book.title} /> : book.title}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className={styles.modal}
        aria-labelledby={titleId}
        onMouseDown={(e) => {
          pressedBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (pressedBackdrop.current && e.target === e.currentTarget) closeBook();
        }}
      >
        {selectedBook && (
          <div ref={contentRef} className={styles.modalContent}>
            <button
              ref={closeRef}
              type="button"
              className={styles.close}
              aria-label="Close book details"
              onClick={closeBook}
            >
              <X aria-hidden="true" />
            </button>
            {selectedBook.cover && (
              <img src={selectedBook.cover} alt="" className={styles.modalCover} />
            )}
            <div className={styles.modalDetails}>
              <h3 id={titleId}>{selectedBook.title}</h3>
              <p>by {selectedBook.author}</p>
              {selectedBook.series && (
                <p>
                  {selectedBook.series.name}, book {selectedBook.series.number}
                </p>
              )}
              {selectedFacts && <p>{selectedFacts}</p>}
              {selectedBook.description && <p>{selectedBook.description}</p>}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
