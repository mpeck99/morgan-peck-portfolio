// Turns a Goodreads export into src/data/books.json.
//
//   1. Export your library: https://www.goodreads.com/review/import
//   2. Save the file as scripts/data/goodreads.csv
//   3. Put GOOGLE_BOOKS_API_KEY=your-key in .env.local
//   4. Run: node scripts/fetch-books.mjs
//
// Goodreads decides which books there are, their shelf, rating and date read.
// Google Books adds the description and cover, and Open Library fills gaps.
// Run it again after each new export: details already saved are kept.

import fs from "fs";
import XLSX from "xlsx";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });

const API_KEY = process.env.GOOGLE_BOOKS_API_KEY;
const CSV_PATH = "./scripts/data/goodreads.csv";
const OUTPUT_PATH = "./src/data/books.json";
// Optional, for books neither site knows or gets wrong. Anything here wins:
// { "34745849": { "cover": "/images/books/a-palace-fractured.jpg", "description": "..." } }
// The number is the book's id in books.json.
const FIXES_PATH = "./scripts/data/book-fixes.json";
const SHELVES = ["currently-reading", "read", "to-read"];

// Thrown when there is no point asking Google again during this run.
class GoogleStoppedError extends Error {}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- Step 1: read the Goodreads export ----------

// Goodreads writes ISBNs as ="9780547928227" so that Excel keeps the zeros.
function cleanIsbn(value) {
  return String(value ?? "").replace(/[^0-9Xx]/g, "") || null;
}

