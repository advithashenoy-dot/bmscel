import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Users,
  XCircle,
} from 'lucide-react';
import campusBuildingImg from '../assets/images/bmsce_official_building.png';
import { getDepartmentInfo } from '../data/bmsceCatalog';
import { calculateCourseAttendance } from '../lib/campusRules';
import type {
  AttendanceRecord,
  CampusIssue,
  CampusUser,
  Course,
  CustomCampusDepartment,
  DocumentRequest,
  IssueStatus,
} from '../types/campus';
import { FeedbackBanner } from './ui/Primitives';

interface HodPortalViewProps {
  currentUser: CampusUser;
  courses: Course[];
  users: CampusUser[];
  attendance: AttendanceRecord[];
  documentRequests: DocumentRequest[];
  issues: CampusIssue[];
  customDepartments: CustomCampusDepartment[];
  onProcessDocument: (requestId: string, decision: 'approve' | 'return', remarks: string) => Promise<void>;
  onUpdateIssue: (issueId: string, status: IssueStatus, response: string) => Promise<void>;
  onNavigate: (nav: 'academic-gov' | 'teaching' | 'documents' | 'issues' | 'library') => void;
}

export function HodPortalView({
  currentUser,
  courses,
  users,
  attendance,
  documentRequests,
  issues,
  customDepartments,
  onProcessDocument,
  onUpdateIssue,
  onNavigate,
}: HodPortalViewProps) {
  const deptInfo = getDepartmentInfo(currentUser.department, customDepartments);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const deptCourses = useMemo(
    () => courses.filter((c) => c.department === currentUser.department),
    [courses, currentUser.department]
  );
  const deptStudents = useMemo(
    () => users.filter((u) => u.role === 'student' && u.department === currentUser.department),
    [users, currentUser.department]
  );
  const deptFaculty = useMemo(
    () =>
      users.filter(
        (u) =>
          ['faculty', 'proctor', 'hod'].includes(u.role) &&
          u.department === currentUser.department
      ),
    [users, currentUser.department]
  );

  const stage2Queue = useMemo(
    () =>
      documentRequests.filter(
        (req) => req.department === currentUser.department && req.currentStage === 'hod'
      ),
    [documentRequests, currentUser.department]
  );

  const deptIssues = useMemo(
    () =>
      issues.filter(
        (i) => i.department === currentUser.department && i.status !== 'resolved'
      ),
    [issues, currentUser.department]
  );

  const shortageAlerts = useMemo(() => {
    const alerts: Array<{ student: CampusUser; course: Course; percent: number }> = [];
    for (const stu of deptStudents) {
      for (const course of deptCourses) {
        const summary = calculateCourseAttendance(attendance, stu.id, course.id);
        if (summary.isShortage) {
          alerts.push({ student: stu, course, percent: summary.effectivePercent });
        }
      }
    }
    return alerts;
  }, [deptStudents, deptCourses, attendance]);

  const handleDecision = async (reqId: string, decision: 'approve' | 'return') => {
    const remarks =
      remarksMap[reqId]?.trim() ||
      (decision === 'approve'
        ? `Endorsed by HOD, Department of ${deptInfo.name}.`
        : 'Returned for departmental verification.');
    setBusyId(reqId);
    try {
      await onProcessDocument(reqId, decision, remarks);
      setFeedback(
        decision === 'approve'
          ? 'Application endorsed and forwarded to Principal.'
          : 'Application returned to student for revision.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Department Executive Banner */}
      <section className="bms-navy-panel relative overflow-hidden rounded-2xl p-6 text-white shadow-md sm:p-8">
        <img
          src={campusBuildingImg}
          alt={deptInfo.name}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#E4B64C]">
              <GraduationCap className="h-4 w-4" />
              <span>
                Head of Department Portal · {deptInfo.code} ({deptInfo.blockLocation})
              </span>
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-white sm:text-3xl">
              Department of {deptInfo.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Oversee {deptInfo.code} timetables, faculty allocations, student course choices,
              attendance shortage alerts, and Stage 2 HOD document approvals.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('academic-gov')}
              className="bms-btn-gold"
            >
              <CalendarClock className="h-4 w-4" />
              <span>Dept Timetables &amp; Enrollments</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('teaching')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Faculty Teaching Desk</span>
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

      {/* Dept KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Stage 2 Approvals</span>
            <FileCheck2 className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {stage2Queue.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Awaiting HOD sign-off</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Dept Students &amp; Faculty</span>
            <Users className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {deptStudents.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">{deptFaculty.length} faculty members</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Dept Courses</span>
            <BookOpen className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {deptCourses.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Active {deptInfo.code} curriculum</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Attendance &lt; 75%</span>
            <AlertTriangle className="h-4 w-4 text-[#85580A]" />
          </div>
          <div
            className={`mt-2.5 font-mono text-3xl font-bold tabular-nums ${
              shortageAlerts.length > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {shortageAlerts.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">{deptIssues.length} open student issues</div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Stage 2 HOD Approvals Queue */}
        <section className="bms-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Stage 2 HOD Document Endorsements ({stage2Queue.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Approve to forward to Principal or return with revision notes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-semibold text-[#0F274A] hover:underline"
            >
              Full Workflow
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#EFECE3]">
            {stage2Queue.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600">
                All {deptInfo.code} Stage 2 student applications are cleared.
              </p>
            ) : (
              stage2Queue.map((req) => (
                <div key={req.id} className="space-y-3 py-4">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#85580A]">
                      {req.referenceNo} · {req.targetAdminUnit} Office · {req.urgency}
                    </div>
                    <h3 className="font-semibold text-[#0A1931]">{req.documentType}</h3>
                    <p className="text-xs text-slate-600">
                      {req.studentName} ({req.studentRollId}) — {req.purpose}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`HOD remarks for ${req.referenceNo}`}
                      type="text"
                      value={remarksMap[req.id] ?? ''}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="HOD endorsement or return remarks..."
                      className="bms-input min-w-[200px] flex-1 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'approve')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, 'return')}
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

        {/* Dept Attendance Shortage & Open Issues */}
        <div className="space-y-5 lg:col-span-5">
          <section className="bms-card rounded-2xl p-6">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Attendance Shortage Monitor (&lt;75%)
            </h2>
            <div className="mt-3 divide-y divide-[#EFECE3]">
              {shortageAlerts.length === 0 ? (
                <p className="py-3 text-xs text-slate-600">
                  No {deptInfo.code} student courses are currently below 75% attendance.
                </p>
              ) : (
                shortageAlerts.slice(0, 6).map((item, idx) => (
                  <div key={`${item.student.id}-${item.course.id}-${idx}`} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#0A1931]">
                      <span>{item.student.name}</span>
                      <span className="font-mono text-red-700 tabular-nums">
                        {item.percent}%
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-600">
                      {item.student.rollOrStaffId} · {item.course.code}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bms-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Dept Student Issues ({deptIssues.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('issues')}
                className="text-xs font-semibold text-[#0F274A] hover:underline"
              >
                Open Helpdesk
              </button>
            </div>
            <div className="mt-3 divide-y divide-[#EFECE3]">
              {deptIssues.length === 0 ? (
                <p className="py-3 text-xs text-slate-600">No unresolved {deptInfo.code} tickets.</p>
              ) : (
                deptIssues.slice(0, 4).map((iss) => (
                  <div key={iss.id} className="py-2.5 text-xs">
                    <div className="font-semibold text-[#0A1931]">{iss.subject}</div>
                    <div className="mt-0.5 text-slate-600">
                      {iss.studentName} · {iss.category}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIssue(
                          iss.id,
                          'resolved',
                          `Reviewed and resolved by ${currentUser.department} HOD.`
                        )
                      }
                      className="mt-1.5 font-semibold text-emerald-700 hover:underline"
                    >
                      Mark Resolved
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
