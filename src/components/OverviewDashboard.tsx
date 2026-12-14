import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Library,
  LifeBuoy,
  Lightbulb,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  getDepartmentInfo,
  getDepartmentName,
  isStaffRole,
  ROLE_META,
} from '../data/bmsceCatalog';
import {
  calculateCgpa,
  calculateCourseAttendance,
  canActorProcessDocument,
  getRegisteredCoursesForStudent,
  getStageLabel,
  isLibraryDepartmentUser,
} from '../lib/campusRules';
import heroCampusImg from '../assets/images/bmsce_official_building1.png';
import { EmptyState, RadialGauge } from './ui/CampusVisuals';
import type { CampusState, CampusUser } from '../types/campus';

export type NavSection =
  | 'access-manager'
  | 'overview'
  | 'library-faculty'
  | 'academic-gov'
  | 'teaching'
  | 'hod-desk'
  | 'principal-desk'
  | 'admin-desk'
  | 'academics'
  | 'timetable'
  | 'events'
  | 'documents'
  | 'library'
  | 'reference'
  | 'calendar'
  | 'placement'
  | 'directory'
  | 'issues'
  | 'suggestions';

interface OverviewDashboardProps {
  currentUser: CampusUser;
  state: CampusState;
  onNavigate: (section: NavSection) => void;
  onOpenSettings: () => void;
}

