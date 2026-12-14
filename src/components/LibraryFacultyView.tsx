import React, { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Library,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import centralLibraryImg from '../assets/images/bmsce_official_library.jpg';
import {
  getDepartmentInfo,
  LIBRARY_DEPARTMENT_INFO,
  mergeAcademicDepartments,
} from '../data/bmsceCatalog';
import {
  SAMPLE_LIBRARY_BOOKS,
  SAMPLE_LIBRARY_GUIDES,
} from '../data/bmsceLibrarySampleData';
import {
  addDaysIso,
  computeLibraryClearanceSummary,
  isLoanOverdue,
  validateLibraryCartAdd,
} from '../lib/campusRules';
import type {
  AdminOfficeRecord,
  Announcement,
  CampusIssue,
  CampusUser,
  CustomCampusDepartment,
  LibraryBook,
  LibraryLoan,
  ReferenceNote,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { FeedbackBanner, SegmentedTabs } from './ui/Primitives';

interface LibraryFacultyViewProps {
  currentUser: CampusUser;
  books: LibraryBook[];
  loans: LibraryLoan[];
  users: CampusUser[];
  referenceNotes: ReferenceNote[];
  announcements: Announcement[];
  adminRecords: AdminOfficeRecord[];
  issues: CampusIssue[];
  customDepartments: CustomCampusDepartment[];
  onSeedSampleLibrary: () => Promise<{ booksAdded: number; guidesAdded: number }>;
  onAddBook: (book: Omit<LibraryBook, 'id'>) => Promise<void>;
  onUpdateBook: (book: LibraryBook) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onIssueLoanToMember: (book: LibraryBook, member: CampusUser) => Promise<void>;
  onRenewLoan: (loanId: string) => Promise<void>;
  onReturnLoan: (loanId: string) => Promise<void>;
  onCreateAnnouncement: (notice: {
    title: string;
    body: string;
    category: Announcement['category'];
    scopeDepartment: Announcement['scopeDepartment'];
    priority: Announcement['priority'];
    pinned: boolean;
  }) => Promise<void>;
  onVerifyNote: (noteId: string, verified: boolean) => Promise<void>;
  onCreateNoDuesRecord: (input: {
    adminUnit: string;
    recordType: string;
    title: string;
    studentId?: string;
    studentName?: string;
    studentRollId?: string;
    department?: string;
    status: AdminOfficeRecord['status'];
    details: string;
    officeNotes?: string;
  }) => Promise<void>;
  onOpenStudentLibraryView: () => void;
}

type LibraryDeskTab = 'catalog' | 'circulation' | 'nodues' | 'notices';

export function LibraryFacultyView({
  currentUser,
  books,
  loans,
  users,
  referenceNotes,
  announcements,
  adminRecords,
  issues,
  customDepartments,
  onSeedSampleLibrary,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onIssueLoanToMember,
  onRenewLoan,
  onReturnLoan,
  onCreateAnnouncement,
  onVerifyNote,
  onCreateNoDuesRecord,
  onOpenStudentLibraryView,
}: LibraryFacultyViewProps) {
  const uid = useId();
  const [activeTab, setActiveTab] = useState<LibraryDeskTab>('catalog');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | LibraryBook['format']>('ALL');

  const [seedingBusy, setSeedingBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add / Edit book modal
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [department, setDepartment] = useState<string>('CSE');
  const [subject, setSubject] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');
  const [callNumber, setCallNumber] = useState('');
  const [format, setFormat] = useState<LibraryBook['format']>('Textbook');
  const [totalCopies, setTotalCopies] = useState(10);
  const [availableCopies, setAvailableCopies] = useState(10);
  const [publicationYear, setPublicationYear] = useState(new Date().getFullYear());
  const [eResourceUrl, setEResourceUrl] = useState('');
  const [description, setDescription] = useState('');
  const [bookBusy, setBookBusy] = useState(false);

  // Circulation issue state
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [loanFilter, setLoanFilter] = useState<'active' | 'overdue' | 'returned' | 'all'>('active');
  const [issueBusy, setIssueBusy] = useState(false);

  // Notice composer state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePriority, setNoticePriority] = useState<Announcement['priority']>('Important');
  const [noticeBusy, setNoticeBusy] = useState(false);

  const [noduesSearch, setNoduesSearch] = useState('');
  const [clearanceBusyId, setClearanceBusyId] = useState<string | null>(null);

  const academicDepartments = useMemo(
    () => mergeAcademicDepartments(customDepartments),
    [customDepartments]
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const totalVolumes = useMemo(
    () => books.reduce((sum, b) => sum + b.totalCopies, 0),
    [books]
  );
  const availableVolumes = useMemo(
    () => books.reduce((sum, b) => sum + b.availableCopies, 0),
    [books]
  );
  const activeLoans = useMemo(
    () => loans.filter((l) => l.status !== 'returned'),
    [loans]
  );
  const overdueLoans = useMemo(
    () => activeLoans.filter((l) => isLoanOverdue(l, todayIso)),
    [activeLoans, todayIso]
  );

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (deptFilter !== 'ALL' && b.department !== deptFilter) return false;
      if (formatFilter !== 'ALL' && b.format !== formatFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q) ||
        (b.callNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [books, deptFilter, formatFilter, search]);

  const missingSampleBooksCount = useMemo(() => {
    const existingIsbns = new Set(books.map((b) => b.isbn.trim().toLowerCase()));
    return SAMPLE_LIBRARY_BOOKS.filter((s) => !existingIsbns.has(s.isbn.trim().toLowerCase())).length;
  }, [books]);

  const missingSampleGuidesCount = useMemo(() => {
    const existingTitles = new Set(referenceNotes.map((n) => n.title.trim().toLowerCase()));
    return SAMPLE_LIBRARY_GUIDES.filter((g) => !existingTitles.has(g.title.trim().toLowerCase())).length;
  }, [referenceNotes]);

  const handleSeedSamples = async () => {
    setSeedingBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await onSeedSampleLibrary();
      if (res.booksAdded === 0 && res.guidesAdded === 0) {
        setFeedback('All 10 official BMSCE Central Library books and 4 study guides are already loaded.');
      } else {
        setFeedback(
          `Loaded ${res.booksAdded} library book(s) and ${res.guidesAdded} digital library guide(s) into BMSCE Central Library.`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not import library sample data.');
    } finally {
      setSeedingBusy(false);
    }
  };

  const openAddBookModal = () => {
    setEditingBook(null);
    setIsbn('');
    setTitle('');
    setAuthor('');
    setDepartment('CSE');
    setSubject('');
    setShelfLocation('Rack CS-01 · Floor 1');
    setCallNumber('');
    setFormat('Textbook');
    setTotalCopies(8);
    setAvailableCopies(8);
    setPublicationYear(new Date().getFullYear());
    setEResourceUrl('');
    setDescription('');
    setBookModalOpen(true);
  };

  const openEditBookModal = (book: LibraryBook) => {
    setEditingBook(book);
    setIsbn(book.isbn);
    setTitle(book.title);
    setAuthor(book.author);
    setDepartment(book.department);
    setSubject(book.subject);
    setShelfLocation(book.shelfLocation);
    setCallNumber(book.callNumber ?? '');
    setFormat(book.format);
    setTotalCopies(book.totalCopies);
    setAvailableCopies(book.availableCopies);
    setPublicationYear(book.publicationYear);
    setEResourceUrl(book.eResourceUrl ?? '');
    setDescription(book.description ?? '');
    setBookModalOpen(true);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookBusy(true);
    setErrorMsg(null);
    try {
      if (editingBook) {
        await onUpdateBook({
          ...editingBook,
          title: title.trim(),
          author: author.trim(),
          department,
          subject: subject.trim(),
          shelfLocation: shelfLocation.trim(),
          callNumber: callNumber.trim() || undefined,
          format,
          totalCopies: Math.max(1, totalCopies),
          availableCopies: Math.min(Math.max(1, totalCopies), Math.max(0, availableCopies)),
          publicationYear,
          eResourceUrl: eResourceUrl.trim() || undefined,
          description: description.trim() || undefined,
        });
        setFeedback(`Updated catalog entry "${title.trim()}".`);
      } else {
        await onAddBook({
          isbn: isbn.trim(),
          title: title.trim(),
          author: author.trim(),
          department,
          subject: subject.trim(),
          shelfLocation: shelfLocation.trim(),
          callNumber: callNumber.trim() || undefined,
          format,
          totalCopies: Math.max(1, totalCopies),
          availableCopies: Math.max(1, totalCopies),
          publicationYear,
          eResourceUrl: eResourceUrl.trim() || undefined,
          description: description.trim() || undefined,
        });
        setFeedback(`Added "${title.trim()}" to BMSCE Central Library catalog.`);
      }
      setBookModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save catalog entry.');
    } finally {
      setBookBusy(false);
    }
  };

  const handleCounterIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    const member = users.find((u) => u.id === selectedMemberId);
    const book = books.find((b) => b.id === selectedBookId);
    if (!member || !book) {
      setErrorMsg('Select both a registered BMSCE member and an available title.');
      return;
    }

    const check = validateLibraryCartAdd([], loans, book, member.id);
    if (!check.ok) {
      setErrorMsg(check.error ?? 'Cannot issue this book to the selected member.');
      return;
    }

    setIssueBusy(true);
    try {
      await onIssueLoanToMember(book, member);
      setFeedback(
        `Issued "${book.title}" to ${member.name} (${member.rollOrStaffId}) · Due ${addDaysIso(todayIso, 14)}.`
      );
      setSelectedBookId('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to issue loan.');
    } finally {
      setIssueBusy(false);
    }
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (noticeTitle.trim().length < 3 || noticeBody.trim().length < 5) return;
    setNoticeBusy(true);
    try {
      await onCreateAnnouncement({
        title: noticeTitle.trim(),
        body: noticeBody.trim(),
        category: 'Library',
        scopeDepartment: 'All Departments',
        priority: noticePriority,
        pinned: noticePriority === 'Urgent',
      });
      setNoticeTitle('');
      setNoticeBody('');
      setFeedback('Published BMSCE Central Library notice campus-wide.');
    } finally {
      setNoticeBusy(false);
    }
  };

  const filteredLoans = useMemo(() => {
    return loans.filter((l) => {
      if (loanFilter === 'active') return l.status !== 'returned';
      if (loanFilter === 'overdue') return isLoanOverdue(l, todayIso);
      if (loanFilter === 'returned') return l.status === 'returned';
      return true;
    });
  }, [loans, loanFilter, todayIso]);

  const memberClearanceRows = useMemo(() => {
    const q = noduesSearch.trim().toLowerCase();
    return users
      .filter((u) => u.role !== 'website_manager')
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.rollOrStaffId.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
      )
      .map((member) => ({
        member,
        clearance: computeLibraryClearanceSummary(loans, member.id, todayIso),
        existingNoDues: adminRecords.find(
          (r) =>
            r.adminUnit.toLowerCase() === 'library' &&
            r.studentId === member.id &&
            r.recordType === 'Library No-Dues Clearance'
        ),
      }));
  }, [users, loans, adminRecords, noduesSearch, todayIso]);

  const libraryNotices = useMemo(
    () => announcements.filter((a) => a.category === 'Library' || a.scopeDepartment === 'LIB'),
    [announcements]
  );

  const libraryGuides = useMemo(
    () =>
      referenceNotes.filter(
        (n) => n.department === 'LIB' || n.courseCode.startsWith('LIB') || Boolean(n.externalUrl)
      ),
    [referenceNotes]
  );

  const openLibraryIssues = useMemo(
    () => issues.filter((i) => i.category === 'Library & Resources' && i.status !== 'resolved'),
    [issues]
  );

  const sampleDelta = missingSampleBooksCount + missingSampleGuidesCount;

  return (
    <div className="space-y-6">
      {/* Library Department Faculty Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0A1931] p-6 text-white shadow-md sm:p-8">
        <img
          src={centralLibraryImg}
          alt="BMSCE Central Library & Information Centre"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0F274A]/95 to-[#0F274A]/75" />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#E4B64C]">
              <Library className="h-4 w-4 shrink-0" />
              <span>
                {LIBRARY_DEPARTMENT_INFO.name} · {currentUser.designation}
              </span>
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Central Library Operations &amp; Resource Desk
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Curate physical textbooks and IEEE/Springer e-resources, operate member circulation
              counters, audit Library No-Dues clearances, and publish campus library circulars.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSeedSamples}
              disabled={seedingBusy}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#E4B64C]/55 bg-[#0A1931]/80 px-4 py-2 text-xs font-semibold text-[#E4B64C] transition hover:bg-[#0A1931] disabled:opacity-60"
            >
              <Database className="h-4 w-4" />
              <span>
                {seedingBusy
                  ? 'Loading Resources...'
                  : sampleDelta > 0
                    ? `Load Sample Resources (${sampleDelta})`
                    : 'Sample Library Data Loaded'}
              </span>
            </button>
            <button
              type="button"
              onClick={openAddBookModal}
              className="bms-btn-gold shrink-0 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Book / E-Resource</span>
            </button>
            <button
              type="button"
              onClick={onOpenStudentLibraryView}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <BookOpen className="h-4 w-4" />
              <span>Member Library View</span>
            </button>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Catalog Titles
            </span>
            <BookOpen className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {books.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {availableVolumes} of {totalVolumes} copies on shelf
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Active Circulation
            </span>
            <RefreshCw className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {activeLoans.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">14-day autonomous loan cycle</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Overdue Loans
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-800" />
          </div>
          <div
            className={`mt-2.5 font-mono text-3xl font-bold tabular-nums ${
              overdueLoans.length > 0 ? 'text-red-700' : 'text-emerald-800'
            }`}
          >
            {overdueLoans.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {openLibraryIssues.length} open library ticket(s)
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Digital Guides
            </span>
            <FileText className="h-4 w-4 text-emerald-800" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {libraryGuides.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">IEEE, VTU PYQs &amp; thesis manuals</div>
        </div>
      </section>

      {errorMsg && <FeedbackBanner tone="error" message={errorMsg} />}
      {feedback && <FeedbackBanner tone="success" message={feedback} />}

      {/* Workspace Tabs */}
      <SegmentedTabs
        ariaLabel="Central Library faculty desk sections"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'catalog',
            label: 'Catalog & Resources',
            count: books.length,
            icon: <BookOpen className="h-3.5 w-3.5" />,
          },
          {
            id: 'circulation',
            label: 'Circulation Counter',
            count: activeLoans.length,
            icon: <RefreshCw className="h-3.5 w-3.5" />,
          },
          {
            id: 'nodues',
            label: 'No-Dues Clearance',
            icon: <ShieldCheck className="h-3.5 w-3.5" />,
          },
          {
            id: 'notices',
            label: 'Notices & Guides',
            count: libraryNotices.length,
            icon: <Megaphone className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {/* TAB 1: CATALOG & SAMPLE RESOURCES */}
      {activeTab === 'catalog' && (
        <div className="space-y-5">
          <div className="bms-card grid gap-3 rounded-2xl p-4 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <label htmlFor={`${uid}-catalog-search`} className="sr-only">
                Search library catalog
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id={`${uid}-catalog-search`}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, author, ISBN, call number, or subject..."
                className="bms-input pl-10"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor={`${uid}-catalog-dept`} className="sr-only">
                Filter by department
              </label>
              <select
                id={`${uid}-catalog-dept`}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="bms-input text-xs font-semibold"
              >
                <option value="ALL">All Departments</option>
                <option value={LIBRARY_DEPARTMENT_INFO.code}>LIB — Central Library</option>
                {academicDepartments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor={`${uid}-catalog-format`} className="sr-only">
                Filter by format
              </label>
              <select
                id={`${uid}-catalog-format`}
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as 'ALL' | LibraryBook['format'])}
                className="bms-input text-xs font-semibold"
              >
                <option value="ALL">All Formats</option>
                <option value="Textbook">Textbooks</option>
                <option value="Reference">Reference Books</option>
                <option value="Journal">Journals &amp; IEEE</option>
              </select>
            </div>
          </div>

          {filteredBooks.length === 0 ? (
            <EmptyState
              icon={<Database className="h-6 w-6" />}
              title={
                books.length === 0
                  ? 'Initialize Central Library Catalog'
                  : 'No titles match your current filters'
              }
              description={
                books.length === 0
                  ? 'Load the curated set of 10 BMSCE engineering textbooks, reference titles, and IEEE/VTU digital study guides in one click or add custom volumes manually.'
                  : 'Adjust search keywords or department/format filters to see more volumes.'
              }
              action={
                books.length === 0 ? (
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleSeedSamples}
                      disabled={seedingBusy}
                      className="bms-btn-primary"
                    >
                      <Database className="h-4 w-4 text-[#E4B64C]" />
                      <span>
                        {seedingBusy ? 'Loading...' : 'Load Official BMSCE Sample Resources'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={openAddBookModal}
                      className="bms-btn-secondary"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Custom Title</span>
                    </button>
                  </div>
                ) : undefined
              }
            />
          ) : (
            <section className="bms-card overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF9F5] text-xs font-semibold tracking-wide text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Title &amp; Author</th>
                      <th className="px-5 py-3">Dept &amp; Subject</th>
                      <th className="px-5 py-3">Call No. &amp; Shelf</th>
                      <th className="px-5 py-3">Stock</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE3]">
                    {filteredBooks.map((book) => {
                      const hasActiveLoans = loans.some(
                        (l) => l.bookId === book.id && l.status !== 'returned'
                      );
                      return (
                        <tr key={book.id} className="hover:bg-[#FAF9F5]">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-[#0A1931]">{book.title}</div>
                            <div className="text-xs text-slate-600">{book.author}</div>
                            <div className="mt-0.5 font-mono text-xs text-slate-600">
                              ISBN {book.isbn} · {book.format} · {book.publicationYear}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-mono text-xs font-bold text-[#0F274A]">
                              {book.department} —{' '}
                              {getDepartmentInfo(book.department, customDepartments).shortName}
                            </div>
                            <div className="text-xs text-slate-600">{book.subject}</div>
                            {book.eResourceUrl && (
                              <a
                                href={book.eResourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#85580A] hover:underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Digital Resource</span>
                              </a>
                            )}
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-600">
                            <div className="font-mono font-semibold text-[#0A1931]">
                              {book.callNumber || 'GEN-REF'}
                            </div>
                            <div>{book.shelfLocation}</div>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs tabular-nums text-slate-700">
                            <span
                              className={`font-bold ${
                                book.availableCopies > 0 ? 'text-emerald-800' : 'text-red-700'
                              }`}
                            >
                              {book.availableCopies}
                            </span>{' '}
                            / {book.totalCopies}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditBookModal(book)}
                                aria-label={`Edit ${book.title}`}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D5CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F274A] transition hover:border-[#0F274A]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={hasActiveLoans}
                                aria-label={`Remove ${book.title}`}
                                title={
                                  hasActiveLoans
                                    ? 'Cannot retire title while copies are checked out'
                                    : 'Remove title from catalog'
                                }
                                onClick={() => onDeleteBook(book.id)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: CIRCULATION COUNTER */}
      {activeTab === 'circulation' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCounterIssue}
            className="bms-card space-y-4 self-start rounded-2xl p-6 lg:col-span-4"
          >
            <div>
              <span className="text-xs font-semibold tracking-wide text-[#85580A]">
                Central Library Counter
              </span>
              <h2 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                Issue Book to Member
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Check out an available physical volume to any BMSCE student, faculty, or staff
                member.
              </p>
            </div>

            <div>
              <label htmlFor={`${uid}-issue-member`} className="bms-label">
                Select BMSCE Member *
              </label>
              <select
                id={`${uid}-issue-member`}
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="bms-input text-xs"
              >
                <option value="">Choose borrower...</option>
                {users
                  .filter((u) => u.role !== 'website_manager')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} · {u.rollOrStaffId} ({u.department})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${uid}-issue-book`} className="bms-label">
                Select Available Title *
              </label>
              <select
                id={`${uid}-issue-book`}
                required
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="bms-input text-xs"
              >
                <option value="">Choose catalog book...</option>
                {books
                  .filter((b) => b.availableCopies > 0)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.availableCopies} avail · {b.shelfLocation})
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={issueBusy || books.every((b) => b.availableCopies === 0)}
              className="bms-btn-primary w-full"
            >
              {issueBusy ? 'Issuing at Counter...' : 'Issue 14-Day Loan'}
            </button>
          </form>

          <section className="bms-card overflow-hidden rounded-2xl lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-6 py-4">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Campus Circulation Ledger ({filteredLoans.length})
              </h2>
              <SegmentedTabs
                ariaLabel="Filter circulation loans"
                value={loanFilter}
                onChange={setLoanFilter}
                items={[
                  { id: 'active', label: 'Active' },
                  { id: 'overdue', label: 'Overdue' },
                  { id: 'returned', label: 'Returned' },
                  { id: 'all', label: 'All' },
                ]}
              />
            </div>

            {filteredLoans.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<RefreshCw className="h-6 w-6" />}
                  title="No circulation loans found"
                  description="No circulation records match the selected ledger filter."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE3]">
                {filteredLoans.map((loan) => {
                  const overdue = isLoanOverdue(loan, todayIso);
                  return (
                    <div
                      key={loan.id}
                      className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="font-semibold text-[#0A1931]">{loan.bookTitle}</div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          Borrower: <span className="font-semibold">{loan.studentName}</span> · ISBN{' '}
                          {loan.isbn}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-slate-600">
                          Issued {loan.borrowedAt} ·{' '}
                          <span className={overdue ? 'font-bold text-red-700' : ''}>
                            Due {loan.dueDate}
                            {overdue ? ' (OVERDUE)' : ''}
                          </span>
                          {loan.returnedAt ? ` · Returned ${loan.returnedAt}` : ''}
                        </div>
                      </div>

                      {loan.status !== 'returned' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={loan.renewalCount >= 2}
                            onClick={() => onRenewLoan(loan.id)}
                            className="bms-btn-secondary min-h-[36px] whitespace-nowrap px-3 py-1.5 text-xs"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Renew (+7d)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReturnLoan(loan.id)}
                            className="bms-btn-primary min-h-[36px] whitespace-nowrap px-3.5 py-1.5 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#E4B64C]" />
                            <span>Process Return</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-emerald-800">Returned</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: LIBRARY NO-DUES CLEARANCE AUDIT */}
      {activeTab === 'nodues' && (
        <section className="bms-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-6 py-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Library No-Dues Clearance Audit
              </h2>
              <p className="text-xs text-slate-600">
                Verify zero pending or overdue Central Library loans before issuing official
                clearance certificates
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <label htmlFor={`${uid}-nodues-search`} className="sr-only">
                Search member for Library No-Dues audit
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id={`${uid}-nodues-search`}
                type="text"
                value={noduesSearch}
                onChange={(e) => setNoduesSearch(e.target.value)}
                placeholder="Search USN, name, or dept..."
                className="bms-input pl-9 text-xs"
              />
            </div>
          </div>

          {memberClearanceRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<ShieldCheck className="h-6 w-6" />}
                title="No matching BMSCE members"
                description="Try another USN, member name, or department filter."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE3]">
              {memberClearanceRows.map(({ member, clearance, existingNoDues }) => (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-semibold text-[#0A1931]">{member.name}</div>
                    <div className="font-mono text-xs text-slate-600">
                      {member.rollOrStaffId} · {member.department} · {member.designation}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right text-xs">
                      {clearance.eligibleForNoDues ? (
                        <span className="font-bold text-emerald-800">0 active books · Clear</span>
                      ) : (
                        <span className="font-bold text-red-700">
                          {clearance.activeCount} active ({clearance.overdueCount} overdue)
                        </span>
                      )}
                      {existingNoDues && (
                        <div className="font-mono text-xs text-slate-600">
                          Issued {existingNoDues.referenceCode}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={
                        !clearance.eligibleForNoDues ||
                        Boolean(existingNoDues) ||
                        clearanceBusyId === member.id
                      }
                      onClick={async () => {
                        setClearanceBusyId(member.id);
                        try {
                          await onCreateNoDuesRecord({
                            adminUnit: 'Library',
                            recordType: 'Library No-Dues Clearance',
                            title: `Central Library No-Dues Clearance — ${member.rollOrStaffId}`,
                            studentId: member.id,
                            studentName: member.name,
                            studentRollId: member.rollOrStaffId,
                            department: member.department,
                            status: 'completed',
                            details: `Verified zero pending books or overdue fines for ${member.name} (${member.rollOrStaffId}) at BMSCE Central Library.`,
                            officeNotes: `Cleared by ${currentUser.name}`,
                          });
                          setFeedback(`Issued Library No-Dues clearance for ${member.name}.`);
                        } finally {
                          setClearanceBusyId(null);
                        }
                      }}
                      className="bms-btn-primary whitespace-nowrap text-xs"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-[#E4B64C]" />
                      <span>
                        {existingNoDues
                          ? 'Clearance Recorded'
                          : clearance.eligibleForNoDues
                            ? 'Issue No-Dues'
                            : 'Pending Returns'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: LIBRARY NOTICES & DIGITAL STUDY GUIDES */}
      {activeTab === 'notices' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handlePublishNotice}
            className="bms-card space-y-4 self-start rounded-2xl p-6 lg:col-span-5"
          >
            <div>
              <span className="text-xs font-semibold tracking-wide text-[#85580A]">
                Official Library Circular
              </span>
              <h2 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                Publish Central Library Notice
              </h2>
            </div>

            <div>
              <label htmlFor={`${uid}-notice-title`} className="bms-label">
                Notice Headline *
              </label>
              <input
                id={`${uid}-notice-title`}
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Extended Reading Hall Hours During CIE-II Week"
                className="bms-input"
              />
            </div>

            <div>
              <label htmlFor={`${uid}-notice-priority`} className="bms-label">
                Priority
              </label>
              <select
                id={`${uid}-notice-priority`}
                value={noticePriority}
                onChange={(e) => setNoticePriority(e.target.value as Announcement['priority'])}
                className="bms-input"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent (Pinned)</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${uid}-notice-body`} className="bms-label">
                Circular Message *
              </label>
              <textarea
                id={`${uid}-notice-body`}
                rows={4}
                required
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="Include reading hall timings, overdue fine waivers, IEEE access updates, or book bank schedules..."
                className="bms-input min-h-[104px]"
              />
            </div>

            <button type="submit" disabled={noticeBusy} className="bms-btn-primary w-full">
              {noticeBusy ? 'Publishing Notice...' : 'Publish Library Circular'}
            </button>
          </form>

          <div className="space-y-5 lg:col-span-7">
            <section className="bms-card rounded-2xl p-6">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Digital Research Guides &amp; VTU Archives ({libraryGuides.length})
              </h2>
              <div className="mt-4 divide-y divide-[#EFECE3]">
                {libraryGuides.length === 0 ? (
                  <p className="py-4 text-sm text-slate-600">
                    Click &ldquo;Load Sample Resources&rdquo; above to import official IEEE, VTU SEE
                    PYQ, and Thesis formatting guides.
                  </p>
                ) : (
                  libraryGuides.map((guide) => (
                    <div key={guide.id} className="py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#0A1931]">{guide.title}</span>
                        <button
                          type="button"
                          onClick={() => onVerifyNote(guide.id, !guide.verifiedByFaculty)}
                          className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                            guide.verifiedByFaculty
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'border border-[#D5CEBE] bg-white text-[#0F274A] hover:border-[#0F274A]'
                          }`}
                        >
                          {guide.verifiedByFaculty ? 'Library Verified' : 'Verify Guide'}
                        </button>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {guide.summary}
                      </p>
                      {guide.externalUrl && (
                        <a
                          href={guide.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#85580A] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Open Digital Portal</span>
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="bms-card rounded-2xl p-6">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Recent Library Circulars ({libraryNotices.length})
              </h2>
              <div className="mt-3 divide-y divide-[#EFECE3]">
                {libraryNotices.length === 0 ? (
                  <p className="py-4 text-sm text-slate-600">
                    No Library circulars published yet.
                  </p>
                ) : (
                  libraryNotices.map((n) => (
                    <div key={n.id} className="py-3">
                      <div className="font-semibold text-[#0A1931]">{n.title}</div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        {n.priority} · {n.authorName} · {n.createdAt.slice(0, 10)}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">{n.body}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Add / Edit Library Book Modal */}
      <Modal
        open={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        eyebrow="BMSCE Central Library Catalog"
        title={editingBook ? 'Edit Catalog Title & Stock' : 'Add New Book or E-Resource'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleBookSubmit} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-book-isbn`} className="bms-label">
                ISBN / ISSN *
              </label>
              <input
                id={`${uid}-book-isbn`}
                type="text"
                required
                disabled={Boolean(editingBook)}
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-0262046305"
                className="bms-input font-mono"
              />
            </div>
            <div>
              <label htmlFor={`${uid}-book-format`} className="bms-label">
                Format *
              </label>
              <select
                id={`${uid}-book-format`}
                value={format}
                onChange={(e) => setFormat(e.target.value as LibraryBook['format'])}
                className="bms-input"
              >
                <option value="Textbook">Textbook</option>
                <option value="Reference">Reference</option>
                <option value="Journal">Journal / IEEE</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-book-title`} className="bms-label">
              Book / Journal Title *
            </label>
            <input
              id={`${uid}-book-title`}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-book-author`} className="bms-label">
              Author(s) / Publisher *
            </label>
            <input
              id={`${uid}-book-author`}
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="bms-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-book-dept`} className="bms-label">
                Department *
              </label>
              <select
                id={`${uid}-book-dept`}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="bms-input"
              >
                <option value={LIBRARY_DEPARTMENT_INFO.code}>LIB — Central Library</option>
                {academicDepartments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${uid}-book-subject`} className="bms-label">
                Subject *
              </label>
              <input
                id={`${uid}-book-subject`}
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Algorithms & Data Structures"
                className="bms-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-book-shelf`} className="bms-label">
                Shelf Rack Location *
              </label>
              <input
                id={`${uid}-book-shelf`}
                type="text"
                required
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                placeholder="Rack CS-04 · Floor 1"
                className="bms-input"
              />
            </div>
            <div>
              <label htmlFor={`${uid}-book-call`} className="bms-label">
                Dewey Call Number (Optional)
              </label>
              <input
                id={`${uid}-book-call`}
                type="text"
                value={callNumber}
                onChange={(e) => setCallNumber(e.target.value)}
                placeholder="005.1 COR"
                className="bms-input font-mono"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={`${uid}-book-total`} className="bms-label">
                Total Copies *
              </label>
              <input
                id={`${uid}-book-total`}
                type="number"
                min={1}
                max={500}
                value={totalCopies}
                onChange={(e) => setTotalCopies(Number(e.target.value))}
                className="bms-input font-mono"
              />
            </div>
            {editingBook && (
              <div>
                <label htmlFor={`${uid}-book-avail`} className="bms-label">
                  Available *
                </label>
                <input
                  id={`${uid}-book-avail`}
                  type="number"
                  min={0}
                  max={totalCopies}
                  value={availableCopies}
                  onChange={(e) => setAvailableCopies(Number(e.target.value))}
                  className="bms-input font-mono"
                />
              </div>
            )}
            <div>
              <label htmlFor={`${uid}-book-year`} className="bms-label">
                Year *
              </label>
              <input
                id={`${uid}-book-year`}
                type="number"
                min={1950}
                max={2035}
                value={publicationYear}
                onChange={(e) => setPublicationYear(Number(e.target.value))}
                className="bms-input font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-book-url`} className="bms-label">
              E-Resource / Companion Link (Optional)
            </label>
            <input
              id={`${uid}-book-url`}
              type="url"
              value={eResourceUrl}
              onChange={(e) => setEResourceUrl(e.target.value)}
              placeholder="https://ieeexplore.ieee.org/..."
              className="bms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-book-desc`} className="bms-label">
              Catalog Abstract / Edition Notes (Optional)
            </label>
            <textarea
              id={`${uid}-book-desc`}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Prescribed for VTU 5th Semester CBCS & research reference..."
              className="bms-input min-h-[76px]"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
            <button
              type="button"
              onClick={() => setBookModalOpen(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={bookBusy} className="bms-btn-primary">
              {bookBusy ? 'Saving...' : editingBook ? 'Update Catalog Title' : 'Add to Catalog'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
