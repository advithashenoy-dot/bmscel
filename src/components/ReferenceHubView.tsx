import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import { isStaffRole, mergeAcademicDepartments, RESOURCE_TYPES } from '../data/bmsceCatalog';
import type {
  CampusState,
  CampusUser,
  DepartmentCode,
  ReferenceNote,
  ResourceType,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { PageBanner } from './ui/Primitives';

interface ReferenceHubViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateNote: (
    note: Omit<
      ReferenceNote,
      | 'id'
      | 'contributorId'
      | 'contributorName'
      | 'verifiedByFaculty'
      | 'upvotes'
      | 'upvotedBy'
      | 'bookmarkedBy'
      | 'uploadedAt'
    >
  ) => Promise<void>;
  onToggleUpvote: (noteId: string) => Promise<void>;
  onToggleBookmark: (noteId: string) => Promise<void>;
  onVerifyNote: (noteId: string, verified: boolean) => Promise<void>;
}

export function ReferenceHubView({
  currentUser,
  state,
  onCreateNote,
  onToggleUpvote,
  onToggleBookmark,
  onVerifyNote,
}: ReferenceHubViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<DepartmentCode | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<ResourceType | 'ALL'>('ALL');
  const [onlySaved, setOnlySaved] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewNote, setPreviewNote] = useState<ReferenceNote | null>(null);
  const [busy, setBusy] = useState(false);

  // Contribute form
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState<DepartmentCode>(currentUser.department);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [semester, setSemester] = useState(currentUser.semester ?? 5);
  const [resourceType, setResourceType] = useState<ResourceType>('Handwritten Notes');
  const [contributorRole, setContributorRole] = useState<'Senior Student' | 'Faculty' | 'Alumni'>(
    isStaff ? 'Faculty' : 'Senior Student'
  );
  const [contributorBatch, setContributorBatch] = useState(isStaff ? 'BMSCE Faculty' : 'Class of 2026');
  const [pageCount, setPageCount] = useState(24);
  const [summary, setSummary] = useState('');
  const [contentNotes, setContentNotes] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [topicsStr, setTopicsStr] = useState('');

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.referenceNotes.filter((note) => {
      if (deptFilter !== 'ALL' && note.department !== deptFilter) return false;
      if (typeFilter !== 'ALL' && note.resourceType !== typeFilter) return false;
      if (onlySaved && !note.bookmarkedBy.includes(currentUser.id)) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.courseCode.toLowerCase().includes(q) ||
        note.courseTitle.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q) ||
        note.keyTopics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [state.referenceNotes, deptFilter, typeFilter, onlySaved, search, currentUser.id]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || contentNotes.trim().length < 5) return;
    setBusy(true);
    try {
      await onCreateNote({
        title: title.trim(),
        department,
        courseCode: courseCode.trim().toUpperCase(),
        courseTitle: courseTitle.trim(),
        semester,
        resourceType,
        contributorRole,
        contributorBatch: contributorBatch.trim(),
        pageCount,
        summary: summary.trim() || contentNotes.trim().slice(0, 140),
        contentNotes: contentNotes.trim(),
        externalUrl: externalUrl.trim() || undefined,
        keyTopics: topicsStr
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10),
      });
      setTitle('');
      setCourseCode('');
      setCourseTitle('');
      setSummary('');
      setContentNotes('');
      setExternalUrl('');
      setTopicsStr('');
      setShowUploadModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="Course-Wise Academic Repository"
        title="Senior Handwritten Notes & Reference Hub"
        description="Access subject-wise handwritten senior notes, CIE/VTU past papers, lab manuals, and faculty-verified reference guides across all BMSCE departments."
        actions={
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="bms-btn-primary"
          >
            <Plus className="h-4 w-4 text-[#E4B64C]" />
            <span>Contribute Course Notes</span>
          </button>
        }
      />

      {/* Filters */}
      <div className="bms-card grid gap-3 rounded-2xl p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <label htmlFor="ref-search" className="sr-only">
            Search reference notes
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            id="ref-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by course code (e.g. 22CS5PCML), topic, or title..."
            className="bms-input pl-10"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="ref-dept" className="sr-only">
            Department filter
          </label>
          <select
            id="ref-dept"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as DepartmentCode | 'ALL')}
            className="bms-input text-xs font-semibold"
          >
            <option value="ALL">All Departments</option>
            {mergeAcademicDepartments(state.customDepartments).map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.shortName}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="ref-type" className="sr-only">
            Resource format filter
          </label>
          <select
            id="ref-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ResourceType | 'ALL')}
            className="bms-input text-xs font-semibold"
          >
            <option value="ALL">All Formats</option>
            {RESOURCE_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          aria-pressed={onlySaved}
          onClick={() => setOnlySaved((v) => !v)}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition md:col-span-2 ${
            onlySaved
              ? 'bg-[#D9A436] text-[#0A1931]'
              : 'border border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Saved Only</span>
        </button>
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-6 w-6" />}
          title="No study notes match this filter yet"
          description="Be the first senior or faculty member to share handwritten notes, module summaries, lab manuals, or VTU past papers for your BMSCE department."
          action={
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="bms-btn-primary"
            >
              <Plus className="h-4 w-4 text-[#E4B64C]" />
              <span>Contribute First Study Note</span>
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredNotes.map((note) => {
            const hasUpvoted = note.upvotedBy.includes(currentUser.id);
            const hasBookmarked = note.bookmarkedBy.includes(currentUser.id);
            return (
              <article
                key={note.id}
                className="bms-card-interactive flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0F274A]">
                      {note.courseCode} · {note.department} · Sem {note.semester}
                    </span>
                    <span className="font-semibold text-[#85580A]">{note.resourceType}</span>
                  </div>

                  <h3 className="mt-2 font-editorial text-lg font-semibold text-[#0A1931]">
                    {note.title}
                  </h3>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {note.courseTitle} · {note.pageCount} pages · By {note.contributorName} (
                    {note.contributorRole}, {note.contributorBatch})
                  </div>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {note.summary}
                  </p>

                  {note.verifiedByFaculty && (
                    <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Verified by BMSCE Faculty</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE3] pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleUpvote(note.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        hasUpvoted
                          ? 'border-[#0F274A] bg-[#0F274A] text-white'
                          : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span className="font-mono tabular-nums">{note.upvotes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(note.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        hasBookmarked
                          ? 'border-[#D9A436] bg-[#FCF6E8] text-[#85580A]'
                          : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                      }`}
                      aria-label={hasBookmarked ? `Remove ${note.title} bookmark` : `Bookmark ${note.title}`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>

                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => onVerifyNote(note.id, !note.verifiedByFaculty)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{note.verifiedByFaculty ? 'Unverify' : 'Verify'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewNote(note)}
                    className="bms-btn-primary"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#E4B64C]" />
                    <span>Open Study Notes</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reading Preview Modal */}
      <Modal
        open={Boolean(previewNote)}
        onClose={() => setPreviewNote(null)}
        eyebrow={
          previewNote
            ? `${previewNote.courseCode} · ${previewNote.department} · Sem ${previewNote.semester} · ${previewNote.resourceType}`
            : undefined
        }
        title={previewNote?.title ?? 'Study Note Reader'}
        subtitle={
          previewNote
            ? `Contributed by ${previewNote.contributorName} (${previewNote.contributorRole} · ${previewNote.contributorBatch})`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewNote && (
          <div className="space-y-4 p-6">
            {previewNote.keyTopics.length > 0 && (
              <div className="text-xs leading-relaxed text-slate-600">
                <strong className="text-[#0A1931]">Covered Syllabus Topics:</strong>{' '}
                {previewNote.keyTopics.join(' · ')}
              </div>
            )}

            <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {previewNote.contentNotes}
            </div>

            {previewNote.externalUrl && (
              <a
                href={previewNote.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="bms-btn-secondary inline-flex"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Open Attached PDF / Drive Material</span>
              </a>
            )}
          </div>
        )}
      </Modal>

      {/* Contribute Notes Modal */}
      <Modal
        open={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        eyebrow="Academic Reference Hub"
        title="Contribute Course-Wise Notes"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="note-title" className="bms-label">
              Material Title
            </label>
            <input
              id="note-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Module 1-5 Handwritten Notes: Operating Systems Synchronization"
              className="bms-input mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="note-dept" className="bms-label">
                Department
              </label>
              <select
                id="note-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentCode)}
                className="bms-input mt-1"
              >
                {mergeAcademicDepartments(state.customDepartments).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="note-code" className="bms-label">
                Course Code
              </label>
              <input
                id="note-code"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="22CS5PCOS"
                className="bms-input mt-1 font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="note-sem" className="bms-label">
                Semester
              </label>
              <input
                id="note-sem"
                type="number"
                min={1}
                max={8}
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="note-course-title" className="bms-label">
                Course Name
              </label>
              <input
                id="note-course-title"
                required
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Operating Systems"
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="note-format" className="bms-label">
                Resource Format
              </label>
              <select
                id="note-format"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="bms-input mt-1"
              >
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="note-role" className="bms-label">
                Contributor Type
              </label>
              <select
                id="note-role"
                value={contributorRole}
                onChange={(e) =>
                  setContributorRole(e.target.value as 'Senior Student' | 'Faculty' | 'Alumni')
                }
                className="bms-input mt-1"
              >
                <option value="Senior Student">Senior Student</option>
                <option value="Faculty">Faculty</option>
                <option value="Alumni">Alumni</option>
              </select>
            </div>
            <div>
              <label htmlFor="note-batch" className="bms-label">
                Batch / Designation
              </label>
              <input
                id="note-batch"
                required
                value={contributorBatch}
                onChange={(e) => setContributorBatch(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="note-pages" className="bms-label">
                Pages
              </label>
              <input
                id="note-pages"
                type="number"
                min={1}
                max={500}
                value={pageCount}
                onChange={(e) => setPageCount(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="note-summary" className="bms-label">
              Short Summary
            </label>
            <input
              id="note-summary"
              required
              minLength={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise overview of CIE/SEE modules, diagrams, and worked problems..."
              className="bms-input mt-1"
            />
          </div>

          <div>
            <label htmlFor="note-body" className="bms-label">
              Study Notes / Key Formulas &amp; Module Outline
            </label>
            <textarea
              id="note-body"
              required
              minLength={5}
              rows={4}
              value={contentNotes}
              onChange={(e) => setContentNotes(e.target.value)}
              placeholder="Write detailed revision notes, exam tips, derivations, or problem sets..."
              className="bms-input mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="note-topics" className="bms-label">
                Key Topics (comma-separated)
              </label>
              <input
                id="note-topics"
                value={topicsStr}
                onChange={(e) => setTopicsStr(e.target.value)}
                placeholder="Deadlocks, Semaphores, Paging"
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="note-url" className="bms-label">
                External PDF / Drive Link (optional)
              </label>
              <input
                id="note-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="bms-input mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy ? 'Publishing...' : 'Publish to Reference Hub'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
