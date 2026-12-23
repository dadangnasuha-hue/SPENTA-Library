import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS } from './constants/library';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PublicHeader } from './components/layout/PublicHeader';
import { PublicFooter } from './components/layout/PublicFooter';
import { AdminLayout } from './components/layout/AdminLayout';
import { BookDetailModal } from './components/books/BookDetailModal';
import { EbookReaderModal } from './components/ebooks/EbookReaderModal';
import { HomePage } from './pages/public/HomePage';
import { CatalogPage } from './pages/public/CatalogPage';
import { EbooksPage } from './pages/public/EbooksPage';
import { CategoriesPage } from './pages/public/CategoriesPage';
import { LoginPage } from './pages/public/LoginPage';
import { MemberProfilePage } from './pages/member/MemberProfilePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { BooksManagePage } from './pages/admin/BooksManagePage';
import { MasterRefsPage } from './pages/admin/MasterRefsPage';
import { MembersManagePage } from './pages/admin/MembersManagePage';
import { TransactionsPage } from './pages/admin/TransactionsPage';
import { EbooksReviewsPage } from './pages/admin/EbooksReviewsPage';
import { ReportsUsersSettingsPage } from './pages/admin/ReportsUsersSettingsPage';
import {
  fetchBooks,
  fetchCategories,
  fetchEbooks,
  fetchMasterRefs,
  fetchReviews,
  fetchUserFavorites,
  incrementEbookReadCount,
  toggleFavorite,
} from './services/books/bookService';
import { fetchAllUsers, fetchMembers, fetchUserInvites } from './services/members/memberService';
import {
  fetchLibrarySettings,
  fetchLoans,
  fetchNotifications,
  fetchReservations,
  markNotificationRead,
  subscribeReservations,
} from './services/loans/loanService';
import { fetchActivityLogs } from './services/firebase/activityService';
import { getLocalReadNotificationIds, markLocalNotificationRead } from './utils/format';
import type {
  ActivityLogRecord,
  AdminRoute,
  BookRecord,
  CategoryRecord,
  EbookRecord,
  FavoriteRecord,
  LibrarySettings,
  LoanRecord,
  MasterRefRecord,
  MemberRecord,
  NotificationRecord,
  PublicRoute,
  ReservationRecord,
  ReviewRecord,
  UserInviteRecord,
  UserProfile,
} from './types/library';

