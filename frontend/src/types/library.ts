export type UserRole = 'MEMBER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  memberCode: string;
  createdAt?: string;
  isActive?: boolean;
}

export type ActivityCategory = 'AUTH' | 'LOAN' | 'BOOK' | 'SYSTEM';

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorEmail: string;
  actorRole: UserRole | 'SYSTEM';
  category: ActivityCategory;
  action: string;
  target: string;
  details: string;
}

export interface SyncSettings {
  lastSyncedAt: string | null;
  lastAddedCount: number;
  lastSource: string;
}

export type BookCategory = string;

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  stockCode: string;
  publisher: string;
  publishedYear: number;
  category: BookCategory;
  synopsis: string;
  coverUrl?: string;
  subtitle?: string;
  catalogIsbn?: string | null;
  isbn10?: string;
  openLibraryEdition?: string;
  pages?: number;
  language?: string;
  categories?: string[];
  coverAccent: string;
  coverPattern: 'lines' | 'blocks' | 'arch' | 'grid';
  totalStock: number;
  availableStock: number;
  createdAt: string;
  updatedAt: string;
}

export type LoanStatus =
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'EXTENSION_REQUESTED'
  | 'RETURNED'
  | 'REJECTED';

export interface Loan {
  id: string;
  bookId: string;
  userId: string;
  userName: string;
  memberCode: string;
  status: LoanStatus;
  requestedAt: string;
  approvedAt?: string;
  borrowedAt?: string;
  dueDate?: string;
  returnedAt?: string;
  extensionCount: number;
  rejectionReason?: string;
}

export interface BookFormInput {
  title: string;
  author: string;
  isbn: string;
  stockCode: string;
  publisher: string;
  publishedYear: number;
  category: BookCategory;
  synopsis: string;
  totalStock: number;
  coverUrl?: string;
  coverAccent?: string;
  coverPattern?: Book['coverPattern'];
}

export type AvailabilityFilter = 'ALL' | 'AVAILABLE' | 'OUT_OF_STOCK';

export interface CatalogFilter {
  query: string;
  category: BookCategory | 'ALL';
  availability: AvailabilityFilter;
}
