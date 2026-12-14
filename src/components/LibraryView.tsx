import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Library,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import centralLibraryImg from '../assets/images/bmsce_official_library.jpg';
import {
  isStaffRole,
  LIBRARY_DEPARTMENT_INFO,
  mergeAcademicDepartments,
} from '../data/bmsceCatalog';
import {
  isLibraryDepartmentUser,
  MAX_ACTIVE_LIBRARY_LOANS,
  MAX_RENEWALS,
  validateLibraryCartAdd,
} from '../lib/campusRules';
import type {
  CampusState,
  CampusUser,
  DepartmentCode,
  LibraryBook,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { SegmentedTabs } from './ui/Primitives';

interface LibraryViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onAddBook: (book: Omit<LibraryBook, 'id'>) => Promise<void>;
  onCheckoutCart: (bookIds: string[]) => Promise<void>;
  onRenewLoan: (loanId: string) => Promise<void>;
  onReturnLoan: (loanId: string) => Promise<void>;
  onOpenLibraryDesk?: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function LibraryView({
  currentUser,
  state,
  onAddBook,
  onCheckoutCart,
  onRenewLoan,
  onReturnLoan,
  onOpenLibraryDesk,
  onNotify,
}: LibraryViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const isLibraryStaff = isLibraryDepartmentUser(currentUser);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<DepartmentCode | 'ALL'>('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'Textbook' | 'Reference' | 'Journal'>('ALL');
  const [cartBookIds, setCartBookIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [busy, setBusy] = useState(false);

  // Add Book Form
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [department, setDepartment] = useState<DepartmentCode>(currentUser.department);
  const [subject, setSubject] = useState('');
  const [shelfLocation, setShelfLocation] = useState('Central Wing · Rack A-12');
  const [format, setFormat] = useState<'Textbook' | 'Reference' | 'Journal'>('Textbook');
  const [totalCopies, setTotalCopies] = useState(5);
  const [publicationYear, setPublicationYear] = useState(2024);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCartOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [cartOpen]);

  const visibleLoans = isStaff
    ? state.libraryLoans
    : state.libraryLoans.filter((l) => l.studentId === currentUser.id);

  const activeLoans = visibleLoans.filter((l) => l.status !== 'returned');

  const formatTabs = useMemo(
    () => [
      { id: 'ALL' as const, label: 'All Titles', count: state.libraryBooks.length },
      {
        id: 'Textbook' as const,
        label: 'Textbooks',
        count: state.libraryBooks.filter((b) => b.format === 'Textbook').length,
      },
      {
        id: 'Reference' as const,
        label: 'Reference',
        count: state.libraryBooks.filter((b) => b.format === 'Reference').length,
      },
      {
        id: 'Journal' as const,
        label: 'Journals',
        count: state.libraryBooks.filter((b) => b.format === 'Journal').length,
      },
    ],
    [state.libraryBooks]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.libraryBooks.filter((book) => {
      if (deptFilter !== 'ALL' && book.department !== deptFilter) return false;
      if (formatFilter !== 'ALL' && book.format !== formatFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.subject.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q)
      );
    });
  }, [state.libraryBooks, deptFilter, formatFilter, searchQuery]);

  const handleAddToCart = (book: LibraryBook) => {
    const check = validateLibraryCartAdd(cartBookIds, state.libraryLoans, book, currentUser.id);
    if (!check.ok) {
      onNotify('error', check.error || 'Unable to add book to cart.');
      return;
    }
    setCartBookIds((prev) => [...prev, book.id]);
    onNotify('info', `Added "${book.title}" to your BMSCE Library cart.`);
  };

  const handleCheckout = async () => {
    if (cartBookIds.length === 0) return;
    setBusy(true);
    try {
      await onCheckoutCart(cartBookIds);
      setCartBookIds([]);
      setCartOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || author.trim().length < 2) return;
    setBusy(true);
    try {
      await onAddBook({
        isbn: isbn.trim() || `978-93-${Math.floor(100000 + Math.random() * 899999)}`,
        title: title.trim(),
        author: author.trim(),
        department,
        subject: subject.trim() || 'Core Engineering',
        shelfLocation: shelfLocation.trim(),
        format,
        totalCopies,
        availableCopies: totalCopies,
        publicationYear,
      });
      setIsbn('');
      setTitle('');
      setAuthor('');
      setSubject('');
      setShowAddBookModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Grand Library Architectural Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0A1931] text-white shadow-md">
        <img
          src={centralLibraryImg}
          alt="BMSCE Central Library, Basavanagudi"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931]/95 via-[#0F274A]/85 to-[#0A1931]/45" />

        <div className="relative flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-8">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E4B64C]">
              BMSCE Central Library &amp; Information Centre
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-semibold text-white sm:text-3xl">
              Digital Catalog, Borrowing Cart &amp; Loan Tracker
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-200">
              Browse department textbooks, reference volumes, and journals. Borrow up to{' '}
              {MAX_ACTIVE_LIBRARY_LOANS} titles for 14 days with online renewal and due-date
              tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isLibraryStaff && onOpenLibraryDesk && (
              <button
                type="button"
                onClick={onOpenLibraryDesk}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4B64C]/60 bg-[#0A1931]/80 px-4 py-2.5 text-xs font-semibold text-[#E4B64C] backdrop-blur-xs transition hover:bg-[#173A6B]"
              >
                <Library className="h-4 w-4" />
                <span>Open Library Faculty Desk</span>
              </button>
            )}
            {isStaff && (
              <button
                type="button"
                onClick={() => setShowAddBookModal(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
              >
                <Plus className="h-4 w-4 text-[#E4B64C]" />
                <span>Add Book to Catalog</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="bms-btn-gold"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Borrowing Cart ({cartBookIds.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Format Tabs & Search Filter */}
      <div className="space-y-3">
        <SegmentedTabs
          items={formatTabs}
          value={formatFilter}
          onChange={setFormatFilter}
          ariaLabel="Filter library catalog by format"
        />

        <div className="bms-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="lib-search" className="sr-only">
              Search library catalog
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="lib-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, author, subject, or ISBN..."
              className="bms-input pl-10"
            />
          </div>
          <div className="sm:w-72">
            <label htmlFor="lib-dept" className="sr-only">
              Filter by department
            </label>
            <select
              id="lib-dept"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value as DepartmentCode | 'ALL')}
              className="bms-input text-xs font-semibold"
            >
              <option value="ALL">All BMSCE Departments</option>
              <option value="LIB">LIB — {LIBRARY_DEPARTMENT_INFO.shortName}</option>
              {mergeAcademicDepartments(state.customDepartments).map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={
            state.libraryBooks.length === 0
              ? 'Central Library catalog is ready for titles'
              : 'No matching books found'
          }
          description={
            isStaff
              ? 'Use "Add Book to Catalog" above to stock BMSCE department textbooks, VTU references, and IEEE journals.'
              : 'No books match your search right now. Authorized BMSCE librarians and faculty manage the catalog.'
          }
          action={
            isStaff ? (
              <button
                type="button"
                onClick={() => setShowAddBookModal(true)}
                className="bms-btn-primary"
              >
                <Plus className="h-4 w-4 text-[#E4B64C]" />
                <span>Add Book to Catalog</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredBooks.map((book) => {
            const inCart = cartBookIds.includes(book.id);
            return (
              <article
                key={book.id}
                className="bms-card-interactive flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#85580A]">
                      {book.department} · {book.format}
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        book.availableCopies > 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {book.availableCopies} / {book.totalCopies} avail
                    </span>
                  </div>
                  <h3 className="mt-2 font-editorial text-base font-semibold text-[#0A1931]">
                    {book.title}
                  </h3>
                  <div className="mt-0.5 text-xs font-medium text-slate-600">by {book.author}</div>
                  {book.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {book.description}
                    </p>
                  )}
                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <div>Subject: {book.subject}</div>
                    <div className="font-mono text-[11px]">
                      ISBN {book.isbn} · {book.publicationYear}
                      {book.callNumber ? ` · Call ${book.callNumber}` : ''}
                    </div>
                    <div>Shelf: {book.shelfLocation}</div>
                    {book.eResourceUrl && (
                      <a
                        href={book.eResourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-0.5 font-semibold text-[#0F274A] hover:text-[#85580A]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Open Digital Resource</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-[#EFECE3] pt-3.5">
                  <button
                    type="button"
                    disabled={book.availableCopies <= 0 || inCart}
                    onClick={() => handleAddToCart(book)}
                    className={`min-h-[40px] w-full rounded-xl py-2 text-xs font-semibold transition ${
                      inCart
                        ? 'bg-emerald-50 text-emerald-800'
                        : book.availableCopies <= 0
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-[#0F274A] text-white hover:bg-[#173A6B]'
                    }`}
                  >
                    {inCart
                      ? 'In Borrowing Cart'
                      : book.availableCopies <= 0
                        ? 'Currently Checked Out'
                        : 'Add to Borrowing Cart'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Active & Historical Loans */}
      <section className="bms-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              {isStaff ? 'Campus Book Circulation & Active Loans' : 'My Borrowed Books & Due Dates'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Active loans: {activeLoans.length} · Up to {MAX_RENEWALS} online renewals per loan
            </p>
          </div>
        </div>

        {visibleLoans.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<ShoppingBag className="h-5 w-5" />}
              title="No library book loans recorded yet"
              description="Add available titles to your borrowing cart and check out to track due dates here."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
            {visibleLoans.map((loan) => (
              <div
                key={loan.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-sm font-bold text-[#0A1931]">{loan.bookTitle}</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-600">
                    ISBN {loan.isbn} {isStaff ? `· Borrower: ${loan.studentName}` : ''}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Borrowed <span className="font-mono">{loan.borrowedAt}</span> · Due{' '}
                    <span className="font-mono font-semibold text-[#0F274A]">{loan.dueDate}</span> ·
                    Renewals {loan.renewalCount}/{MAX_RENEWALS}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {loan.status === 'returned' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Returned {loan.returnedAt}</span>
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={loan.renewalCount >= MAX_RENEWALS}
                        onClick={() => onRenewLoan(loan.id)}
                        className="bms-btn-secondary"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Renew +7d</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReturnLoan(loan.id)}
                        className="bms-btn-primary"
                      >
                        <Undo2 className="h-3.5 w-3.5 text-[#E4B64C]" />
                        <span>Return</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Borrowing Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0A1931]/70 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lib-cart-title"
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="bms-navy-panel flex items-center justify-between px-6 py-5 text-white">
              <div>
                <h3 id="lib-cart-title" className="font-editorial text-lg font-semibold">
                  Library Borrowing Cart
                </h3>
                <p className="text-xs text-slate-300">
                  14-day standard loan term · Max {MAX_ACTIVE_LIBRARY_LOANS} active books
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close borrowing cart"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {cartBookIds.length === 0 ? (
                <EmptyState
                  icon={<ShoppingBag className="h-5 w-5" />}
                  title="Your borrowing cart is empty"
                  description="Browse the BMSCE catalog to add available textbooks or reference books."
                />
              ) : (
                <div className="divide-y divide-[#EFECE3] border-y border-[#EFECE3]">
                  {cartBookIds.map((id) => {
                    const book = state.libraryBooks.find((b) => b.id === id);
                    if (!book) return null;
                    return (
                      <div
                        key={id}
                        className="flex items-start justify-between gap-3 py-3.5"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#0A1931]">{book.title}</div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {book.author} · {book.shelfLocation}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCartBookIds((prev) => prev.filter((x) => x !== id))}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-700"
                          aria-label={`Remove ${book.title} from cart`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-[#EFECE3] p-5">
              <button
                type="button"
                disabled={cartBookIds.length === 0 || busy}
                onClick={handleCheckout}
                className="bms-btn-primary w-full"
              >
                {busy
                  ? 'Confirming Checkout...'
                  : `Confirm Borrow (${cartBookIds.length} Book${cartBookIds.length === 1 ? '' : 's'})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Book to Catalog */}
      <Modal
        open={showAddBookModal}
        onClose={() => setShowAddBookModal(false)}
        eyebrow="Central Library Catalog"
        title="Add Book to Central Library"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAddBookSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="book-title" className="bms-label">
              Book Title
            </label>
            <input
              id="book-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Design and Analysis of Algorithms"
              className="bms-input mt-1"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="book-author" className="bms-label">
                Author(s)
              </label>
              <input
                id="book-author"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Anany Levitin"
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="book-isbn" className="bms-label">
                ISBN
              </label>
              <input
                id="book-isbn"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-0132316811"
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="book-dept" className="bms-label">
                Department
              </label>
              <select
                id="book-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentCode)}
                className="bms-input mt-1"
              >
                {mergeAcademicDepartments(state.customDepartments).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="book-subject" className="bms-label">
                Subject
              </label>
              <input
                id="book-subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Algorithms & Complexity"
                className="bms-input mt-1"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="book-format" className="bms-label">
                Format
              </label>
              <select
                id="book-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'Textbook' | 'Reference' | 'Journal')}
                className="bms-input mt-1"
              >
                <option value="Textbook">Textbook</option>
                <option value="Reference">Reference</option>
                <option value="Journal">Journal</option>
              </select>
            </div>
            <div>
              <label htmlFor="book-copies" className="bms-label">
                Copies
              </label>
              <input
                id="book-copies"
                type="number"
                min={1}
                max={100}
                value={totalCopies}
                onChange={(e) => setTotalCopies(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="book-year" className="bms-label">
                Year
              </label>
              <input
                id="book-year"
                type="number"
                min={1950}
                max={2030}
                value={publicationYear}
                onChange={(e) => setPublicationYear(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="book-shelf" className="bms-label">
              Shelf Location
            </label>
            <input
              id="book-shelf"
              required
              value={shelfLocation}
              onChange={(e) => setShelfLocation(e.target.value)}
              className="bms-input mt-1"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowAddBookModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy ? 'Adding...' : 'Add to Catalog'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
