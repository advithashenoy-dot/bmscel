import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Plus,
  Sparkles,
} from 'lucide-react';
import { getDepartmentInfo, isStaffRole, mergeAcademicDepartments } from '../data/bmsceCatalog';
import {
  calculateCgpa,
  calculateCourseAttendance,
  calculateGradeTotal,
  scoreToGrade,
} from '../lib/campusRules';
import { StudentCoursesView } from './StudentCoursesView';
import type {
  AttendanceRecord,
  AttendanceStatus,
  CampusState,
  CampusUser,
  Course,
  DepartmentCode,
  GradeRecord,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { PageBanner } from './ui/Primitives';

interface AcademicsViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateCourse: (course: Omit<Course, 'id'>) => Promise<void>;
  onSaveGrade: (grade: {
    studentId: string;
    studentName: string;
    studentUsn: string;
    courseId: string;
    department: DepartmentCode;
    internalMarks: number;
    assignmentMarks: number;
    examMarks: number;
    remarks?: string;
  }) => Promise<void>;
  onMarkAttendance: (record: Omit<AttendanceRecord, 'id'>) => Promise<void>;
}

export function AcademicsView({
  currentUser,
  state,
  onCreateCourse,
  onSaveGrade,
  onMarkAttendance,
}: AcademicsViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [selectedDept, setSelectedDept] = useState<DepartmentCode | 'ALL'>(
    currentUser.role === 'principal' ||
      currentUser.role === 'admin' ||
      currentUser.role === 'website_manager'
      ? 'ALL'
      : currentUser.department
  );
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [busy, setBusy] = useState(false);

  // New Course form
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDept, setCourseDept] = useState<DepartmentCode>(currentUser.department);
  const [courseSem, setCourseSem] = useState(5);
  const [courseSection, setCourseSection] = useState('A');
  const [courseCredits, setCourseCredits] = useState(4);
  const [slotDay, setSlotDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>('Thu');
  const [slotStart, setSlotStart] = useState(10);
  const [slotEnd, setSlotEnd] = useState(12);
  const [slotRoom, setSlotRoom] = useState('PJB-302');

  // Grade form
  const registeredStudents = state.users.filter((u) => u.role === 'student');
  const [gradeStudentId, setGradeStudentId] = useState(registeredStudents[0]?.id ?? '');
  const [gradeCourseId, setGradeCourseId] = useState(state.courses[0]?.id ?? '');
  const [internalMarks, setInternalMarks] = useState(26);
  const [assignmentMarks, setAssignmentMarks] = useState(18);
  const [examMarks, setExamMarks] = useState(42);
  const [gradeRemarks, setGradeRemarks] = useState('');

  // Attendance form
  const [attStudentId, setAttStudentId] = useState(registeredStudents[0]?.id ?? '');
  const [attCourseId, setAttCourseId] = useState(state.courses[0]?.id ?? '');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attDay, setAttDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>('Thu');
  const [attSessionSlot, setAttSessionSlot] = useState('10:00–11:00');
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('present');

  // Strict view-only Registered Courses workspace for students
  if (!isStaff) {
    return <StudentCoursesView currentUser={currentUser} state={state} />;
  }

  const visibleCourses =
    selectedDept === 'ALL'
      ? state.courses
      : state.courses.filter((c) => c.department === selectedDept);

  const studentGrades = state.grades.filter(
    (g) => selectedDept === 'ALL' || g.department === selectedDept
  );

  const studentCgpa = calculateCgpa(
    state.grades.filter((g) => g.studentId === currentUser.id),
    state.courses
  );

  const compensatoryLogs = state.attendance.filter((a) => a.status === 'compensatory');

  const handleCreateCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode.trim() || !courseTitle.trim()) return;
    setBusy(true);
    try {
      await onCreateCourse({
        code: courseCode.trim().toUpperCase(),
        title: courseTitle.trim(),
        department: courseDept,
        majorGroup: getDepartmentInfo(courseDept, state.customDepartments).majorGroups[0],
        semester: courseSem,
        section: courseSection,
        credits: courseCredits,
        facultyId: currentUser.id,
        facultyName: currentUser.name,
        schedule: [
          {
            day: slotDay,
            startHour: slotStart,
            endHour: Math.max(slotStart + 1, slotEnd),
            room: slotRoom.trim() || 'PJB-101',
          },
        ],
      });
      setCourseCode('');
      setCourseTitle('');
      setShowCourseModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = registeredStudents.find((s) => s.id === gradeStudentId);
    const crs = state.courses.find((c) => c.id === gradeCourseId);
    if (!stu || !crs) return;
    setBusy(true);
    try {
      await onSaveGrade({
        studentId: stu.id,
        studentName: stu.name,
        studentUsn: stu.rollOrStaffId,
        courseId: crs.id,
        department: crs.department,
        internalMarks,
        assignmentMarks,
        examMarks,
        remarks: gradeRemarks.trim() || undefined,
      });
      setGradeRemarks('');
      setShowGradeModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const crs = state.courses.find((c) => c.id === attCourseId);
    if (!attStudentId || !crs) return;
    setBusy(true);
    try {
      const slotLabel = attSessionSlot.trim()
        ? `${attDay} ${attSessionSlot.trim()}`
        : `${attDay} 10:00–11:00`;
      await onMarkAttendance({
        studentId: attStudentId,
        courseId: crs.id,
        date: attDate,
        day: attDay,
        slotLabel,
        status: attStatus,
        markedBy: currentUser.name,
      });
      setShowAttendanceModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="VTU Autonomous Academic Ledger"
        title="Grades, Timetable & Compensatory Attendance"
        description="Track CIE (30) + AAT (20) + SEE (50) VTU marks, 10-point CGPA, and regular vs. event-duty compensatory attendance."
        actions={
          isStaff ? (
            <>
              <button
                type="button"
                onClick={() => setShowCourseModal(true)}
                className="bms-btn-primary"
              >
                <Plus className="h-3.5 w-3.5 text-[#E4B64C]" />
                <span>Add Course</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!gradeStudentId && registeredStudents[0]) {
                    setGradeStudentId(registeredStudents[0].id);
                  }
                  if (!gradeCourseId && state.courses[0]) setGradeCourseId(state.courses[0].id);
                  setShowGradeModal(true);
                }}
                className="bms-btn-gold"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Record Marks</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!attStudentId && registeredStudents[0]) {
                    setAttStudentId(registeredStudents[0].id);
                  }
                  if (!attCourseId && state.courses[0]) setAttCourseId(state.courses[0].id);
                  setShowAttendanceModal(true);
                }}
                className="bms-btn-secondary"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Mark Attendance</span>
              </button>
            </>
          ) : undefined
        }
      />

      {/* Department Filter + CGPA Ribbon */}
      <div className="bms-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="acad-dept-filter"
            className="text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Department View:
          </label>
          <select
            id="acad-dept-filter"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value as DepartmentCode | 'ALL')}
            className="bms-input w-auto py-1.5 text-xs font-semibold"
          >
            <option value="ALL">All BMSCE Departments</option>
            {mergeAcademicDepartments(state.customDepartments).map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.shortName}
              </option>
            ))}
          </select>
        </div>

        {!isStaff && (
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-600">Current CGPA: </span>
              <span className="font-mono text-base font-bold text-[#0A1931] tabular-nums">
                {studentGrades.length > 0 ? studentCgpa.toFixed(2) : '—'}
              </span>
            </div>
            <div className="h-4 w-px bg-[#E4DFD3]" />
            <div>
              <span className="text-slate-600">Compensatory Credits: </span>
              <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {compensatoryLogs.length} session{compensatoryLogs.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Courses & Timetable Slots */}
      <section className="bms-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-[#85580A]" />
          <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
            Active Courses &amp; Timetable Slots ({visibleCourses.length})
          </h2>
        </div>

        {visibleCourses.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" />}
              title="No courses published for this department filter"
              description={
                isStaff
                  ? 'Click "Add Course" above to publish a BMSCE course with weekly timetable slots for automatic event clash detection.'
                  : 'Your department faculty will publish active semester courses and timetables here.'
              }
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
            {visibleCourses.map((course) => {
              const dept = getDepartmentInfo(course.department, state.customDepartments);
              const attSummary = !isStaff
                ? calculateCourseAttendance(state.attendance, currentUser.id, course.id)
                : null;
              return (
                <div
                  key={course.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#85580A]">
                      {course.code} · Sem {course.semester} · Sec {course.section} · {course.credits} Cr
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[#0A1931]">{course.title}</h3>
                    <div className="mt-0.5 text-xs text-slate-600">
                      {course.facultyName} · {dept.shortName}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-600">
                      {course.schedule.map((slot, idx) => (
                        <span key={idx}>
                          {slot.day} {String(slot.startHour).padStart(2, '0')}:00–
                          {String(slot.endHour).padStart(2, '0')}:00 ({slot.room})
                        </span>
                      ))}
                    </div>
                    {attSummary?.isShortage && (
                      <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Below 75% VTU mandatory attendance threshold</span>
                      </div>
                    )}
                  </div>

                  {attSummary && (
                    <div className="text-right font-mono">
                      <div
                        className={`text-base font-bold tabular-nums ${
                          attSummary.isShortage ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {attSummary.totalSessions > 0 ? `${attSummary.effectivePercent}%` : 'No logs'}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {attSummary.presentCount}P · {attSummary.compensatoryCount}C ·{' '}
                        {attSummary.absentCount}A
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* VTU Grade Ledger Table */}
      <section className="bms-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#EFECE3] px-6 py-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#85580A]" />
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              VTU Grading &amp; Evaluation Ledger
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            {studentGrades.length} record{studentGrades.length === 1 ? '' : 's'}
          </span>
        </div>

        {studentGrades.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" />}
              title="No grade records entered yet"
              description="CIE, AAT, and SEE evaluation records appear here once submitted by faculty."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F5] text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  {isStaff && <th className="px-5 py-3">Student &amp; USN</th>}
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3 text-right">CIE (30)</th>
                  <th className="px-5 py-3 text-right">AAT (20)</th>
                  <th className="px-5 py-3 text-right">SEE (50)</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">VTU Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE3]">
                {studentGrades.map((g: GradeRecord) => {
                  const crs = state.courses.find((c) => c.id === g.courseId);
                  const total = calculateGradeTotal(g);
                  const { letter, points } = scoreToGrade(total);
                  return (
                    <tr key={g.id} className="hover:bg-[#FAF9F5]">
                      {isStaff && (
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#0A1931]">{g.studentName}</div>
                          <div className="font-mono text-xs text-slate-600">{g.studentUsn}</div>
                        </td>
                      )}
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#0A1931]">
                          {crs ? `${crs.code} — ${crs.title}` : g.courseId}
                        </div>
                        <div className="text-xs text-slate-600">Updated by {g.updatedBy}</div>
                        {g.remarks && (
                          <div className="mt-1 text-xs italic text-[#0F274A]">
                            Remark: {g.remarks}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {g.internalMarks}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {g.assignmentMarks}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                        {g.examMarks}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-[#0A1931] tabular-nums">
                        {total}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                            points >= 8
                              ? 'bg-emerald-50 text-emerald-800'
                              : points >= 5
                                ? 'bg-amber-50 text-amber-900'
                                : 'bg-red-50 text-red-800'
                          }`}
                        >
                          {letter} ({points})
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Compensatory Attendance Audit Trail */}
      <section className="bms-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#85580A]" />
          <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
            Event-Duty Compensatory Attendance Credits
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Automatically credited whenever an event organizer confirms participation during an
          overlapping scheduled class.
        </p>

        {compensatoryLogs.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="No compensatory attendance entries credited yet"
              description="Register for BMSCE events overlapping your timetable and have the organizer confirm attendance."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
            {compensatoryLogs.map((log) => {
              const crs = state.courses.find((c) => c.id === log.courseId);
              const stu = state.users.find((u) => u.id === log.studentId);
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    <div>
                      <span className="font-semibold text-[#0A1931]">
                        {crs ? `${crs.code} · ${crs.title}` : log.courseId}
                      </span>
                      {isStaff && stu && (
                        <span className="ml-2 text-slate-600">
                          ({stu.name} · {stu.rollOrStaffId})
                        </span>
                      )}
                      <div className="text-slate-600">
                        Event: {log.eventTitle ?? 'BMSCE Event Duty'} · Confirmed by {log.markedBy}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-slate-600">
                    {log.date} · {log.slotLabel}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal: Add Course */}
      <Modal
        open={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        eyebrow="VTU Curriculum"
        title="Add BMSCE Course & Timetable"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateCourseSubmit} className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="acad-c-code" className="bms-label">
                Course Code
              </label>
              <input
                id="acad-c-code"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="22CS5PCOS"
                className="bms-input mt-1 font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="acad-c-dept" className="bms-label">
                Department
              </label>
              <select
                id="acad-c-dept"
                value={courseDept}
                onChange={(e) => setCourseDept(e.target.value as DepartmentCode)}
                className="bms-input mt-1"
              >
                {mergeAcademicDepartments(state.customDepartments).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="acad-c-title" className="bms-label">
              Course Title
            </label>
            <input
              id="acad-c-title"
              required
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="Operating Systems & Concurrency"
              className="bms-input mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="acad-c-sem" className="bms-label">
                Semester
              </label>
              <input
                id="acad-c-sem"
                type="number"
                min={1}
                max={8}
                value={courseSem}
                onChange={(e) => setCourseSem(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="acad-c-sec" className="bms-label">
                Section
              </label>
              <select
                id="acad-c-sec"
                value={courseSection}
                onChange={(e) => setCourseSection(e.target.value)}
                className="bms-input mt-1"
              >
                <option value="ALL">All</option>
                <option value="A">Sec A</option>
                <option value="B">Sec B</option>
                <option value="C">Sec C</option>
                <option value="D">Sec D</option>
              </select>
            </div>
            <div>
              <label htmlFor="acad-c-cred" className="bms-label">
                Credits
              </label>
              <input
                id="acad-c-cred"
                type="number"
                min={1}
                max={6}
                value={courseCredits}
                onChange={(e) => setCourseCredits(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="acad-c-room" className="bms-label">
                Room
              </label>
              <input
                id="acad-c-room"
                value={slotRoom}
                onChange={(e) => setSlotRoom(e.target.value)}
                placeholder="PJB-302"
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="acad-c-day" className="bms-label">
                Day
              </label>
              <select
                id="acad-c-day"
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value as 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat')}
                className="bms-input mt-1"
              >
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="acad-c-start" className="bms-label">
                Start Hour
              </label>
              <input
                id="acad-c-start"
                type="number"
                min={8}
                max={18}
                value={slotStart}
                onChange={(e) => setSlotStart(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="acad-c-end" className="bms-label">
                End Hour
              </label>
              <input
                id="acad-c-end"
                type="number"
                min={9}
                max={20}
                value={slotEnd}
                onChange={(e) => setSlotEnd(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCourseModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy ? 'Publishing...' : 'Publish Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Record Marks */}
      <Modal
        open={showGradeModal}
        onClose={() => setShowGradeModal(false)}
        eyebrow="VTU Evaluation"
        title="Record VTU Marks (CIE / AAT / SEE)"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveGradeSubmit} className="space-y-4 p-6">
          {registeredStudents.length === 0 || state.courses.length === 0 ? (
            <p className="text-sm text-slate-600">
              At least one registered student and one published course are required before recording
              grades.
            </p>
          ) : (
            <>
              <div>
                <label htmlFor="grade-student" className="bms-label">
                  Student
                </label>
                <select
                  id="grade-student"
                  value={gradeStudentId}
                  onChange={(e) => setGradeStudentId(e.target.value)}
                  className="bms-input mt-1"
                >
                  {registeredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.rollOrStaffId} · {s.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="grade-course" className="bms-label">
                  Course
                </label>
                <select
                  id="grade-course"
                  value={gradeCourseId}
                  onChange={(e) => setGradeCourseId(e.target.value)}
                  className="bms-input mt-1"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="grade-cie" className="bms-label">
                    CIE (/30)
                  </label>
                  <input
                    id="grade-cie"
                    type="number"
                    min={0}
                    max={30}
                    value={internalMarks}
                    onChange={(e) => setInternalMarks(Number(e.target.value))}
                    className="bms-input mt-1 font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="grade-aat" className="bms-label">
                    AAT (/20)
                  </label>
                  <input
                    id="grade-aat"
                    type="number"
                    min={0}
                    max={20}
                    value={assignmentMarks}
                    onChange={(e) => setAssignmentMarks(Number(e.target.value))}
                    className="bms-input mt-1 font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="grade-see" className="bms-label">
                    SEE (/50)
                  </label>
                  <input
                    id="grade-see"
                    type="number"
                    min={0}
                    max={50}
                    value={examMarks}
                    onChange={(e) => setExamMarks(Number(e.target.value))}
                    className="bms-input mt-1 font-mono"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="grade-remarks" className="bms-label">
                  Faculty Evaluation Remarks (visible view-only to student)
                </label>
                <textarea
                  id="grade-remarks"
                  rows={2}
                  value={gradeRemarks}
                  onChange={(e) => setGradeRemarks(e.target.value)}
                  placeholder="e.g., Strong lab execution in CIE-2; review paging algorithms before SEE."
                  className="bms-input mt-1"
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowGradeModal(false)}
              className="bms-btn-secondary"
            >
              Close
            </button>
            {registeredStudents.length > 0 && state.courses.length > 0 && (
              <button type="submit" disabled={busy} className="bms-btn-primary">
                {busy ? 'Saving...' : 'Save VTU Marks'}
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* Modal: Mark Attendance */}
      <Modal
        open={showAttendanceModal}
        onClose={() => setShowAttendanceModal(false)}
        eyebrow="Attendance Register"
        title="Mark Class Attendance"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleMarkAttendanceSubmit} className="space-y-4 p-6">
          {registeredStudents.length === 0 || state.courses.length === 0 ? (
            <p className="text-sm text-slate-600">
              Register at least one student and publish a course before logging class attendance.
            </p>
          ) : (
            <>
              <div>
                <label htmlFor="att-student" className="bms-label">
                  Student
                </label>
                <select
                  id="att-student"
                  value={attStudentId}
                  onChange={(e) => setAttStudentId(e.target.value)}
                  className="bms-input mt-1"
                >
                  {registeredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.rollOrStaffId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="att-course" className="bms-label">
                  Course
                </label>
                <select
                  id="att-course"
                  value={attCourseId}
                  onChange={(e) => setAttCourseId(e.target.value)}
                  className="bms-input mt-1"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="att-date" className="bms-label">
                    Date
                  </label>
                  <input
                    id="att-date"
                    type="date"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="bms-input mt-1 font-mono text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="att-day" className="bms-label">
                    Day
                  </label>
                  <select
                    id="att-day"
                    value={attDay}
                    onChange={(e) => setAttDay(e.target.value as 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat')}
                    className="bms-input mt-1"
                  >
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="att-status" className="bms-label">
                    Status
                  </label>
                  <select
                    id="att-status"
                    value={attStatus}
                    onChange={(e) => setAttStatus(e.target.value as AttendanceStatus)}
                    className="bms-input mt-1"
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="compensatory">Compensatory</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="att-slot" className="bms-label">
                  Session / Time Slot
                </label>
                <input
                  id="att-slot"
                  type="text"
                  value={attSessionSlot}
                  onChange={(e) => setAttSessionSlot(e.target.value)}
                  placeholder="10:00–11:00 (Period 2)"
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowAttendanceModal(false)}
              className="bms-btn-secondary"
            >
              Close
            </button>
            {registeredStudents.length > 0 && state.courses.length > 0 && (
              <button type="submit" disabled={busy} className="bms-btn-primary">
                {busy ? 'Logging...' : 'Log Attendance'}
              </button>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
