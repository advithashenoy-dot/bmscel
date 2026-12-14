import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import heroCampusImg from '../assets/images/bmsce_official_building1.png';
import { BMSCE_INSTITUTION, mergeAcademicDepartments } from '../data/bmsceCatalog';
import type {
  AdminOfficeRecord,
  AnonymousSuggestion,
  CampusIssue,
  CampusUser,
  Course,
  CustomCampusDepartment,
  DocumentRequest,
  PlacementDrive,
} from '../types/campus';
import { FeedbackBanner } from './ui/Primitives';

interface PrincipalPortalViewProps {
  currentUser: CampusUser;
  users: CampusUser[];
  courses: Course[];
  documentRequests: DocumentRequest[];
  adminRecords: AdminOfficeRecord[];
  issues: CampusIssue[];
  suggestions: AnonymousSuggestion[];
  placementDrives: PlacementDrive[];
  customDepartments: CustomCampusDepartment[];
  onProcessDocument: (requestId: string, decision: 'approve' | 'return', remarks: string) => Promise<void>;
  onPublishCircular: (notice: {
    title: string;
    body: string;
    category: 'Academic' | 'Administration' | 'Events' | 'Placement' | 'Library';
    scopeDepartment: string;
    priority: 'Normal' | 'Important' | 'Urgent';
    pinned: boolean;
  }) => Promise<void>;
  onNavigate: (
    nav: 'academic-gov' | 'admin-desk' | 'documents' | 'issues' | 'suggestions' | 'library'
  ) => void;
}

