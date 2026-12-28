import type { Book, BookFormInput, Loan, User } from '@/types/library';
import { apiFetch } from '@/lib/apiClient';

function mapBook(row: Record<string, unknown>): Book {
  const metadata = row.catalog_metadata as Record<string, string> | undefined;
  const pages = Number(metadata?.pages);
  return {
    id: String(row.id),
    title: String(row.title),
    author: String(row.author),
    isbn: String(row.isbn),
    stockCode: String(row.stock_code ?? 'IDN-0000'),
    publisher: String(row.publisher ?? ''),
    publishedYear: Number(row.published_year ?? 2024),
    category: String(row.category ?? 'Teknologi') as Book['category'],
    synopsis: String(row.synopsis ?? ''),
    coverUrl: typeof row.cover_url === 'string' ? row.cover_url.trim() || undefined : undefined,
    subtitle: metadata?.subtitle?.trim() || undefined,
    catalogIsbn: metadata ? metadata.isbn13?.trim() || metadata.isbn10?.trim() || null : undefined,
    isbn10: metadata?.isbn10?.trim() || undefined,
    openLibraryEdition: metadata?.open_library_edition?.trim() || undefined,
    pages: Number.isInteger(pages) && pages > 0 ? pages : undefined,
    language: metadata?.language?.trim() || undefined,
    categories: metadata?.categories?.split(';').map((name) => name.trim()).filter(Boolean),
    coverAccent: String(row.cover_accent ?? '#1D4ED8'),
    coverPattern: (row.cover_pattern as Book['coverPattern']) ?? 'grid',
    totalStock: Number(row.total_stock ?? 3),
    availableStock: Number(row.available_stock ?? 3),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapLoan(row: Record<string, unknown>): Loan {
  return {
    id: String(row.id),
    bookId: String(row.book_id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    memberCode: String(row.member_code),
    status: row.status as Loan['status'],
    requestedAt: String(row.requested_at),
    approvedAt: row.approved_at ? String(row.approved_at) : undefined,
    borrowedAt: row.borrowed_at ? String(row.borrowed_at) : undefined,
    dueDate: row.due_date ? String(row.due_date) : undefined,
    returnedAt: row.returned_at ? String(row.returned_at) : undefined,
    extensionCount: Number(row.extension_count ?? 0),
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
  };
}

export const libraryService = {
  async fetchAll(): Promise<{ books: Book[]; loans: Loan[] }> {
    const hasToken =
      typeof window !== 'undefined' && Boolean(window.sessionStorage.getItem('pustakaflow_auth_token'));
    const [booksData, loansData] = await Promise.all([
      apiFetch<Record<string, unknown>[]>('/api/books?limit=5000'),
      hasToken
        ? apiFetch<Record<string, unknown>[]>('/api/loans').catch(() => [])
        : Promise.resolve([]),
    ]);
    return {
      books: Array.isArray(booksData) ? booksData.map(mapBook) : [],
      loans: Array.isArray(loansData) ? loansData.map(mapLoan) : [],
    };
  },

  async requestBorrow(bookId: string, user: User): Promise<Loan> {
    const data = await apiFetch<Record<string, unknown>>('/api/loans', {
      method: 'POST',
      body: JSON.stringify({
        book_id: bookId,
        user_id: user.id,
        user_name: user.name,
        member_code: user.memberCode,
      }),
    });
    return mapLoan(data);
  },

  async requestRenewal(loanId: string, _userId: string): Promise<Loan> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/extend`, {
      method: 'PATCH',
    });
    const loans = (await this.fetchAll()).loans;
    const updated = loans.find((l) => l.id === loanId);
    if (!updated) throw new Error('Loan not found after extension');
    return updated;
  },

  async cancelLoan(loanId: string): Promise<void> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}`, {
      method: 'DELETE',
    });
  },

  async approveLoan(loanId: string): Promise<{ books: Book[]; loans: Loan[] }> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/approve`, {
      method: 'PATCH',
    });
    return this.fetchAll();
  },

  async approveBorrow(loanId: string): Promise<{ books: Book[]; loans: Loan[] }> {
    return this.approveLoan(loanId);
  },

  async rejectLoan(loanId: string, reason?: string): Promise<Loan[]> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason: reason ?? null }),
    });
    return (await this.fetchAll()).loans;
  },

  async rejectBorrow(loanId: string, reason?: string): Promise<Loan[]> {
    return this.rejectLoan(loanId, reason);
  },

  async approveRenewal(loanId: string): Promise<Loan[]> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/approve-renewal`, {
      method: 'PATCH',
    });
    return (await this.fetchAll()).loans;
  },

  async rejectRenewal(loanId: string, reason?: string): Promise<Loan[]> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/reject-renewal`, {
      method: 'PATCH',
      body: JSON.stringify({ reason: reason ?? null }),
    });
    return (await this.fetchAll()).loans;
  },

  async markReturned(loanId: string): Promise<{ books: Book[]; loans: Loan[] }> {
    await apiFetch(`/api/loans/${encodeURIComponent(loanId)}/return`, {
      method: 'PATCH',
    });
    return this.fetchAll();
  },

  async createBook(input: BookFormInput): Promise<Book[]> {
    await apiFetch<Record<string, unknown>>('/api/books', {
      method: 'POST',
      body: JSON.stringify({
        title: input.title,
        author: input.author,
        isbn: input.isbn,
        stock_code: input.stockCode,
        publisher: input.publisher,
        published_year: input.publishedYear,
        category: input.category,
        synopsis: input.synopsis,
        cover_url: input.coverUrl ?? null,
        total_stock: input.totalStock,
      }),
    });
    return (await this.fetchAll()).books;
  },

  async updateBook(bookId: string, input: BookFormInput): Promise<Book[]> {
    await apiFetch(`/api/books/${encodeURIComponent(bookId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: input.title,
        author: input.author,
        isbn: input.isbn,
        stock_code: input.stockCode,
        publisher: input.publisher,
        published_year: input.publishedYear,
        category: input.category,
        synopsis: input.synopsis,
        cover_url: input.coverUrl ?? null,
        total_stock: input.totalStock,
      }),
    });
    return (await this.fetchAll()).books;
  },

  async deleteBook(bookId: string): Promise<Book[]> {
    await apiFetch(`/api/books/${encodeURIComponent(bookId)}`, {
      method: 'DELETE',
    });
    return (await this.fetchAll()).books;
  },
};