// "The Hobbit (The Lord of the Rings, #0)" -> "The Hobbit"
function cleanTitle(value) {
  return String(value)
    .replace(/\s*\([^()]*#[^()]*\)\s*$/, "")
    .trim();
}

// Only the columns named here are used, so private notes and reviews
// never reach books.json.
function readGoodreads() {
  const csv = fs.readFileSync(CSV_PATH, "utf8");
  // raw: true keeps every cell as text, so ISBNs and dates aren't changed.
  const workbook = XLSX.read(csv, { type: "string", raw: true });
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

  return rows
    .filter((row) => row["Book Id"] && row["Title"])
    .map((row) => ({
      isbn: cleanIsbn(row["ISBN13"]) ?? cleanIsbn(row["ISBN"]),
      book: {
        id: String(row["Book Id"]),
        title: cleanTitle(row["Title"]),
        author: String(row["Author"] ?? "")
          .replace(/\s+/g, " ")
          .trim(),
        shelf: row["Exclusive Shelf"],
        rating: Number(row["My Rating"]) || null, // Goodreads uses 0 for "not rated"
        dateRead: row["Date Read"]?.replaceAll("/", "-") || null,
        pages: Number(row["Number of Pages"]) || null,
        description: null,
        cover: null,
      },
    }));
}

// ---------- Step 2: look up what Goodreads doesn't export ----------

const words = (text) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !["the", "a", "an", "and"].includes(word));

// Search results often include other books, so check before trusting one.
// Most of the words in each title (ignoring subtitles) must be in the other,
// and the author's last name must match. "The New Moon" by an astronomer is
// not Stephenie Meyer's "New Moon", and a box set isn't the book inside it.
function sameBook(book, title = "", authors = []) {
  const ours = words(book.title.split(":")[0]);
  const theirs = words(title.split(/[:(]/)[0]);
  const overlap = (a, b) => a.filter((w) => b.includes(w)).length / (a.length || 1);
  const lastName = words(book.author).at(-1);

  return (
    overlap(ours, theirs) >= 0.6 &&
    overlap(theirs, ours) >= 0.6 &&
    authors.some((author) => words(author).includes(lastName))
  );
}

// Some editions only have a content warning or a bookseller's note.
function cleanDescription(value) {
  const text = value
    ?.replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const isJunk = /^"?please note that this book contains|content warning|\[bokinfo\]/i;
  return !text || text.length < 80 || (text.length < 300 && isJunk.test(text)) ? null : text;
}

const hasGaps = (book) => !book.pages || !book.description || !book.cover;

// Google Books often fails for a moment (a 5xx answer), so try again a few times.
async function askGoogle(query) {
  const params = new URLSearchParams({ q: query, maxResults: "20", key: API_KEY });

  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
    if (res.ok) return (await res.json()).items ?? [];

    if (res.status === 429) throw new GoogleStoppedError("Google's request limit was reached.");
    if ([400, 401, 403].includes(res.status)) {
      throw new GoogleStoppedError("Google refused the request. Check GOOGLE_BOOKS_API_KEY.");
    }
    if (attempt === 4) throw new Error(`Google Books answered ${res.status} four times`);
    await delay(1000 * attempt);
  }
}

async function searchGoogle(query, book) {
  const items = await askGoogle(query);
  return items
    .map((item) => item.volumeInfo)
    .filter((v) => (v.language ?? "en") === "en" && sameBook(book, v.title, v.authors));
}

// Google lists many editions of a book, and some have no cover or description.
// So go through every matching edition, and try the next search each time
// something is still missing.
//
// These are plain searches on purpose: Google's intitle: and inauthor: filters
// have been returning nothing. sameBook() does that checking instead.
async function fillFromGoogle({ isbn, book }) {
  const queries = [
    isbn && `isbn:${isbn}`,
    `${book.title} ${book.author}`,
    book.title,
    // Google often has "and" where Goodreads has "&".
    book.title.includes("&") && `${book.title.replaceAll("&", "and")} ${book.author}`,
  ];

  for (const query of queries) {
    if (!query || !hasGaps(book)) continue;
    try {
      for (const info of await searchGoogle(query, book)) {
        fillGaps(book, {
          pages: info.pageCount, // 0 means Google doesn't know
          description: cleanDescription(info.description),
          cover: info.imageLinks?.thumbnail
            ?.replace("http://", "https://")
            .replace("&edge=curl", ""),
        });
      }
    } catch (err) {
      if (err instanceof GoogleStoppedError) throw err;
      console.log(`  ${err.message}`);
    }
  }
}

async function openLibrary(path) {
  const res = await fetch(`https://openlibrary.org/${path}`);
  if (!res.ok) throw new Error(`Open Library answered ${res.status}`);
  return res.json();
}

async function fillFromOpenLibrary({ isbn, book }) {
  if (isbn) {
    const key = `ISBN:${isbn}`;
    const info = (await openLibrary(`api/books?bibkeys=${key}&jscmd=data&format=json`))[key];
    fillGaps(book, { pages: info?.number_of_pages, cover: info?.cover?.large });
  }

  if (!book.cover) {
    const params = new URLSearchParams({
      title: book.title.replaceAll("&", "and"),
      author: book.author,
      fields: "title,author_name,cover_i",
    });
    const { docs = [] } = await openLibrary(`search.json?${params}`);
    const match = docs.find((d) => d.cover_i && sameBook(book, d.title, d.author_name));
    if (match) book.cover = `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg`;
  }
}

// Fills only the gaps, so an empty lookup can't wipe something already saved.
function fillGaps(book, extra) {
  for (const field of ["pages", "description", "cover"]) {
    book[field] ??= extra?.[field] || null;
  }
}

// ---------- Step 3: put it together and save ----------

async function run() {
  if (!fs.existsSync(CSV_PATH)) throw new Error(`No Goodreads export found at ${CSV_PATH}`);

  const all = readGoodreads();
  const entries = all.filter(({ book }) => SHELVES.includes(book.shelf));
  if (entries.length === 0) throw new Error("No books found in the export. Nothing was changed.");
  if (entries.length < all.length) {
    console.log(`Skipped ${all.length - entries.length} books on shelves the page doesn't show.`);
  }

  const saved = fs.existsSync(OUTPUT_PATH) ? JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8")) : [];
  const savedById = new Map(saved.map((book) => [book.id, book]));
  const fixes = fs.existsSync(FIXES_PATH) ? JSON.parse(fs.readFileSync(FIXES_PATH, "utf8")) : {};
  for (const { book } of entries) {
    Object.assign(book, fixes[book.id]);
    fillGaps(book, savedById.get(book.id));
  }

  const save = () =>
    fs.writeFileSync(
      OUTPUT_PATH,
      JSON.stringify(
        entries.map((e) => e.book),
        null,
        2
      ) + "\n"
    );
  save();

  const toLookUp = entries.filter(({ book }) => hasGaps(book));
  console.log(`${entries.length} books, ${toLookUp.length} to look up`);

  let googleStopped = !API_KEY;
  if (!API_KEY) {
    console.log("No GOOGLE_BOOKS_API_KEY in .env.local, so using Open Library only for now.");
  }

  for (const [i, entry] of toLookUp.entries()) {
    const { book } = entry;
    console.log(`[${i + 1}/${toLookUp.length}] ${book.title}`);

    if (!googleStopped) {
      try {
        await fillFromGoogle(entry);
      } catch (err) {
        googleStopped = err instanceof GoogleStoppedError;
        console.log(`  ${err.message}`);
        if (googleStopped)
          console.log("  Using Open Library only. Run this again later for the rest.");
      }
    }

    if (!book.cover || !book.pages) {
      try {
        await fillFromOpenLibrary(entry);
      } catch (err) {
        console.log(`  ${err.message}`);
      }
    }

    save();
    await delay(500);
  }

  const stillMissing = entries.filter(({ book }) => hasGaps(book));
  console.log(`Done. ${stillMissing.length} books still have gaps.`);
  for (const { book } of stillMissing) {
    const gaps = ["cover", "description", "pages"].filter((field) => !book[field]);
    console.log(`  ${book.id} ${book.title}: no ${gaps.join(", ")}`);
  }
}

run().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