function SpentaApp() {
  const { user, profile, authReady, isStaff } = useAuth();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('home');
  const [adminRoute, setAdminRoute] = useState<AdminRoute>('dashboard');

  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('');
  const [selectedBook, setSelectedBook] = useState<BookRecord | null>(null);
  const [readingEbook, setReadingEbook] = useState<EbookRecord | null>(null);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [settings, setSettings] = useState<LibrarySettings>(DEFAULT_SETTINGS);
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [authors, setAuthors] = useState<MasterRefRecord[]>([]);
  const [publishers, setPublishers] = useState<MasterRefRecord[]>([]);
  const [shelves, setShelves] = useState<MasterRefRecord[]>([]);
  const [ebooks, setEbooks] = useState<EbookRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);

  // Staff-only states
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [userInvites, setUserInvites] = useState<UserInviteRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const ebookMode = isStaff ? 'staff' : user?.emailVerified ? 'member' : 'public';
      const [s, b, c, e] = await Promise.all([
        fetchLibrarySettings(),
        fetchBooks(),
        fetchCategories(),
        fetchEbooks(ebookMode),
      ]);
      setSettings(s);
      setBooks(b);
      setCategories(c);
      setEbooks(e);
    } catch (err) {
      console.error('Gagal memuat katalog publik:', err);
    } finally {
      setLoadingPublic(false);
    }
  }, [user, isStaff]);

  const loadStaffData = useCallback(async () => {
    if (!user || !isStaff) return;
    const tasks = [
      { key: 'members', run: () => fetchMembers().then(setMembers) },
      { key: 'loans', run: () => fetchLoans('staff').then(setLoans) },
      { key: 'reservations', run: () => fetchReservations('staff').then(setReservations) },
      { key: 'reviews', run: () => fetchReviews().then(setReviews) },
      { key: 'notifications', run: () => fetchNotifications('staff').then(setNotifications) },
      { key: 'authors', run: () => fetchMasterRefs('authors').then(setAuthors) },
      { key: 'publishers', run: () => fetchMasterRefs('publishers').then(setPublishers) },
      { key: 'shelves', run: () => fetchMasterRefs('shelves').then(setShelves) },
      { key: 'activityLogs', run: () => fetchActivityLogs().then(setActivityLogs) },
    ];

    if (profile?.role === 'super_admin') {
      tasks.push(
        { key: 'users', run: () => fetchAllUsers().then(setAllUsers) },
        { key: 'userInvites', run: () => fetchUserInvites().then(setUserInvites) }
      );
    }

    const results = await Promise.allSettled(tasks.map((t) => t.run()));
    const failedKeys = results
      .map((res, idx) => (res.status === 'rejected' ? tasks[idx].key : null))
      .filter((k): k is string => Boolean(k));

    if (failedKeys.length > 0) {
      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          console.error(`Gagal memuat data admin (${tasks[idx].key}):`, res.reason);
        }
      });
      if (failedKeys.includes('reservations')) {
        showToast('Gagal memuat antrean reservasi. Periksa izin Firestore atau coba muat ulang.', 'error');
      }
    }
  }, [user, isStaff, profile?.role, showToast]);

  const refreshAll = useCallback(async () => {
    await loadPublicData();
    if (isStaff) {
      await loadStaffData();
    }
  }, [loadPublicData, loadStaffData, isStaff]);

  useEffect(() => {
    if (!authReady) return;
    void loadPublicData();
  }, [authReady, loadPublicData]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setFavorites([]);
      return;
    }
    fetchUserFavorites(user.uid).then(setFavorites).catch(() => {});
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user || !isStaff) {
      setMembers([]);
      setLoans([]);
      setReservations([]);
      setReviews([]);
      setNotifications([]);
      setAllUsers([]);
      setUserInvites([]);
      setActivityLogs([]);
      setAuthors([]);
      setPublishers([]);
      setShelves([]);
      return;
    }
    void loadStaffData();
  }, [authReady, user, isStaff, loadStaffData]);

  // Real-time sync for incoming student reservations in admin workspace
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !isStaff) return;
    const unsubscribe = subscribeReservations(
      'staff',
      user.uid,
      (list) => setReservations(list),
      (err) => {
        console.error('Gagal sinkronisasi real-time reservasi:', err);
      }
    );
    return () => unsubscribe();
  }, [authReady, user, isStaff]);

  const handleSearchFromHome = (q: string) => {
    setCatalogQuery(q);
    setCatalogCategory('');
    setPublicRoute('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (catName: string) => {
    setCatalogCategory(catName);
    setCatalogQuery('');
    setPublicRoute('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEbook = (eb: EbookRecord) => {
    setReadingEbook(eb);
    if (user) {
      void incrementEbookReadCount(eb.id);
    }
  };

  const handleToggleFavorite = async (book: BookRecord) => {
    if (!user) return;
    const existingFav = favorites.find((f) => f.bookId === book.id);
    try {
      const nextId = await toggleFavorite(user.uid, book, existingFav?.id);
      if (nextId) {
        setFavorites((prev) => [
          ...prev,
          { id: nextId, userId: user.uid, bookId: book.id, bookTitle: book.title, author: book.author, coverUrl: book.coverUrl },
        ]);
        showToast('Ditambahkan ke daftar favorit.', 'success');
      } else {
        setFavorites((prev) => prev.filter((f) => f.bookId !== book.id));
        showToast('Dihapus dari daftar favorit.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui favorit.', 'error');
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    if (!target || target.isRead) return;
    const isAdmin = profile?.role === 'super_admin' || profile?.role === 'admin_perpus';
    if (target.recipientUid === 'all' && !isAdmin) {
      markLocalNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      return;
    }
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menandai notifikasi.', 'error');
    }
  };

  const localReadIds = getLocalReadNotificationIds();
  const displayNotifications = notifications.map((n) =>
    n.recipientUid === 'all' && localReadIds.has(n.id) ? { ...n, isRead: true } : n
  );

  if (viewMode === 'admin' && isStaff) {
    return (
      <AdminLayout
        route={adminRoute}
        onNavigate={setAdminRoute}
        onBackToPortal={() => {
          setViewMode('public');
          setPublicRoute('home');
        }}
        notifications={displayNotifications}
        onMarkRead={handleMarkNotifRead}
      >
        {adminRoute === 'dashboard' && (
          <AdminDashboardPage
            books={books}
            members={members}
            loans={loans}
            ebooks={ebooks}
            activityLogs={activityLogs}
            onRefreshAll={refreshAll}
            onNavigate={setAdminRoute}
          />
        )}
        {adminRoute === 'books' && (
          <BooksManagePage books={books} categories={categories} shelves={shelves} onRefresh={refreshAll} />
        )}
        {(adminRoute === 'categories' || adminRoute === 'authors' || adminRoute === 'publishers' || adminRoute === 'shelves') && (
          <MasterRefsPage
            mode={adminRoute}
            categories={categories}
            authors={authors}
            publishers={publishers}
            shelves={shelves}
            onRefresh={refreshAll}
          />
        )}
        {adminRoute === 'members' && <MembersManagePage members={members} onRefresh={refreshAll} />}
        {(adminRoute === 'loans' || adminRoute === 'returns' || adminRoute === 'reservations') && (
          <TransactionsPage
            mode={adminRoute}
            books={books}
            members={members}
            loans={loans}
            reservations={reservations}
            settings={settings}
            onRefresh={refreshAll}
          />
        )}
        {(adminRoute === 'ebooks' || adminRoute === 'reviews' || adminRoute === 'notifications') && (
          <EbooksReviewsPage
            mode={adminRoute}
            ebooks={ebooks}
            reviews={reviews}
            notifications={notifications}
            onRefresh={refreshAll}
          />
        )}
        {(adminRoute === 'reports' || adminRoute === 'users' || adminRoute === 'settings') && (
          <ReportsUsersSettingsPage
            mode={adminRoute}
            books={books}
            members={members}
            loans={loans}
            users={allUsers}
            invites={userInvites}
            settings={settings}
            onRefresh={refreshAll}
          />
        )}
      </AdminLayout>
    );
  }

  const relatedBooks = selectedBook
    ? books.filter((b) => b.id !== selectedBook.id && b.categoryName === selectedBook.categoryName)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC] dark:bg-[#060E1C] text-[#142338] dark:text-[#E8EEF7]">
      <PublicHeader
        route={publicRoute}
        onNavigate={(r) => {
          setPublicRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdmin={() => {
          setViewMode('admin');
          setAdminRoute('dashboard');
        }}
      />

      <main className="flex-1">
        {publicRoute === 'home' && (
          <HomePage
            settings={settings}
            books={books}
            categories={categories}
            ebooks={ebooks}
            loading={loadingPublic}
            onSearch={handleSearchFromHome}
            onSelectCategory={handleSelectCategory}
            onSelectBook={setSelectedBook}
            onOpenEbook={handleOpenEbook}
            onNavigate={setPublicRoute}
          />
        )}
        {publicRoute === 'catalog' && (
          <CatalogPage
            books={books}
            categories={categories}
            initialQuery={catalogQuery}
            initialCategory={catalogCategory}
            onSelectBook={setSelectedBook}
          />
        )}
        {publicRoute === 'ebooks' && (
          <EbooksPage
            ebooks={ebooks}
            onOpenEbook={handleOpenEbook}
            onRequireLogin={() => setPublicRoute('login')}
          />
        )}
        {publicRoute === 'categories' && (
          <CategoriesPage categories={categories} books={books} onSelectCategory={handleSelectCategory} />
        )}
        {publicRoute === 'login' && (
          <LoginPage
            onSuccess={(staff) => {
              if (staff) {
                setViewMode('admin');
                setAdminRoute('dashboard');
              } else {
                setPublicRoute('profile');
              }
            }}
          />
        )}
        {publicRoute === 'profile' && (
          <MemberProfilePage
            onLogout={() => setPublicRoute('home')}
            onRemoveFavorite={async (favId) => {
              const found = favorites.find((f) => f.id === favId);
              const targetBook = found ? books.find((b) => b.id === found.bookId) : undefined;
              if (user && targetBook) {
                await toggleFavorite(user.uid, targetBook, favId);
                setFavorites((prev) => prev.filter((f) => f.id !== favId));
              }
            }}
          />
        )}
      </main>

      <PublicFooter
        settings={settings}
        onNavigate={(r) => {
          setPublicRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <BookDetailModal
        book={selectedBook}
        relatedBooks={relatedBooks}
        isFavorite={Boolean(selectedBook && favorites.some((f) => f.bookId === selectedBook.id))}
        onToggleFavorite={handleToggleFavorite}
        onSelectBook={setSelectedBook}
        onClose={() => setSelectedBook(null)}
        onRequireLogin={() => setPublicRoute('login')}
      />

      <EbookReaderModal ebook={readingEbook} onClose={() => setReadingEbook(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <SpentaApp />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
