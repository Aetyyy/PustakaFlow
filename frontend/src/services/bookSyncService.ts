import type { Book, BookCategory, SyncSettings } from '@/types/library';
import { supabase } from '@/lib/supabase';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

const ACCENTS = ['#1D4ED8', '#0F766E', '#B45309', '#9F1239', '#0369A1', '#15803D'];
const PATTERNS: Book['coverPattern'][] = ['grid', 'lines', 'arch', 'blocks'];

const SUBJECT_TO_CATEGORY: Array<{ query: string; category: BookCategory }> = [
  { query: 'teknologi informasi', category: 'Teknologi' },
  { query: 'sejarah indonesia', category: 'Sejarah' },
  { query: 'sastra indonesia', category: 'Sastra' },
  { query: 'sains biologi', category: 'Sains' },
  { query: 'ekonomi bisnis', category: 'Ekonomi' },
];

export async function getSyncSettings(): Promise<SyncSettings> {
  return { lastSyncedAt: null, lastAddedCount: 0, lastSource: 'Rust API' };
}

export async function saveSyncSettings(_settings: SyncSettings): Promise<void> {
  // Managed via Rust API; no direct Supabase REST call from browser.
}

export async function shouldAutoSync(): Promise<boolean> {
  return false;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

async function fetchFromGoogleBooks(): Promise<Book[]> {
  const pick = SUBJECT_TO_CATEGORY[Math.floor(Math.random() * SUBJECT_TO_CATEGORY.length)];
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    pick.query
  )}&langRestrict=id&maxResults=5`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Google Books API tidak merespons');
  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      volumeInfo?: {
        title?: string;
        authors?: string[];
        publisher?: string;
        publishedDate?: string;
        description?: string;
        industryIdentifiers?: Array<{ type: string; identifier: string }>;
      };
    }>;
  };

  const items = data.items ?? [];
  const now = new Date().toISOString();

  return items
    .filter((item) => item.volumeInfo?.title)
    .map((item, idx) => {
      const info = item.volumeInfo!;
      const isbn13 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier;
      const isbn10 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_10')?.identifier;
      const yearMatch = info.publishedDate?.match(/\d{4}/);
      const year = yearMatch ? Number(yearMatch[0]) : 2023;

      return {
        id: `bk-api-${Date.now()}-${idx}`,
        title: info.title!.trim(),
        author: info.authors?.join(', ') || 'Penulis Tidak Tercatat',
        isbn: isbn13 || isbn10 || `978-602-${String(100000 + idx).slice(0, 6)}-0`,
        stockCode: `API-${String(Math.floor(1000 + Math.random() * 9000))}`,
        publisher: info.publisher || 'Penerbit Nasional',
        publishedYear: year,
        category: pick.category,
        synopsis:
          info.description?.slice(0, 260).trim() ||
          'Koleksi buku berbahasa Indonesia yang disinkronkan dari katalog publik.',
        coverAccent: ACCENTS[idx % ACCENTS.length],
        coverPattern: PATTERNS[idx % PATTERNS.length],
        totalStock: 3,
        availableStock: 3,
        createdAt: now,
        updatedAt: now,
      };
    });
}

async function fetchFromOpenLibrary(): Promise<Book[]> {
  const url = 'https://openlibrary.org/search.json?q=indonesia&limit=5';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Open Library API tidak merespons');
  const data = (await res.json()) as {
    docs?: Array<{
      key: string;
      title?: string;
      author_name?: string[];
      publisher?: string[];
      first_publish_year?: number;
      isbn?: string[];
    }>;
  };

  const docs = data.docs ?? [];
  const now = new Date().toISOString();

  return docs
    .filter((doc) => doc.title)
    .map((doc, idx) => ({
      id: `bk-ol-${Date.now()}-${idx}`,
      title: doc.title!.trim(),
      author: doc.author_name?.[0] || 'Penulis Tidak Tercatat',
      isbn: doc.isbn?.[0] || `978-623-${String(200000 + idx).slice(0, 6)}-1`,
      stockCode: `OLB-${String(Math.floor(1000 + Math.random() * 9000))}`,
      publisher: doc.publisher?.[0] || 'Pustaka Terbuka',
      publishedYear: doc.first_publish_year || 2022,
      category: 'Sejarah',
      synopsis: 'Koleksi buku referensi yang disinkronkan melalui Open Library API.',
      coverAccent: ACCENTS[(idx + 2) % ACCENTS.length],
      coverPattern: PATTERNS[(idx + 1) % PATTERNS.length],
      totalStock: 2,
      availableStock: 2,
      createdAt: now,
      updatedAt: now,
    }));
}

async function fetchFromBukuIndonesia(): Promise<Book[]> {
  const candidates = [
    'https://khrlanamm.github.io/buku-indonesia/books.json',
    'https://khrlanamm.github.io/buku-indonesia/data/books.json',
    'https://khrlanamm.github.io/buku-indonesia/api/books.json',
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const raw = (await res.json()) as unknown;
      const list = Array.isArray(raw)
        ? raw
        : (raw as { data?: unknown[]; books?: unknown[] })?.data ??
          (raw as { books?: unknown[] })?.books ??
          [];
      if (!Array.isArray(list) || list.length === 0) continue;

      const now = new Date().toISOString();
      return list
        .slice(0, 8)
        .map((item, idx) => {
          const row = item as Record<string, unknown>;
          const title = String(row.title ?? row.judul ?? '').trim();
          if (!title) return null;
          const author = String(row.author ?? row.penulis ?? 'Penulis Indonesia').trim();
          const isbn = String(
            row.isbn ?? `978-602-${String(300000 + idx).slice(0, 6)}-2`
          ).trim();
          const publisher = String(row.publisher ?? row.penerbit ?? 'Penerbit Nasional').trim();
          const year = Number(row.publishedYear ?? row.tahun ?? 2023) || 2023;
          const rawCat = String(row.category ?? row.kategori ?? 'Sastra').trim();
          const validCats: BookCategory[] = [
            'Teknologi',
            'Sastra',
            'Sains',
            'Sejarah',
            'Desain',
            'Ekonomi',
          ];
          const category = validCats.includes(rawCat as BookCategory)
            ? (rawCat as BookCategory)
            : 'Sastra';
          const synopsis = String(
            row.synopsis ??
              row.sinopsis ??
              row.description ??
              'Koleksi buku Indonesia dari katalog publik khrlanamm/buku-indonesia.'
          ).trim();

          return {
            id: `bk-id-${Date.now()}-${idx}`,
            title,
            author,
            isbn,
            stockCode: `IND-${String(1000 + idx)}`,
            publisher,
            publishedYear: year,
            category,
            synopsis,
            coverAccent: ACCENTS[idx % ACCENTS.length],
            coverPattern: PATTERNS[idx % PATTERNS.length],
            totalStock: 3,
            availableStock: 3,
            createdAt: now,
            updatedAt: now,
          } satisfies Book;
        })
        .filter((b): b is Book => b !== null);
    } catch {
      // Try next candidate URL
    }
  }
  throw new Error('Endpoint buku-indonesia tidak tersedia');
}

export async function syncPublicBooks(existingBooks: Book[]): Promise<{
  addedBooks: Book[];
  source: string;
  settings: SyncSettings;
}> {
  let fetched: Book[] = [];
  let source = 'Buku Indonesia API (khrlanamm)';

  try {
    fetched = await fetchFromBukuIndonesia();
    if (fetched.length === 0) {
      fetched = await fetchFromGoogleBooks();
      source = 'Google Books API (id)';
    }
  } catch {
    try {
      fetched = await fetchFromGoogleBooks();
      source = 'Google Books API (id)';
    } catch {
      try {
        fetched = await fetchFromOpenLibrary();
        source = 'Open Library API (Fallback)';
      } catch {
        throw new Error('Gagal terhubung ke API Buku Indonesia maupun API cadangan.');
      }
    }
  }

  const existingIsbns = new Set(existingBooks.map((b) => normalizeText(b.isbn)));
  const existingTitles = new Set(existingBooks.map((b) => normalizeText(b.title)));

  const addedBooks: Book[] = [];
  for (const book of fetched) {
    const normIsbn = normalizeText(book.isbn);
    const normTitle = normalizeText(book.title);
    if (!existingIsbns.has(normIsbn) && !existingTitles.has(normTitle)) {
      existingIsbns.add(normIsbn);
      existingTitles.add(normTitle);
      addedBooks.push(book);
    }
  }

  const settings: SyncSettings = {
    lastSyncedAt: new Date().toISOString(),
    lastAddedCount: addedBooks.length,
    lastSource: source,
  };
  await saveSyncSettings(settings);

  return { addedBooks, source, settings };
}