export function OverviewDashboard({
  currentUser,
  state,
  onNavigate,
  onOpenSettings,
}: OverviewDashboardProps) {
  const deptInfo = getDepartmentInfo(currentUser.department, state.customDepartments);
  const isStudent = currentUser.role === 'student';
  const isManager = currentUser.role === 'website_manager';

  const myCourses = isStudent
    ? getRegisteredCoursesForStudent(state.courses, currentUser)
    : state.courses.filter((c) => c.department === currentUser.department);
  const myGrades = state.grades.filter((g) => g.studentId === currentUser.id);
  const myCgpa = calculateCgpa(myGrades, state.courses);
  const myPoints = state.activityLedger
    .filter((a) => a.studentId === currentUser.id)
    .reduce((sum, a) => sum + a.points, 0);
  const myActiveLoans = state.libraryLoans.filter(
    (l) => l.studentId === currentUser.id && l.status !== 'returned'
  );
  const myDocs = state.documentRequests.filter((d) => d.studentId === currentUser.id);

  const courseAttendances = myCourses.map((course) => ({
    course,
    summary: calculateCourseAttendance(state.attendance, currentUser.id, course.id),
  }));
  const shortageCourses = courseAttendances.filter((x) => x.summary.isShortage);
  const avgAttendance =
    courseAttendances.length > 0
      ? Number(
          (
            courseAttendances.reduce((acc, x) => acc + x.summary.effectivePercent, 0) /
            courseAttendances.length
          ).toFixed(1)
        )
      : 100;

  const actionableDocs = state.documentRequests.filter((req) =>
    canActorProcessDocument(req, currentUser)
  );
  const pendingEventConfirmations = state.registrations.filter(
    (r) => r.status === 'registered'
  );
  const departmentStudents = state.users.filter(
    (u) =>
      u.role === 'student' &&
      (currentUser.role === 'website_manager' ||
        currentUser.role === 'principal' ||
        currentUser.role === 'admin' ||
        currentUser.role === 'placement' ||
        u.department === currentUser.department)
  );

  const recentAnnouncements = state.announcements.slice(0, 4);
  const upcomingEvents = state.events.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Executive Royal Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0A1931] text-white shadow-lg">
        <img
          src={heroCampusImg}
          alt="BMSCE Basavanagudi Campus"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0F274A]/95 to-[#0F274A]/75" />

        <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-[#E4B64C]">
              <span>{ROLE_META[currentUser.role].label}</span>
              <span>·</span>
              <span>{currentUser.designation}</span>
              {currentUser.adminUnit && (
                <>
                  <span>·</span>
                  <span>{currentUser.adminUnit} Office</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Welcome back, {currentUser.name}
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {isStudent
                ? `${currentUser.rollOrStaffId} · ${getDepartmentName(currentUser.department, state.customDepartments)}${currentUser.passingYear ? ` · Class of ${currentUser.passingYear}` : ''} · Semester ${currentUser.semester ?? 5}${currentUser.section ? ` · Section ${currentUser.section}` : ''}`
                : `${currentUser.rollOrStaffId} · ${currentUser.role === 'admin' && currentUser.adminUnit ? `${currentUser.adminUnit} Department` : getDepartmentName(currentUser.department, state.customDepartments)} · ${deptInfo.blockLocation}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isManager ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('access-manager')}
                  className="bms-btn-gold shadow-sm"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Open Access Console ({state.authorizedAccounts.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <span>My Profile &amp; Preferences</span>
                </button>
              </>
            ) : isStudent ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="bms-btn-gold shadow-sm"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Apply For Documents</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('timetable')}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <CalendarRange className="h-4 w-4 text-[#E4B64C]" />
                  <span>Section Timetable</span>
                </button>
              </>
            ) : currentUser.role === 'placement' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('placement')}
                  className="bms-btn-gold shadow-sm"
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Manage Placement Drives ({state.placementDrives.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <span>My Profile &amp; Preferences</span>
                </button>
              </>
            ) : isLibraryDepartmentUser(currentUser) ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('library-faculty')}
                  className="bms-btn-gold shadow-sm"
                >
                  <Library className="h-4 w-4" />
                  <span>Open Central Library Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <BookOpen className="h-4 w-4 text-[#E4B64C]" />
                  <span>Browse Catalog ({state.libraryBooks.length})</span>
                </button>
              </>
            ) : currentUser.role === 'hod' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('hod-desk')}
                  className="bms-btn-gold shadow-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>HOD Governance Portal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('academic-gov')}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <span>Timetables &amp; Faculty</span>
                </button>
              </>
            ) : currentUser.role === 'principal' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('principal-desk')}
                  className="bms-btn-gold shadow-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Principal Command Center</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <span>Stage 3 Approvals ({actionableDocs.length})</span>
                </button>
              </>
            ) : currentUser.role === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-desk')}
                  className="bms-btn-gold shadow-sm"
                >
                  <Building2 className="h-4 w-4" />
                  <span>Open {currentUser.adminUnit ?? 'Admin'} Desk</span>
                </button>
                {(!currentUser.adminUnit || currentUser.adminUnit === 'Academic') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('academic-gov')}
                    className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <span>Academic Timetables &amp; Allocations</span>
                  </button>
                )}
              </>
            ) : currentUser.role === 'faculty' || currentUser.role === 'proctor' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('teaching')}
                  className="bms-btn-gold shadow-sm"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Open Teaching Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <FileCheck2 className="h-4 w-4 text-[#E4B64C]" />
                  <span>Review Approvals ({actionableDocs.length})</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="bms-btn-gold shadow-sm"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Review Approvals ({actionableDocs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <span>My Profile &amp; Preferences</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isStudent ? (
          <>
            <div className="bms-card flex items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="text-xs font-semibold text-slate-600">VTU Cumulative GPA</div>
                <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                  {myGrades.length > 0 ? myCgpa.toFixed(2) : '—'}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {myGrades.length > 0
                    ? `Across ${myGrades.length} graded course${myGrades.length === 1 ? '' : 's'}`
                    : 'No VTU marks recorded'}
                </div>
              </div>
              <RadialGauge
                value={myGrades.length > 0 ? myCgpa : 0}
                max={10}
                label={myGrades.length > 0 ? myCgpa.toFixed(1) : '—'}
                sublabel="/ 10"
                tone="navy"
              />
            </div>

            <div className="bms-card flex items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="text-xs font-semibold text-slate-600">Effective Attendance</div>
                <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                  {courseAttendances.length > 0 ? `${avgAttendance}%` : '—'}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600">
                  {shortageCourses.length > 0 ? (
                    <>
                      <ShieldAlert className="h-3.5 w-3.5 text-red-700" />
                      <span className="font-semibold text-red-700">
                        {shortageCourses.length} below 75%
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Includes event duty</span>
                    </>
                  )}
                </div>
              </div>
              <RadialGauge
                value={courseAttendances.length > 0 ? avgAttendance : 0}
                max={100}
                label={courseAttendances.length > 0 ? `${Math.round(avgAttendance)}%` : '—'}
                sublabel="75% min"
                tone={shortageCourses.length > 0 ? 'crimson' : 'emerald'}
              />
            </div>

            <div className="bms-card flex items-center justify-between gap-4 rounded-2xl p-5">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-600">AICTE Activity Points</div>
                <div className="mt-2 flex items-baseline gap-1.5 font-mono">
                  <span className="text-3xl font-bold text-[#0A1931] tabular-nums">{myPoints}</span>
                  <span className="text-sm text-slate-600 tabular-nums">
                    / {currentUser.activityPointsTarget}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                  <div
                    className="h-full rounded-full bg-[#85580A]"
                    style={{
                      width: `${Math.min(100, (myPoints / Math.max(1, currentUser.activityPointsTarget)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FCF6E8] text-[#85580A]">
                <Award className="h-5 w-5" />
              </div>
            </div>

            <div className="bms-card flex items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="text-xs font-semibold text-slate-600">Active Loans &amp; Docs</div>
                <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                  {myActiveLoans.length} / {myDocs.length}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Library books · Doc requests
                </div>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F274A]/8 text-[#0F274A]">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="bms-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Document Action Queue</span>
                <FileCheck2 className="h-4 w-4 text-[#85580A]" />
              </div>
              <div className="mt-3 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                {actionableDocs.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Awaiting your {ROLE_META[currentUser.role].label} approval stage
              </div>
            </div>

            <div className="bms-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Event Confirmations</span>
                <CalendarDays className="h-4 w-4 text-emerald-700" />
              </div>
              <div className="mt-3 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                {pendingEventConfirmations.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Registrations ready for attendance confirmation
              </div>
            </div>

            <div className="bms-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Registered Students</span>
                <Users className="h-4 w-4 text-[#0F274A]" />
              </div>
              <div className="mt-3 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                {departmentStudents.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Active in your BMSCE role scope ({state.courses.length} courses)
              </div>
            </div>

            <div className="bms-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Campus Drives &amp; Notes</span>
                <Briefcase className="h-4 w-4 text-[#0F274A]" />
              </div>
              <div className="mt-3 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
                {state.placementDrives.length} / {state.referenceNotes.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Placement drives · Senior notes uploaded
              </div>
            </div>
          </>
        )}
      </section>

      {/* Main Split Workspace Grid — Single-Level Cards + Hairline Dividers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {isStudent ? (
            <section className="bms-card rounded-2xl p-6">
              <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                    Registered Course Attendance Standing
                  </h2>
                  <p className="text-xs text-slate-600">
                    {currentUser.department} · Regular classes plus organizer-confirmed compensatory
                    duty
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('academics')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F274A] hover:text-[#85580A]"
                >
                  <span>Full Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {courseAttendances.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={<GraduationCap className="h-6 w-6" />}
                    title={`No courses assigned in ${currentUser.department}`}
                    description="Once Academic Administration assigns courses to your branch and section, your attendance and marks will surface here."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE3]">
                  {courseAttendances.slice(0, 5).map(({ course, summary }) => (
                    <div key={course.id} className="py-4 first:pt-4 last:pb-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-[#85580A]">
                            {course.code} · {course.credits} Credits
                          </div>
                          <div className="truncate text-sm font-semibold text-[#0A1931]">
                            {course.title}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <div
                            className={`text-base font-bold tabular-nums ${
                              summary.isShortage ? 'text-red-700' : 'text-emerald-800'
                            }`}
                          >
                            {summary.totalSessions > 0 ? `${summary.effectivePercent}%` : 'No logs'}
                          </div>
                          <div className="text-xs text-slate-600 tabular-nums">
                            {summary.presentCount}P + {summary.compensatoryCount}C /{' '}
                            {summary.totalSessions}
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                        <div
                          className={`h-full rounded-full ${
                            summary.isShortage ? 'bg-red-700' : 'bg-[#0F274A]'
                          }`}
                          style={{ width: `${Math.min(100, summary.effectivePercent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section className="bms-card rounded-2xl p-6">
              <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                    Pending Document Approval Queue
                  </h2>
                  <p className="text-xs text-slate-600">
                    Requests currently routed to your institutional authority
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F274A] hover:text-[#85580A]"
                >
                  <span>Open Desk</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {actionableDocs.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={<FileCheck2 className="h-6 w-6" />}
                    title="Queue Clear"
                    description="No document requests are waiting at your stage. Newly routed student requests will appear here automatically."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE3]">
                  {actionableDocs.slice(0, 5).map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-1 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold text-[#85580A]">
                          {req.referenceNo} · {req.studentRollId} ({req.department})
                        </div>
                        <div className="truncate text-sm font-semibold text-[#0A1931]">
                          {req.documentType} — {req.studentName}
                        </div>
                        <div className="text-xs text-slate-600">
                          {getStageLabel(req.currentStage, req.targetAdminUnit)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('documents')}
                        className="bms-btn-primary shrink-0 px-4 py-2 text-xs"
                      >
                        Process
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Upcoming Events */}
          <section className="bms-card rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Upcoming BMSCE Events &amp; Fests
                </h2>
                <p className="text-xs text-slate-600">
                  Phase Shift, Utsav, department symposiums, and activity-point sessions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F274A] hover:text-[#85580A]"
              >
                <span>All Events</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<CalendarDays className="h-6 w-6" />}
                  title="No upcoming events published"
                  description="Check back soon for Phase Shift, Utsav, or department workshop announcements."
                  action={
                    isStaffRole(currentUser.role) ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('events')}
                        className="bms-btn-primary text-xs"
                      >
                        Publish First Event
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE3]">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#85580A]">
                        {ev.category} · +{ev.activityPoints} pts
                      </div>
                      <div className="truncate text-sm font-semibold text-[#0A1931]">{ev.title}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-600">
                        {ev.date} ({ev.day}) · {ev.venue}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('events')}
                      className="bms-btn-secondary shrink-0 px-3.5 py-2 text-xs"
                    >
                      View Event
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-5">
          <section className="bms-card rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#85580A]" />
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Official BMSCE Notices
                </h2>
              </div>
              {!isStudent && (
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="text-xs font-semibold text-[#0F274A] hover:text-[#85580A]"
                >
                  Notice Board &rarr;
                </button>
              )}
            </div>

            {recentAnnouncements.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<Megaphone className="h-6 w-6" />}
                  title="No circulars published"
                  description="Authorized faculty and administrative offices can publish pinned circulars from Calendar & Notices."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE3]">
                {recentAnnouncements.map((notice) => (
                  <div key={notice.id} className="py-4 first:pt-4 last:pb-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#85580A]">
                        {notice.category} · {notice.scopeDepartment}
                      </span>
                      <span className="font-mono text-slate-600">
                        {notice.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0A1931]">{notice.title}</div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {notice.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {isStudent && (
            <section className="bms-card rounded-2xl p-6">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Student Support &amp; Voice
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Direct access to your issue desk and anonymous suggestion box
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onNavigate('issues')}
                  className="flex min-h-[56px] items-center justify-between rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-4 py-3 text-left transition hover:border-[#0F274A]"
                >
                  <div className="flex items-center gap-2.5">
                    <LifeBuoy className="h-4 w-4 text-[#85580A]" />
                    <div>
                      <div className="text-xs font-bold text-[#0A1931]">Raise an Issue</div>
                      <div className="text-xs text-slate-600">
                        {state.issues.filter((i) => i.studentId === currentUser.id).length} ticket(s)
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-600" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('suggestions')}
                  className="flex min-h-[56px] items-center justify-between rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-4 py-3 text-left transition hover:border-[#0F274A]"
                >
                  <div className="flex items-center gap-2.5">
                    <Lightbulb className="h-4 w-4 text-[#85580A]" />
                    <div>
                      <div className="text-xs font-bold text-[#0A1931]">Suggestion Box</div>
                      <div className="text-xs text-slate-600">100% Anonymous</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-600" />
                </button>
              </div>
            </section>
          )}

          <section className="bms-navy-panel rounded-2xl p-6 text-white">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E4B64C]">
              <Building2 className="h-4 w-4" />
              <span>Department Profile</span>
            </div>
            <h3 className="mt-2 font-editorial text-xl font-semibold text-white">
              {deptInfo.name}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{deptInfo.summary}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-xs">
              <div>
                <dt className="text-slate-300">Campus Block</dt>
                <dd className="mt-0.5 font-semibold text-white">{deptInfo.blockLocation}</dd>
              </div>
              <div>
                <dt className="text-slate-300">Program &amp; Est.</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#E4B64C]">
                  {deptInfo.degree} · Est. {deptInfo.established}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onNavigate(isStudent ? 'timetable' : 'directory')}
              className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-white/12 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              {isStudent ? (
                <>
                  <CalendarRange className="h-4 w-4 text-[#E4B64C]" />
                  <span>Open Section Timetable</span>
                </>
              ) : (
                <>
                  <Users className="h-4 w-4 text-[#E4B64C]" />
                  <span>Open BMSCE Member Directory ({state.users.length})</span>
                </>
              )}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