export function PrincipalPortalView({
  currentUser,
  users,
  courses,
  documentRequests,
  adminRecords,
  issues,
  suggestions,
  placementDrives,
  customDepartments,
  onProcessDocument,
  onPublishCircular,
  onNavigate,
}: PrincipalPortalViewProps) {
  const departments = useMemo(
    () => mergeAcademicDepartments(customDepartments),
    [customDepartments]
  );

  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [circularTitle, setCircularTitle] = useState('');
  const [circularBody, setCircularBody] = useState('');
  const [circularBusy, setCircularBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const stage3Queue = useMemo(
    () => documentRequests.filter((r) => r.currentStage === 'principal'),
    [documentRequests]
  );
  const urgentIssues = useMemo(
    () => issues.filter((i) => i.status !== 'resolved'),
    [issues]
  );
  const openAdminTasks = useMemo(
    () => adminRecords.filter((r) => r.status !== 'completed'),
    [adminRecords]
  );

  const deptMatrix = useMemo(
    () =>
      departments.map((dept) => ({
        dept,
        students: users.filter((u) => u.role === 'student' && u.department === dept.code).length,
        faculty: users.filter(
          (u) => ['faculty', 'proctor', 'hod'].includes(u.role) && u.department === dept.code
        ).length,
        courses: courses.filter((c) => c.department === dept.code).length,
        openDocs: documentRequests.filter(
          (d) =>
            d.department === dept.code &&
            d.currentStage !== 'issued' &&
            d.currentStage !== 'returned'
        ).length,
      })),
    [departments, users, courses, documentRequests]
  );

  const handleEndorse = async (reqId: string, decision: 'approve' | 'return') => {
    const remarks =
      remarksMap[reqId]?.trim() ||
      (decision === 'approve'
        ? `Endorsed by ${currentUser.name}, Principal, BMSCE.`
        : 'Returned by Principal office for re-verification.');
    setBusyId(reqId);
    try {
      await onProcessDocument(reqId, decision, remarks);
      setFeedback(
        decision === 'approve'
          ? 'Principal endorsement recorded. Routed to Concerned Admin Section.'
          : 'Document request returned for correction.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleBroadcastCircular = async (e: React.FormEvent) => {
    e.preventDefault();
    if (circularTitle.trim().length < 3 || circularBody.trim().length < 5) return;
    setCircularBusy(true);
    try {
      await onPublishCircular({
        title: circularTitle.trim(),
        body: circularBody.trim(),
        category: 'Administration',
        scopeDepartment: 'All Departments',
        priority: 'Urgent',
        pinned: true,
      });
      setCircularTitle('');
      setCircularBody('');
      setFeedback('Official Principal circular broadcast across BMSCE.');
    } finally {
      setCircularBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Institutional Principal Command Hero */}
      <section className="bms-navy-panel relative overflow-hidden rounded-2xl p-6 text-white shadow-md sm:p-8">
        <img
          src={heroCampusImg}
          alt={BMSCE_INSTITUTION.fullName}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#E4B64C]">
              <ShieldCheck className="h-4 w-4" />
              <span>
                Office of the Principal · {BMSCE_INSTITUTION.shortName} {BMSCE_INSTITUTION.locationShort}
              </span>
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-white sm:text-3xl">
              Principal Institutional Command Portal
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {BMSCE_INSTITUTION.accreditation}. Review Stage 3 Principal endorsements, supervise
              all {departments.length} academic departments and administrative wings, and issue official college circulars.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('academic-gov')}
              className="bms-btn-gold"
            >
              <CalendarClock className="h-4 w-4" />
              <span>Academic Oversight</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-desk')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Building2 className="h-4 w-4" />
              <span>Admin Offices Desk</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <BookOpen className="h-4 w-4" />
              <span>Central Library</span>
            </button>
          </div>
        </div>
      </section>

      {feedback && <FeedbackBanner tone="success" message={feedback} />}

      {/* Institutional KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Stage 3 Endorsements</span>
            <FileCheck2 className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {stage3Queue.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Pending Principal sign-off</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Active Campus Members</span>
            <Users className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {users.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Across {departments.length} BMSCE departments
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Open Issues &amp; Tasks</span>
            <AlertTriangle className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {urgentIssues.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {openAdminTasks.length} pending office tasks
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Feedback &amp; Drives</span>
            <MessageSquare className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {suggestions.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {placementDrives.length} active placement drives
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Stage 3 Principal Approvals */}
        <section className="bms-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Stage 3 Principal Authorizations ({stage3Queue.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                HOD-endorsed requests ready for Principal sanction prior to final Admin issuance
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-semibold text-[#0F274A] hover:underline"
            >
              All Documents
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#EFECE3]">
            {stage3Queue.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600">
                No documents awaiting Stage 3 Principal authorization.
              </p>
            ) : (
              stage3Queue.map((req) => (
                <div key={req.id} className="space-y-3 py-4">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#85580A]">
                      {req.referenceNo} · {req.department} · To {req.targetAdminUnit} Office
                    </div>
                    <h3 className="font-semibold text-[#0A1931]">{req.documentType}</h3>
                    <p className="text-xs text-slate-600">
                      {req.studentName} ({req.studentRollId}) — {req.purpose}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`Principal remarks for ${req.referenceNo}`}
                      type="text"
                      value={remarksMap[req.id] ?? ''}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Principal sanction remarks..."
                      className="bms-input min-w-[200px] flex-1 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleEndorse(req.id, 'approve')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Sanction</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleEndorse(req.id, 'return')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Return</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Official Principal Circular Broadcast */}
        <form
          onSubmit={handleBroadcastCircular}
          className="bms-card space-y-4 rounded-2xl p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#85580A]">
            <Megaphone className="h-4 w-4" />
            <span>Campus-Wide Circular</span>
          </div>
          <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
            Broadcast Official Principal Notice
          </h2>
          <div>
            <label htmlFor="pr-circ-title" className="bms-label">
              Circular Subject *
            </label>
            <input
              id="pr-circ-title"
              type="text"
              required
              value={circularTitle}
              onChange={(e) => setCircularTitle(e.target.value)}
              placeholder="Autonomous SEE Schedule & Academic Calendar Notice"
              className="bms-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="pr-circ-body" className="bms-label">
              Official Directive *
            </label>
            <textarea
              id="pr-circ-body"
              rows={4}
              required
              value={circularBody}
              onChange={(e) => setCircularBody(e.target.value)}
              placeholder="Issued to all Heads of Department, Faculty, Administrative Wings, and Students..."
              className="bms-input mt-1"
            />
          </div>
          <button type="submit" disabled={circularBusy} className="bms-btn-primary w-full">
            {circularBusy ? 'Broadcasting...' : 'Publish Pinned Principal Circular'}
          </button>
        </form>
      </div>

      {/* Institutional Department Health Matrix */}
      <section className="bms-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE3] px-6 py-4">
          <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
            Department Health Matrix ({deptMatrix.length} Branches)
          </h2>
          <div className="flex gap-4 text-xs font-semibold text-[#0F274A]">
            <button type="button" onClick={() => onNavigate('issues')} className="hover:underline">
              Review Issues ({urgentIssues.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('suggestions')}
              className="hover:underline"
            >
              Suggestion Box ({suggestions.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF9F5] text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Block</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Faculty</th>
                <th className="px-5 py-3">Courses</th>
                <th className="px-5 py-3">Pending Docs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {deptMatrix.map(({ dept, students, faculty, courses: cCount, openDocs }) => (
                <tr key={dept.code} className="hover:bg-[#FAF9F5]">
                  <td className="px-5 py-3">
                    <span className="font-mono text-xs font-bold text-[#85580A]">{dept.code}</span>{' '}
                    <span className="font-semibold text-[#0A1931]">{dept.shortName}</span>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">{dept.blockLocation}</td>
                  <td className="px-5 py-3 font-mono text-xs tabular-nums">{students}</td>
                  <td className="px-5 py-3 font-mono text-xs tabular-nums">{faculty}</td>
                  <td className="px-5 py-3 font-mono text-xs tabular-nums">{cCount}</td>
                  <td className="px-5 py-3 font-mono text-xs tabular-nums">{openDocs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
