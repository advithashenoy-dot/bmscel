import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  calculateCgpa,
  calculateCourseAttendance,
  calculateGradeTotal,
  getRegisteredCoursesForStudent,
  scoreToGrade,
} from '../lib/campusRules';
import { EmptyState, RadialGauge } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { PageBanner, SegmentedTabs } from './ui/Primitives';
import type {
  AttendanceStatus,
  CampusState,
  CampusUser,
  ReferenceNote,
} from '../types/campus';

interface StudentCoursesViewProps {
  currentUser: CampusUser;
  state: CampusState;
}

type CourseDetailTab = 'attendance' | 'scores' | 'resources';

export function StudentCoursesView({ currentUser, state }: StudentCoursesViewProps) {
  const registeredCourses = useMemo(
    () => getRegisteredCoursesForStudent(state.courses, currentUser),
    [state.courses, currentUser]
  );

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    registeredCourses[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<CourseDetailTab>('attendance');
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceStatus | 'all'>('all');
  const [readingNote, setReadingNote] = useState<ReferenceNote | null>(null);

  const activeCourse =
    registeredCourses.find((c) => c.id === selectedCourseId) ?? registeredCourses[0] ?? null;

  const myGrades = useMemo(
    () => state.grades.filter((g) => g.studentId === currentUser.id),
    [state.grades, currentUser.id]
  );

  const myCgpa = useMemo(
    () => calculateCgpa(myGrades, state.courses),
    [myGrades, state.courses]
  );

  const overallAttendance = useMemo(() => {
    if (registeredCourses.length === 0) return null;
    const summaries = registeredCourses.map((c) =>
      calculateCourseAttendance(state.attendance, currentUser.id, c.id)
    );
    const withLogs = summaries.filter((s) => s.totalSessions > 0);
    if (withLogs.length === 0) return null;
    const avg = withLogs.reduce((acc, s) => acc + s.effectivePercent, 0) / withLogs.length;
    return Number(avg.toFixed(1));
  }, [registeredCourses, state.attendance, currentUser.id]);

  const activeAttendanceSummary = activeCourse
    ? calculateCourseAttendance(state.attendance, currentUser.id, activeCourse.id)
    : null;

  const activeAttendanceRecords = useMemo(() => {
    if (!activeCourse) return [];
    return state.attendance
      .filter((a) => a.studentId === currentUser.id && a.courseId === activeCourse.id)
      .filter((a) => attendanceFilter === 'all' || a.status === attendanceFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.attendance, currentUser.id, activeCourse, attendanceFilter]);

  const activeGrade = activeCourse
    ? myGrades.find((g) => g.courseId === activeCourse.id) ?? null
    : null;

  const activeResources = useMemo(() => {
    if (!activeCourse) return [];
    const codeUpper = activeCourse.code.trim().toUpperCase();
    const stuSec = currentUser.section?.trim().toUpperCase() || '';
    return state.referenceNotes.filter((n) => {
      const courseMatch =
        n.courseId === activeCourse.id || n.courseCode.trim().toUpperCase() === codeUpper;
      if (!courseMatch) return false;
      const nSec = n.section?.trim().toUpperCase() || '';
      return !nSec || nSec === 'ALL' || !stuSec || nSec === stuSec;
    });
  }, [state.referenceNotes, activeCourse, currentUser.section]);

  const activeExtraClasses = useMemo(() => {
    if (!activeCourse) return [];
    const stuSec = currentUser.section?.trim().toUpperCase() || '';
    return state.extraClasses.filter((ex) => {
      if (ex.status === 'cancelled') return false;
      if (ex.courseId !== activeCourse.id) return false;
      const exSec = ex.section?.trim().toUpperCase() || 'ALL';
      return exSec === 'ALL' || !stuSec || exSec === stuSec;
    });
  }, [state.extraClasses, activeCourse, currentUser.section]);

  const activeTestAssessments = useMemo(() => {
    if (!activeCourse) return [];
    const stuSec = currentUser.section?.trim().toUpperCase() || '';
    const logs = state.testLogs.filter((tl) => {
      if (tl.courseId !== activeCourse.id) return false;
      const tlSec = tl.section?.trim().toUpperCase() || 'ALL';
      return tlSec === 'ALL' || !stuSec || tlSec === stuSec;
    });
    return logs.map((log) => ({
      log,
      score:
        state.testScores.find(
          (ts) => ts.testLogId === log.id && ts.studentId === currentUser.id
        ) ?? null,
    }));
  }, [state.testLogs, state.testScores, activeCourse, currentUser.id, currentUser.section]);

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="View-Only Registered Academic Record"
        title="My Registered Courses"
        description={`${currentUser.department} · Semester ${currentUser.semester ?? 5}${currentUser.section ? ` · Section ${currentUser.section}` : ''} — Inspect attendance percentages, date & session logs, VTU test scores with faculty remarks, and course study resources.`}
        actions={
          <div className="flex items-center gap-5 rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-4 py-2.5 text-xs">
            <div>
              <div className="text-slate-600">Courses</div>
              <div className="font-mono text-base font-bold text-[#0A1931] tabular-nums">
                {registeredCourses.length}
              </div>
            </div>
            <div className="h-7 w-px bg-[#E4DFD3]" />
            <div>
              <div className="text-slate-600">Avg. Attendance</div>
              <div
                className={`font-mono text-base font-bold tabular-nums ${
                  overallAttendance !== null && overallAttendance < 75
                    ? 'text-red-700'
                    : 'text-emerald-800'
                }`}
              >
                {overallAttendance !== null ? `${overallAttendance}%` : '—'}
              </div>
            </div>
            <div className="h-7 w-px bg-[#E4DFD3]" />
            <div>
              <div className="text-slate-600">VTU CGPA</div>
              <div className="font-mono text-base font-bold text-[#0F274A] tabular-nums">
                {myGrades.length > 0 ? myCgpa.toFixed(2) : '—'}
              </div>
            </div>
          </div>
        }
      />

      {registeredCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck className="h-6 w-6" />}
          title="No registered courses published for your semester & section yet"
          description={`Once your BMSCE ${currentUser.department} faculty publish courses for Semester ${currentUser.semester ?? 5}${currentUser.section ? ` (Section ${currentUser.section})` : ''}, your attendance logs, test scores, remarks, and course resources will appear here automatically.`}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Rail */}
          <div className="space-y-3 lg:col-span-4">
            <div className="text-xs font-bold tracking-wide text-slate-600">
              Registered Courses ({registeredCourses.length})
            </div>
            <div className="divide-y divide-[#EFECE3] overflow-hidden rounded-2xl border border-[#E4DFD3] bg-white">
              {registeredCourses.map((course) => {
                const isSelected = activeCourse?.id === course.id;
                const att = calculateCourseAttendance(state.attendance, currentUser.id, course.id);
                const grd = myGrades.find((g) => g.courseId === course.id);
                const total = grd ? calculateGradeTotal(grd) : null;
                const letter = total !== null ? scoreToGrade(total).letter : null;

                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`w-full p-4 text-left transition ${
                      isSelected
                        ? 'bg-[#0F274A] text-white'
                        : 'bg-white text-[#0A1931] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono font-bold ${
                          isSelected ? 'text-[#E4B64C]' : 'text-[#85580A]'
                        }`}
                      >
                        {course.code}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          att.totalSessions === 0
                            ? isSelected
                              ? 'text-slate-300'
                              : 'text-slate-500'
                            : att.isShortage
                              ? isSelected
                                ? 'text-red-300'
                                : 'text-red-700'
                              : isSelected
                                ? 'text-emerald-300'
                                : 'text-emerald-800'
                        }`}
                      >
                        {att.totalSessions > 0 ? `${att.effectivePercent}%` : 'No logs'}
                      </span>
                    </div>

                    <div className="mt-1.5 text-sm font-semibold leading-snug">{course.title}</div>
                    <div
                      className={`mt-1 flex items-center justify-between text-xs ${
                        isSelected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      <span className="truncate">{course.facultyName}</span>
                      <span className="shrink-0 font-mono">
                        {course.credits} Cr{letter ? ` · ${letter}` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detail Workspace */}
          {activeCourse && activeAttendanceSummary && (
            <div className="space-y-5 lg:col-span-8">
              <div className="bms-card rounded-2xl p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold text-[#85580A]">
                      <span>{activeCourse.code}</span>
                      <span>·</span>
                      <span>Semester {activeCourse.semester}</span>
                      {activeCourse.section && (
                        <>
                          <span>·</span>
                          <span>
                            {activeCourse.section === 'ALL'
                              ? 'All Sections'
                              : `Section ${activeCourse.section}`}
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span>{activeCourse.credits} Credits</span>
                    </div>
                    <h2 className="mt-1 font-editorial text-xl font-semibold text-[#0A1931] sm:text-2xl">
                      {activeCourse.title}
                    </h2>
                    <div className="mt-1 text-xs text-slate-600">
                      Course Faculty:{' '}
                      <strong className="text-[#0A1931]">{activeCourse.facultyName}</strong>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Eye className="h-3.5 w-3.5 text-[#85580A]" />
                    <Lock className="h-3 w-3 text-slate-500" />
                    <span>Read-Only Student View</span>
                  </span>
                </div>

                {(activeCourse.schedule.length > 0 || activeExtraClasses.length > 0) && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EFECE3] pt-3 text-xs text-slate-700">
                    <CalendarClock className="h-4 w-4 shrink-0 text-[#85580A]" />
                    {activeCourse.schedule.map((slot, idx) => (
                      <span key={idx} className="font-mono text-[#0F274A]">
                        {slot.day} {String(slot.startHour).padStart(2, '0')}:00–
                        {String(slot.endHour).padStart(2, '0')}:00 ({slot.room})
                      </span>
                    ))}
                    {activeExtraClasses.map((ex) => (
                      <span key={ex.id} className="font-mono font-semibold text-[#85580A]">
                        Extra {ex.date} {String(ex.startHour).padStart(2, '0')}:00–
                        {String(ex.endHour).padStart(2, '0')}:00 · {ex.room}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5">
                  <SegmentedTabs<CourseDetailTab>
                    ariaLabel="Course details sections"
                    value={activeTab}
                    onChange={setActiveTab}
                    items={[
                      {
                        id: 'attendance',
                        label: 'Attendance',
                        count: activeAttendanceSummary.totalSessions,
                        icon: <ClipboardList className="h-3.5 w-3.5" />,
                      },
                      {
                        id: 'scores',
                        label: 'Scores & Remarks',
                        icon: <GraduationCap className="h-3.5 w-3.5" />,
                      },
                      {
                        id: 'resources',
                        label: 'Resources',
                        count: activeResources.length,
                        icon: <BookMarked className="h-3.5 w-3.5" />,
                      },
                    ]}
                  />
                </div>
              </div>

              {activeTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="bms-card rounded-2xl p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <RadialGauge
                          value={
                            activeAttendanceSummary.totalSessions > 0
                              ? activeAttendanceSummary.effectivePercent
                              : 0
                          }
                          max={100}
                          size={72}
                          label={
                            activeAttendanceSummary.totalSessions > 0
                              ? `${Math.round(activeAttendanceSummary.effectivePercent)}%`
                              : '—'
                          }
                          tone={activeAttendanceSummary.isShortage ? 'crimson' : 'emerald'}
                        />
                        <div>
                          <div className="text-xs font-semibold text-slate-600">
                            Course Attendance Percentage
                          </div>
                          <div className="mt-1 flex items-baseline gap-2.5">
                            <span
                              className={`font-mono text-2xl font-bold tabular-nums ${
                                activeAttendanceSummary.isShortage
                                  ? 'text-red-700'
                                  : 'text-emerald-800'
                              }`}
                            >
                              {activeAttendanceSummary.totalSessions > 0
                                ? `${activeAttendanceSummary.effectivePercent}%`
                                : 'No sessions logged'}
                            </span>
                            {activeAttendanceSummary.totalSessions > 0 && (
                              <span className="text-xs text-slate-600">
                                ({activeAttendanceSummary.effectivePresent} of{' '}
                                {activeAttendanceSummary.totalSessions} sessions)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <dl className="flex items-center gap-5 border-t border-[#EFECE3] pt-3 text-center font-mono text-xs sm:border-t-0 sm:pt-0">
                        <div>
                          <dt className="font-sans text-slate-600">Present</dt>
                          <dd className="mt-0.5 text-lg font-bold text-emerald-800 tabular-nums">
                            {activeAttendanceSummary.presentCount}
                          </dd>
                        </div>
                        <div className="h-8 w-px bg-[#EFECE3]" />
                        <div>
                          <dt className="font-sans text-slate-600">Event Duty</dt>
                          <dd className="mt-0.5 text-lg font-bold text-[#85580A] tabular-nums">
                            {activeAttendanceSummary.compensatoryCount}
                          </dd>
                        </div>
                        <div className="h-8 w-px bg-[#EFECE3]" />
                        <div>
                          <dt className="font-sans text-slate-600">Absent</dt>
                          <dd className="mt-0.5 text-lg font-bold text-red-700 tabular-nums">
                            {activeAttendanceSummary.absentCount}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {activeAttendanceSummary.isShortage && (
                      <div
                        role="alert"
                        className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900"
                      >
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>
                          Attendance is below the mandatory 75% VTU eligibility threshold.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="bms-card overflow-hidden rounded-2xl">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-5 py-4">
                      <h3 className="font-editorial text-base font-semibold text-[#0A1931]">
                        Date &amp; Session Attendance Records
                      </h3>
                      <SegmentedTabs<AttendanceStatus | 'all'>
                        ariaLabel="Filter attendance log by status"
                        value={attendanceFilter}
                        onChange={setAttendanceFilter}
                        items={[
                          { id: 'all', label: 'All' },
                          { id: 'present', label: 'Present' },
                          { id: 'absent', label: 'Absent' },
                          { id: 'compensatory', label: 'Compensatory' },
                        ]}
                      />
                    </div>

                    {activeAttendanceRecords.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-600">
                        No class attendance sessions recorded under this filter yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FAF9F5] text-slate-600">
                            <tr>
                              <th className="px-5 py-3 font-semibold">Date &amp; Day</th>
                              <th className="px-5 py-3 font-semibold">Session / Time Slot</th>
                              <th className="px-5 py-3 font-semibold">Status</th>
                              <th className="px-5 py-3 font-semibold">Recorded By</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFECE3]">
                            {activeAttendanceRecords.map((rec) => (
                              <tr key={rec.id} className="hover:bg-[#FAF9F5]">
                                <td className="px-5 py-3 font-mono font-semibold text-[#0A1931]">
                                  {rec.date} <span className="text-slate-600">({rec.day})</span>
                                </td>
                                <td className="px-5 py-3 font-mono text-slate-700">
                                  {rec.slotLabel}
                                  {rec.eventTitle && (
                                    <div className="font-sans text-xs text-[#85580A]">
                                      Event: {rec.eventTitle}
                                    </div>
                                  )}
                                </td>
                                <td className="px-5 py-3">
                                  {rec.status === 'present' && (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Present
                                    </span>
                                  )}
                                  {rec.status === 'absent' && (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                                      <XCircle className="h-3.5 w-3.5" />
                                      Absent
                                    </span>
                                  )}
                                  {rec.status === 'compensatory' && (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#85580A]">
                                      <Sparkles className="h-3.5 w-3.5" />
                                      Compensatory
                                    </span>
                                  )}
                                </td>
                                <td className="px-5 py-3 text-slate-600">{rec.markedBy}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'scores' && (
                <div className="space-y-4">
                  {activeTestAssessments.length > 0 && (
                    <section className="bms-card rounded-2xl p-6">
                      <h3 className="font-editorial text-lg font-semibold text-[#0A1931]">
                        Individual Test Assessments ({activeTestAssessments.length})
                      </h3>
                      <div className="mt-4 divide-y divide-[#EFECE3]">
                        {activeTestAssessments.map(({ log, score }) => (
                          <div key={log.id} className="py-4 first:pt-2 last:pb-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="font-mono text-xs font-semibold text-[#85580A]">
                                  {log.testType} · {log.date}
                                </div>
                                <div className="mt-0.5 text-sm font-semibold text-[#0A1931]">
                                  {log.title}
                                </div>
                                <div className="text-xs text-slate-600">
                                  Syllabus: {log.syllabusUnits} · By {log.createdByName}
                                </div>
                              </div>
                              <div className="text-right font-mono">
                                {score ? (
                                  <div className="text-lg font-bold text-[#0F274A] tabular-nums">
                                    {score.marksObtained}
                                    <span className="text-xs font-normal text-slate-600">
                                      {' '}
                                      / {log.maxMarks}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs font-semibold text-slate-600">
                                    Evaluation Pending
                                  </span>
                                )}
                              </div>
                            </div>
                            {score?.remarks && (
                              <div className="mt-2 rounded-lg bg-[#FCF6E8] px-3 py-2 text-xs text-[#0A1931]">
                                <span className="font-semibold text-[#85580A]">Remark: </span>
                                {score.remarks}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="bms-card rounded-2xl p-6">
                    <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
                      <h3 className="font-editorial text-lg font-semibold text-[#0A1931]">
                        VTU Overall CIE, AAT &amp; SEE Summary
                      </h3>
                      {activeGrade && (
                        <span className="font-mono text-xs text-slate-600">
                          Updated {activeGrade.updatedAt.slice(0, 10)}
                        </span>
                      )}
                    </div>

                    {!activeGrade ? (
                      <div className="mt-4">
                        <EmptyState
                          icon={<GraduationCap className="h-6 w-6" />}
                          title="Consolidated marks pending"
                          description={
                            activeTestAssessments.length > 0
                              ? `Consolidated VTU CIE/AAT/SEE summary for ${activeCourse.code} will appear once finalized by your course faculty.`
                              : `No CIE, AAT, or SEE test scores have been posted for ${activeCourse.code} yet.`
                          }
                        />
                      </div>
                    ) : (
                      (() => {
                        const total = calculateGradeTotal(activeGrade);
                        const { letter, points } = scoreToGrade(total);
                        return (
                          <div className="mt-5 space-y-5">
                            <dl className="grid grid-cols-2 divide-y divide-[#EFECE3] overflow-hidden rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                              <div className="p-4">
                                <dt className="text-xs font-semibold text-slate-600">
                                  CIE Internal Tests
                                </dt>
                                <dd className="mt-1 font-mono text-2xl font-bold text-[#0A1931] tabular-nums">
                                  {activeGrade.internalMarks}
                                  <span className="text-sm font-normal text-slate-600"> / 30</span>
                                </dd>
                              </div>
                              <div className="p-4">
                                <dt className="text-xs font-semibold text-slate-600">AAT / Lab</dt>
                                <dd className="mt-1 font-mono text-2xl font-bold text-[#0A1931] tabular-nums">
                                  {activeGrade.assignmentMarks}
                                  <span className="text-sm font-normal text-slate-600"> / 20</span>
                                </dd>
                              </div>
                              <div className="p-4">
                                <dt className="text-xs font-semibold text-slate-600">
                                  SEE Semester Exam
                                </dt>
                                <dd className="mt-1 font-mono text-2xl font-bold text-[#0A1931] tabular-nums">
                                  {activeGrade.examMarks}
                                  <span className="text-sm font-normal text-slate-600"> / 50</span>
                                </dd>
                              </div>
                              <div className="bg-[#0F274A] p-4 text-white">
                                <dt className="text-xs font-semibold text-[#E4B64C]">
                                  Total · VTU Grade
                                </dt>
                                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums">
                                  {total}{' '}
                                  <span className="text-base text-[#E4B64C]">
                                    ({letter} · {points} GP)
                                  </span>
                                </dd>
                              </div>
                            </dl>

                            <div className="rounded-xl border border-[#D5C397] bg-[#FCF6E8] p-4">
                              <div className="flex items-center gap-2 text-xs font-bold text-[#85580A]">
                                <MessageSquareText className="h-4 w-4" />
                                <span>Faculty Remarks ({activeGrade.updatedBy})</span>
                              </div>
                              <p className="mt-1.5 text-sm leading-relaxed text-[#0A1931]">
                                {activeGrade.remarks?.trim()
                                  ? activeGrade.remarks
                                  : 'No written remarks posted by faculty for this evaluation cycle yet.'}
                              </p>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </section>
                </div>
              )}

              {activeTab === 'resources' && (
                <section className="bms-card rounded-2xl p-6">
                  <div className="border-b border-[#EFECE3] pb-4">
                    <h3 className="font-editorial text-lg font-semibold text-[#0A1931]">
                      Course Study Resources &amp; Reference Materials
                    </h3>
                    <p className="text-xs text-slate-600">
                      Verified notes, lecture slides, lab manuals, and VTU past papers for{' '}
                      {activeCourse.code}
                    </p>
                  </div>

                  {activeResources.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState
                        icon={<BookMarked className="h-6 w-6" />}
                        title={`No materials posted for ${activeCourse.code}`}
                        description="Course faculty and academic contributors publish syllabus notes and past papers for this subject code."
                      />
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EFECE3]">
                      {activeResources.map((note) => (
                        <div key={note.id} className="py-4 first:pt-4 last:pb-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#85580A]">{note.resourceType}</span>
                            {note.verifiedByFaculty && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Faculty Verified
                              </span>
                            )}
                          </div>
                          <h4 className="mt-1 font-editorial text-base font-semibold text-[#0A1931]">
                            {note.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {note.summary}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <span className="text-slate-600">
                              By {note.contributorName} ({note.contributorRole}) · {note.pageCount}{' '}
                              pages
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setReadingNote(note)}
                                className="bms-btn-primary min-h-[36px] px-3.5 py-1.5 text-xs"
                              >
                                <FileText className="h-3.5 w-3.5 text-[#E4B64C]" />
                                <span>Open Notes</span>
                              </button>
                              {note.externalUrl && (
                                <a
                                  href={note.externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="bms-btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>Link</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(readingNote)}
        onClose={() => setReadingNote(null)}
        eyebrow={readingNote ? `${readingNote.courseCode} · ${readingNote.resourceType}` : undefined}
        title={readingNote?.title ?? ''}
        maxWidthClass="max-w-2xl"
      >
        {readingNote && (
          <div className="space-y-4 p-6">
            <div className="text-xs text-slate-600">
              Contributed by <strong className="text-[#0A1931]">{readingNote.contributorName}</strong>{' '}
              ({readingNote.contributorRole} · {readingNote.contributorBatch}) · Uploaded{' '}
              {readingNote.uploadedAt}
            </div>
            {readingNote.keyTopics.length > 0 && (
              <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-3 text-xs text-[#0F274A]">
                <span className="font-semibold">Topics Covered: </span>
                {readingNote.keyTopics.join(' · ')}
              </div>
            )}
            <div className="whitespace-pre-wrap rounded-xl border border-[#E4DFD3] bg-white p-4 text-sm leading-relaxed text-slate-800">
              {readingNote.contentNotes}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
