"use client";

import { useState } from "react";
import type { Book } from "@/components/books/BookShelf/BookShelf";
import { getBookFacts } from "@/lib/books";
import styles from "./CurrentlyReading.module.scss";

// Blurbs longer than this many characters start shortened, with a Read more button.
const LONG_DESCRIPTION = 500;

export default function CurrentlyReading({ book }: { book: Book }) {
  const [expanded, setExpanded] = useState(false);
  const facts = getBookFacts(book);
  const isLong = book.description !== null && book.description.length > LONG_DESCRIPTION;

  return (
    <section className={styles.callout} aria-labelledby="currently-reading">
      {book.cover && <img src={book.cover} alt="" className={styles.cover} />}
      <div className={styles.details}>
        <h2 id="currently-reading" className={styles.label}>
          Currently reading
        </h2>
        <h3 className={styles.title}>{book.title}</h3>
        <p>by {book.author}</p>
        {book.series && (
          <p>
            {book.series.name}, book {book.series.number}
          </p>
        )}
        {facts && <p>{facts}</p>}
        {book.description && (
          <p
            className={`${styles.description} ${isLong && !expanded ? styles["description--short"] : ""}`}
          >
            {book.description}
          </p>
        )}
        {isLong && (
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Read less" : "Read more"}
          </button>
        )}
      </div>
    </section>
  );
}
