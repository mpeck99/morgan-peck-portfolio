// Turns a Goodreads export into src/data/books.json.
//
//   1. Export your library: https://www.goodreads.com/review/import
//   2. Save the file as scripts/data/goodreads.csv
//   3. Put GOOGLE_BOOKS_API_KEY=your-key in .env.local
//   4. Run: node scripts/fetch-books.mjs
//
// Goodreads decides which books there are, their shelf, rating and date read.
// Google Books adds the description and cover, and Open Library fills gaps.
// Run it again after each new export: details already saved are kept, and if a
// run gets cut short, the next one carries on where it stopped.
//
// Everything both sites know is saved in scripts/data/book-details.json, so you
// can look through it. The site never loads that file. To use something from it
// on the page, add it to pickDetails() below and run this again.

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
const DETAILS_PATH = "./scripts/data/book-details.json";
// Open Library can list dozens of subjects, and books.json is sent to every
// visitor, so only this many go in it. book-details.json has them all.
const MAX_SUBJECTS = 15;
const SHELVES = ["currently-reading", "read", "to-read"];

// Thrown when there is no point asking Google again during this run.
class GoogleStoppedError extends Error {}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readJson = (path, fallback) =>
  fs.existsSync(path) ? JSON.parse(fs.readFileSync(path, "utf8")) : fallback;

const writeJson = (path, data) => fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");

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

