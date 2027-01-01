"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import styles from "./BookShelf.module.scss";

export type Book = {
  id: string;
  title: string;
  author: string;
  shelf: "currently-reading" | "read" | "to-read";
  rating: number | null;
  pages: number | null;
  description: string | null;
  cover: string | null;
  dateRead: string | null;
};

type BookShelfProps = { title: string; books: Book[]; alwaysOpen?: boolean };

function getBookFacts(book: Book) {
  return [
    book.pages !== null && `${book.pages} pages`,
    book.rating !== null && `${book.rating} out of 5 stars`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function BookShelf({ title, books, alwaysOpen = false }: BookShelfProps) {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();

  const selectedFacts = selectedBook && getBookFacts(selectedBook);

  function openBook(book: Book) {
    // Render the book before opening, so the close button is there to focus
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
        {books.map((book) => {
          const facts = getBookFacts(book);

          return (
            <li key={book.id} className={`${styles.book} ${alwaysOpen ? styles.open : ""}`}>
              {alwaysOpen ? (
                <div className={styles.cover} aria-hidden="true">
                  {book.title}
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.cover}
                  aria-haspopup="dialog"
                  onClick={() => openBook(book)}
                >
                  {book.cover ? <img src={book.cover} alt={book.title} /> : book.title}
                </button>
              )}

              {alwaysOpen && (
                <div className={styles.details}>
                  {book.cover && <img src={book.cover} alt="" />}
                  <h3>{book.title}</h3>
                  <p>by {book.author}</p>
                  {facts && <p>{facts}</p>}
                  {book.description && <p>{book.description}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {!alwaysOpen && (
        <dialog
          ref={dialogRef}
          className={styles.modal}
          aria-labelledby={titleId}
          // Only close when the press also started on the backdrop, so dragging to
          // select text and letting go outside the modal doesn't close it.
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
                {selectedFacts && <p>{selectedFacts}</p>}
                {selectedBook.description && <p>{selectedBook.description}</p>}
              </div>
            </div>
          )}
        </dialog>
      )}
    </div>
  );
}
