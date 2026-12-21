export type UserRole =
  | 'super_admin'
  | 'admin_perpus'
  | 'petugas'
  | 'kepala_perpus'
  | 'siswa'
  | 'guru_pegawai';

export type AccountStatus = 'active' | 'inactive';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  memberId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserInviteRecord {
  id: string;
  email: string;
  displayName?: string;
  role: UserRole;
  status: AccountStatus;
  invitedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberRecord {
  id: string;
  memberCode: string;
  userId?: string;
  fullName: string;
  identityNumber?: string;
  memberType: 'siswa' | 'guru' | 'pegawai';
  className?: string;
  gender: 'L' | 'P';
  email?: string;
  phone?: string;
  address?: string;
  photoURL?: string;
  status: 'active' | 'inactive' | 'suspended';
  maxLoanLimit?: number;
  isDemo?: boolean;
  registeredAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryRecord {
  id: string;
  code: string;
  name: string;
  description?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MasterRefRecord {
  id: string;
  name: string;
  code?: string;
  city?: string;
  zone?: string;
  bio?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookRecord {
  id: string;
  bookCode: string;
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  publishYear: number;
  categoryId?: string;
  categoryName: string;
  language?: string;
  pages?: number;
  synopsis?: string;
  coverUrl?: string;
  shelfLocation?: string;
  totalCopies: number;
  availableCopies: number;
  status: 'available' | 'borrowed' | 'maintenance' | 'archived';
  borrowCount?: number;
  isFeatured?: boolean;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EbookRecord {
  id: string;
  title: string;
  author: string;
  categoryName: string;
  publishYear?: number;
  pages?: number;
  description?: string;
  coverUrl?: string;
  fileUrl?: string;
  accessLevel: 'public' | 'member' | 'restricted';
  isPublished: boolean;
  readCount?: number;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoanRecord {
  id: string;
  loanCode: string;
  memberId: string;
  memberUserId?: string;
  memberName: string;
  bookId: string;
  bookTitle: string;
  copyCode?: string;
  officerUid?: string;
  loanDate?: unknown;
  dueDate?: unknown;
  returnDate?: unknown;
  status: 'borrowed' | 'returned' | 'overdue';
  fineAmount?: number;
  conditionOnReturn?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReservationRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  userId: string;
  memberName: string;
  status: 'pending' | 'approved' | 'cancelled' | 'fulfilled';
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FavoriteRecord {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  author?: string;
  coverUrl?: string;
  createdAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  bookId: string;
  bookTitle?: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'loan' | 'return' | 'due_reminder' | 'overdue' | 'reservation' | 'new_book' | 'announcement';
  isRead: boolean;
  createdAt?: unknown;
}

export interface LibrarySettings {
  schoolName: string;
  libraryName: string;
  tagline: string;
  loanDurationDays: number;
  maxBooksPerMember: number;
  finePerDay: number;
  openHours: string;
  address: string;
  updatedAt?: unknown;
}

export interface ActivityLogRecord {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  target: string;
  createdAt?: unknown;
}

export type PublicRoute = 'home' | 'catalog' | 'ebooks' | 'categories' | 'login' | 'profile';

export type AdminRoute =
  | 'dashboard'
  | 'books'
  | 'categories'
  | 'authors'
  | 'publishers'
  | 'shelves'
  | 'members'
  | 'loans'
  | 'returns'
  | 'reservations'
  | 'ebooks'
  | 'reviews'
  | 'notifications'
  | 'reports'
  | 'users'
  | 'settings';