// "Fourth Wing (The Empyrean, #1)" -> { name: "The Empyrean", number: "1" }
// The number stays as text because some are like "1.5" or "0.1-0.5".
function getSeries(value) {
  const match = String(value).match(/\(([^()]+?),?\s+#([^()]+)\)\s*$/);
  return match ? { name: match[1], number: match[2] } : null;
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
      isbn10: cleanIsbn(row["ISBN"]),
      isbn13: cleanIsbn(row["ISBN13"]),
      book: {
        id: String(row["Book Id"]),
        title: cleanTitle(row["Title"]),
        series: getSeries(row["Title"]),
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
async function askGoogle(path, params = {}) {
  const search = new URLSearchParams({ ...params, key: API_KEY });

  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://www.googleapis.com/books/v1/${path}?${search}`);
    if (res.ok) return res.json();
    if (res.status === 404) return null;

    if (res.status === 429) throw new GoogleStoppedError("Google's request limit was reached.");
    if ([400, 401, 403].includes(res.status)) {
      throw new GoogleStoppedError("Google refused the request. Check GOOGLE_BOOKS_API_KEY.");
    }
    if (attempt === 4) throw new Error(`Google Books answered ${res.status} four times`);
    await delay(1000 * attempt);
  }
}

const isSameVolume = (book, info) =>
  (info.language ?? "en") === "en" && sameBook(book, info.title, info.authors);

async function searchGoogle(query, book) {
  const data = await askGoogle("volumes", { q: query, maxResults: "20" });
  return (data?.items ?? []).filter((item) => isSameVolume(book, item.volumeInfo));
}

// These are plain searches on purpose: Google's intitle: and inauthor: filters
// have been returning nothing. sameBook() does that checking instead.
function googleQueries({ isbn, book }) {
  return [
    isbn && `isbn:${isbn}`,
    `${book.title} ${book.author}`,
    book.title,
    // Google often has "and" where Goodreads has "&".
    book.title.includes("&") && `${book.title.replaceAll("&", "and")} ${book.author}`,
  ].filter(Boolean);
}

// Google lists many editions of a book, and some have no cover or description.
// So go through every matching edition, and try the next search each time
// something is still missing.
async function fillFromGoogle(entry) {
  const { book } = entry;

  for (const query of googleQueries(entry)) {
    if (!hasGaps(book)) break;
    try {
      for (const { volumeInfo: info } of await searchGoogle(query, book)) {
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

// Everything Google has on one edition. Asking for a book by its Google id gives
// fuller categories than a search does ("Fiction / Fantasy / Romance" instead of
// just "Fiction"). Prefers the edition the cover came from, unless that one has
// no categories and another one does.
async function getGoogleDetails(entry) {
  const { book } = entry;
  const coverId = book.cover?.match(/^https:\/\/books\.google\.com\/.*[?&]id=([^&]+)/)?.[1];
  let best = coverId ? await askGoogle(`volumes/${coverId}`) : null;
  if (best && !isSameVolume(book, best.volumeInfo)) best = null;
  if (best?.volumeInfo.categories) return best;

  for (const query of googleQueries(entry)) {
    const matches = await searchGoogle(query, book);
    const match = matches.find((m) => m.volumeInfo.categories) ?? (best ? null : matches[0]);
    if (match) best = (await askGoogle(`volumes/${match.id}`)) ?? match;
    if (best?.volumeInfo.categories) break;
  }
  return best;
}

// Open Library asks for no more than one request a second.
async function openLibrary(path) {
  for (let attempt = 1; ; attempt++) {
    await delay(1000 * attempt);
    const res = await fetch(`https://openlibrary.org/${path}`);
    if (res.ok) return res.json();
    if (attempt === 3 || (res.status < 500 && res.status !== 429)) {
      throw new Error(`Open Library answered ${res.status}`);
    }
  }
}

async function searchOpenLibrary(params, book) {
  const { docs = [] } = await openLibrary(`search.json?${new URLSearchParams(params)}`);
  return docs.filter((doc) => sameBook(book, doc.title, doc.author_name));
}

const titleAndAuthor = (book) => ({
  title: book.title.replaceAll("&", "and"),
  author: book.author,
});

async function fillFromOpenLibrary({ isbn, book }) {
  if (isbn) {
    const key = `ISBN:${isbn}`;
    const info = (await openLibrary(`api/books?bibkeys=${key}&jscmd=data&format=json`))[key];
    fillGaps(book, { pages: info?.number_of_pages, cover: info?.cover?.large });
  }

  if (!book.cover) {
    const params = { ...titleAndAuthor(book), fields: "title,author_name,cover_i" };
    const match = (await searchOpenLibrary(params, book)).find((doc) => doc.cover_i);
    if (match) book.cover = `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg`;
  }
}

// Everything useful Open Library has. "summary" covers all editions of the book
// together (subjects, ratings, first year published), and "work" is its own page.
async function getOpenLibraryDetails({ isbn, book }) {
  const fields = [
    "key,title,subtitle,author_name,author_key,first_publish_year,edition_count",
    "number_of_pages_median,language,publisher,cover_i,ratings_average,ratings_count",
    "want_to_read_count,currently_reading_count,already_read_count",
    "subject,person,place,time",
  ].join(",");

  let matches = isbn ? await searchOpenLibrary({ q: `isbn:${isbn}`, fields }, book) : [];
  if (!matches.some((doc) => doc.subject)) {
    matches = [...matches, ...(await searchOpenLibrary({ ...titleAndAuthor(book), fields }, book))];
  }

  const summary = matches.find((doc) => doc.subject) ?? matches[0];
  if (!summary) return null;
  return { summary, work: await openLibrary(`${summary.key.slice(1)}.json`) };
}

// ["Fiction / Fantasy / Epic", "Fiction / Romance / Fantasy"]
//   -> ["Fiction", "Fantasy", "Epic", "Romance"]
function splitCategories(categories = []) {
  const names = new Map();

  for (const part of categories.flatMap((category) => category.split(/\s*\/\s*|\s+-\s+/))) {
    // "General" says nothing, and codes like "FIC027030" are for bookshops.
    if (!part || part === "General" || /^[A-Z]{3}\d{6}$/.test(part)) continue;
    // Some editions shout: "FICTION" -> "Fiction"
    const name =
      part.length > 3 && part === part.toUpperCase()
        ? part.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
        : part;
    if (!names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
  }
  return [...names.values()];
}

function cleanSubjects(subjects = []) {
  const seen = new Set();
  return subjects
    .filter((subject) => {
      const key = subject.toLowerCase();
      // Skips repeats and library codes like "nyt:hardcover-fiction=2023-05-21"
      if (seen.has(key) || /[:=]/.test(subject)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_SUBJECTS);
}

// What goes from book-details.json into books.json for every book.
function pickDetails({ book, isbn, isbn10, isbn13 }, { google, openLibrary } = {}) {
  const info = google?.volumeInfo;
  const summary = openLibrary?.summary;
  const googleIsbn = (type) =>
    info?.industryIdentifiers?.find((id) => id.type === type)?.identifier ?? null;

  // Google lists co-authors. Goodreads' main author always comes first.
  const lastName = (name) => words(name).at(-1);
  const coAuthors = (info?.authors ?? []).filter((a) => lastName(a) !== lastName(book.author));

  return {
    subtitle: info?.subtitle ?? null,
    authors: [book.author, ...coAuthors],
    language: info?.language ?? null,
    categories: splitCategories(info?.categories),
    subjects: cleanSubjects(summary?.subject),
    // From Open Library readers. Some are based on a single rating, so check
    // ratingCount before showing it.
    averageRating: summary?.ratings_average ? Number(summary.ratings_average.toFixed(2)) : null,
    ratingCount: summary?.ratings_count ?? 0,
    // Goodreads has the ISBNs of your own edition. Google fills in when it has none.
    isbn10: isbn ? isbn10 : googleIsbn("ISBN_10"),
    isbn13: isbn ? isbn13 : googleIsbn("ISBN_13"),
  };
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

  const savedById = new Map(readJson(OUTPUT_PATH, []).map((book) => [book.id, book]));
  const fixes = readJson(FIXES_PATH, {});
  const details = readJson(DETAILS_PATH, {});
  for (const entry of entries) {
    const { book } = entry;
    Object.assign(book, pickDetails(entry, details[book.id]), fixes[book.id]);
    fillGaps(book, savedById.get(book.id));
  }

  const save = () => {
    writeJson(
      OUTPUT_PATH,
      entries.map((e) => e.book)
    );
    writeJson(DETAILS_PATH, details);
  };
  save();

  const toLookUp = entries.filter(({ book }) => {
    const { google, openLibrary } = details[book.id] ?? {};
    return hasGaps(book) || !google || !openLibrary;
  });
  console.log(`${entries.length} books, ${toLookUp.length} to look up`);

  let googleStopped = !API_KEY;
  if (!API_KEY) {
    console.log("No GOOGLE_BOOKS_API_KEY in .env.local, so using Open Library only for now.");
  }

  for (const [i, entry] of toLookUp.entries()) {
    const { book } = entry;
    const found = (details[book.id] ??= { title: book.title });
    console.log(`[${i + 1}/${toLookUp.length}] ${book.title}`);

    if (!googleStopped) {
      try {
        await fillFromGoogle(entry);
        found.google ??= await getGoogleDetails(entry);
      } catch (err) {
        googleStopped = err instanceof GoogleStoppedError;
        console.log(`  ${err.message}`);
        if (googleStopped) {
          console.log("  Using Open Library only. Run this again later for the rest.");
        }
      }
    }

    try {
      if (!book.cover || !book.pages) await fillFromOpenLibrary(entry);
      found.openLibrary ??= await getOpenLibraryDetails(entry);
    } catch (err) {
      console.log(`  ${err.message}`);
    }

    Object.assign(book, pickDetails(entry, found), fixes[book.id]);
    save();
    await delay(500);
  }

  const stillMissing = entries.filter(({ book }) => hasGaps(book));
  console.log(`Done. ${stillMissing.length} books still have gaps.`);
  for (const { book } of stillMissing) {
    const gaps = ["cover", "description", "pages"].filter((field) => !book[field]);
    console.log(`  ${book.id} ${book.title}: no ${gaps.join(", ")}`);
  }

  const count = (test) => entries.filter(({ book }) => test(book)).length;
  console.log(
    `Full details: ${count((b) => details[b.id]?.google)} from Google, ` +
      `${count((b) => details[b.id]?.openLibrary)} from Open Library.`
  );
  console.log(
    `In books.json: ${count((b) => b.categories.length)} with categories, ` +
      `${count((b) => b.subjects.length)} with subjects, ` +
      `${count((b) => b.averageRating !== null)} with an average rating.`
  );
}

run().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
