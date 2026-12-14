import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  GraduationCap,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { getDepartmentInfo, mergeAcademicDepartments } from '../data/bmsceCatalog';
import {
  canManageAcademicGovernance,
  detectTimetableConflict,
  getRegisteredCoursesForStudent,
} from '../lib/campusRules';
import type {
  CampusUser,
  ClassScheduleSlot,
  Course,
  CustomCampusDepartment,
  DepartmentCode,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { FeedbackBanner, PageBanner, SegmentedTabs } from './ui/Primitives';

interface AcademicGovernanceViewProps {
  currentUser: CampusUser;
  courses: Course[];
  users: CampusUser[];
  customDepartments: CustomCampusDepartment[];
  onCreateCourse: (course: Omit<Course, 'id'>) => Promise<void>;
  onUpdateCourse: (course: Course) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onUpdateStudentCourses: (studentId: string, courseIds: string[]) => Promise<void>;
}

const DAYS: ClassScheduleSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SECTIONS = ['A', 'B', 'C', 'D', 'ALL'];

export function AcademicGovernanceView({
  currentUser,
  courses,
  users,
  customDepartments,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
  onUpdateStudentCourses,
}: AcademicGovernanceViewProps) {
  const isHodScoped = currentUser.role === 'hod';
  const academicDepartments = useMemo(
    () => mergeAcademicDepartments(customDepartments),
    [customDepartments]
  );

  const [activeTab, setActiveTab] = useState<'timetable' | 'faculty' | 'enrollments'>('timetable');
  const [selectedDept, setSelectedDept] = useState<DepartmentCode>(
    isHodScoped ? currentUser.department : academicDepartments[0]?.code ?? 'CSE'
  );
  const [selectedSem, setSelectedSem] = useState<number>(5);
  const [selectedSection, setSelectedSection] = useState<string>('A');

  // Create Course + Slot Form
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [credits, setCredits] = useState(4);
  const [assignedFacultyId, setAssignedFacultyId] = useState('');
  const [slotDay, setSlotDay] = useState<ClassScheduleSlot['day']>('Mon');
  const [slotStart, setSlotStart] = useState(9);
  const [slotEnd, setSlotEnd] = useState(11);
  const [slotRoom, setSlotRoom] = useState('PJB-301');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Add slot to existing course state
  const [extraSlotCourseId, setExtraSlotCourseId] = useState('');
  const [extraDay, setExtraDay] = useState<ClassScheduleSlot['day']>('Wed');
  const [extraStart, setExtraStart] = useState(11);
  const [extraEnd, setExtraEnd] = useState(12);
  const [extraRoom, setExtraRoom] = useState('PJB-302');

  // Student course enrollment state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [draftCourseIds, setDraftCourseIds] = useState<string[]>([]);
  const [enrollmentSaving, setEnrollmentSaving] = useState(false);

  const effectiveDept = isHodScoped ? currentUser.department : selectedDept;

  const teachingStaff = useMemo(
    () => users.filter((u) => ['faculty', 'proctor', 'hod'].includes(u.role)),
    [users]
  );

  const deptFaculty = useMemo(
    () =>
      teachingStaff.filter((f) => f.department === effectiveDept).length > 0
        ? teachingStaff.filter((f) => f.department === effectiveDept)
        : teachingStaff,
    [teachingStaff, effectiveDept]
  );

  const cohortCourses = useMemo(
    () =>
      courses.filter((c) => {
        if (c.department !== effectiveDept || c.semester !== selectedSem) return false;
        const cSec = (c.section ?? 'ALL').toUpperCase();
        return selectedSection === 'ALL' || cSec === 'ALL' || cSec === selectedSection;
      }),
    [courses, effectiveDept, selectedSem, selectedSection]
  );

  const deptStudents = useMemo(
    () =>
      users.filter(
        (u) =>
          u.role === 'student' &&
          (isHodScoped ? u.department === currentUser.department : u.department === effectiveDept)
      ),
    [users, isHodScoped, currentUser.department, effectiveDept]
  );

  const activeStudent = useMemo(
    () => deptStudents.find((s) => s.id === selectedStudentId) ?? deptStudents[0] ?? null,
    [deptStudents, selectedStudentId]
  );

  const currentStudentCourseIds = useMemo(() => {
    if (!activeStudent) return [];
    if (selectedStudentId === activeStudent.id && draftCourseIds.length > 0) {
      return draftCourseIds;
    }
    return getRegisteredCoursesForStudent(courses, activeStudent).map((c) => c.id);
  }, [activeStudent, selectedStudentId, draftCourseIds, courses]);

  const tabItems = useMemo(
    () => [
      {
        id: 'timetable' as const,
        label: 'Weekly Section Timetable',
        count: cohortCourses.length,
        icon: <CalendarClock className="h-3.5 w-3.5" />,
      },
      {
        id: 'faculty' as const,
        label: 'Faculty-Subject Assignments',
        icon: <UserCheck className="h-3.5 w-3.5" />,
      },
      {
        id: 'enrollments' as const,
        label: 'Student Course Choices',
        count: deptStudents.length,
        icon: <Users className="h-3.5 w-3.5" />,
      },
    ],
    [cohortCourses.length, deptStudents.length]
  );

  if (!canManageAcademicGovernance(currentUser)) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-6 w-6" />}
        title="Restricted to Academic Administration, HOD & Principal"
        description="Timetable scheduling, faculty-subject allocation, and student course registration overrides are governed by Academic Section officers, Department HODs, and the Principal."
      />
    );
  }

  const handleSelectStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    const stu = deptStudents.find((s) => s.id === studentId);
    if (stu) {
      const current = getRegisteredCoursesForStudent(courses, stu).map((c) => c.id);
      setDraftCourseIds(current);
    }
  };

  const handleCreateCourseWithSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    if (slotEnd <= slotStart) {
      setFormError('End hour must be strictly later than start hour.');
      return;
    }

    const faculty =
      teachingStaff.find((f) => f.id === assignedFacultyId) ??
      deptFaculty[0] ??
      currentUser;

    const clash = detectTimetableConflict({
      courses,
      department: effectiveDept,
      semester: selectedSem,
      section: selectedSection,
      facultyId: faculty.id,
      day: slotDay,
      startHour: slotStart,
      endHour: slotEnd,
    });

    if (clash) {
      setFormError(clash);
      return;
    }

    setBusy(true);
    try {
      await onCreateCourse({
        code: code.trim().toUpperCase(),
        title: title.trim(),
        department: effectiveDept,
        majorGroup: getDepartmentInfo(effectiveDept, customDepartments).majorGroups[0],
        semester: selectedSem,
        section: selectedSection,
        credits,
        facultyId: faculty.id,
        facultyName: faculty.name,
        facultyEmail: faculty.email,
        schedule: [
          {
            day: slotDay,
            startHour: slotStart,
            endHour: slotEnd,
            room: slotRoom.trim() || 'PJB-301',
          },
        ],
      });
      setCode('');
      setTitle('');
      setFeedback(
        `Scheduled ${code.trim().toUpperCase()} for ${effectiveDept} Sem ${selectedSem} Sec ${selectedSection}.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save timetable course.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSlotToExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    const target = courses.find((c) => c.id === extraSlotCourseId);
    if (!target) return;
    if (extraEnd <= extraStart) {
      setFormError('Slot end hour must be after start hour.');
      return;
    }

    const clash = detectTimetableConflict({
      courses,
      candidateCourseId: target.id,
      department: target.department,
      semester: target.semester,
      section: target.section ?? 'ALL',
      facultyId: target.facultyId,
      day: extraDay,
      startHour: extraStart,
      endHour: extraEnd,
    });
    if (clash) {
      setFormError(clash);
      return;
    }

    setBusy(true);
    try {
      await onUpdateCourse({
        ...target,
        schedule: [
          ...target.schedule,
          { day: extraDay, startHour: extraStart, endHour: extraEnd, room: extraRoom.trim() || 'PJB-302' },
        ],
      });
      setExtraSlotCourseId('');
      setFeedback(`Added ${extraDay} ${extraStart}:00–${extraEnd}:00 slot to ${target.code}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleReassignFaculty = async (course: Course, nextFacultyId: string) => {
    const fac = teachingStaff.find((f) => f.id === nextFacultyId);
    if (!fac) return;
    await onUpdateCourse({
      ...course,
      facultyId: fac.id,
      facultyName: fac.name,
      facultyEmail: fac.email,
    });
    setFeedback(`Assigned ${course.code} (Sec ${course.section ?? 'ALL'}) to ${fac.name}.`);
  };

  const handleSaveStudentEnrollments = async () => {
    if (!activeStudent) return;
    setEnrollmentSaving(true);
    setFeedback(null);
    try {
      await onUpdateStudentCourses(activeStudent.id, currentStudentCourseIds);
      setFeedback(
        `Saved ${currentStudentCourseIds.length} registered course(s) for ${activeStudent.name} (${activeStudent.rollOrStaffId}).`
      );
    } finally {
      setEnrollmentSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="navy"
        eyebrow={`BMSCE Academic Governance · ${
          isHodScoped ? `${currentUser.department} HOD Scope` : 'Institution-Wide'
        }`}
        title="Timetables, Faculty Allocation & Student Course Registration"
        description="Build clash-free section schedules, assign faculty members to subjects & sections, and configure individual student course enrollments."
        actions={
          <div className="flex flex-wrap gap-2">
            {!isHodScoped && (
              <div>
                <label htmlFor="gov-dept" className="sr-only">
                  Department
                </label>
                <select
                  id="gov-dept"
                  value={effectiveDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-white/25 bg-[#0A1931] px-3 py-2 text-xs font-semibold text-white"
                >
                  {academicDepartments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.shortName}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="gov-sem" className="sr-only">
                Semester
              </label>
              <select
                id="gov-sem"
                value={selectedSem}
                onChange={(e) => setSelectedSem(Number(e.target.value))}
                className="min-h-[40px] rounded-xl border border-white/25 bg-[#0A1931] px-3 py-2 text-xs font-semibold text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Sem {sem}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gov-sec" className="sr-only">
                Section
              </label>
              <select
                id="gov-sec"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="min-h-[40px] rounded-xl border border-white/25 bg-[#0A1931] px-3 py-2 text-xs font-semibold text-white"
              >
                {SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec === 'ALL' ? 'All Sections' : `Section ${sec}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      />

      {formError && <FeedbackBanner tone="error" message={formError} />}
      {!formError && feedback && <FeedbackBanner tone="success" message={feedback} />}

      <SegmentedTabs
        items={tabItems}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Academic governance sections"
      />

      {/* TAB 1: TIMETABLE BUILDER */}
      {activeTab === 'timetable' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateCourseWithSlot}
            className="bms-card space-y-4 rounded-2xl p-6 lg:col-span-5"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Create Course &amp; Assign Initial Timetable Slot
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="gov-code" className="bms-label">
                  Course Code *
                </label>
                <input
                  id="gov-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="22CS5PCML"
                  className="bms-input mt-1 font-mono uppercase"
                />
              </div>
              <div>
                <label htmlFor="gov-credits" className="bms-label">
                  Credits *
                </label>
                <input
                  id="gov-credits"
                  type="number"
                  min={1}
                  max={6}
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="bms-input mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="gov-title" className="bms-label">
                Subject Title *
              </label>
              <input
                id="gov-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Machine Learning & Pattern Recognition"
                className="bms-input mt-1"
              />
            </div>

            <div>
              <label htmlFor="gov-faculty" className="bms-label">
                Assign Teaching Faculty *
              </label>
              <select
                id="gov-faculty"
                value={assignedFacultyId}
                onChange={(e) => setAssignedFacultyId(e.target.value)}
                className="bms-input mt-1"
              >
                <option value="">Default ({deptFaculty[0]?.name ?? currentUser.name})</option>
                {teachingStaff.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.department} · {f.role.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="gov-day" className="bms-label">
                  Day
                </label>
                <select
                  id="gov-day"
                  value={slotDay}
                  onChange={(e) => setSlotDay(e.target.value as ClassScheduleSlot['day'])}
                  className="bms-input mt-1 text-xs"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="gov-start" className="bms-label">
                  Start Hr
                </label>
                <input
                  id="gov-start"
                  type="number"
                  min={8}
                  max={17}
                  value={slotStart}
                  onChange={(e) => setSlotStart(Number(e.target.value))}
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="gov-end" className="bms-label">
                  End Hr
                </label>
                <input
                  id="gov-end"
                  type="number"
                  min={9}
                  max={19}
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(Number(e.target.value))}
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="gov-room" className="bms-label">
                  Room
                </label>
                <input
                  id="gov-room"
                  type="text"
                  value={slotRoom}
                  onChange={(e) => setSlotRoom(e.target.value)}
                  className="bms-input mt-1 text-xs"
                />
              </div>
            </div>

            <button type="submit" disabled={busy} className="bms-btn-primary w-full">
              <Plus className="h-4 w-4 text-[#E4B64C]" />
              <span>{busy ? 'Scheduling...' : 'Create & Check Timetable Clashes'}</span>
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <section className="bms-card rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  {effectiveDept} Sem {selectedSem} Sec {selectedSection} Schedule
                </h2>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {cohortCourses.length} course(s)
                </span>
              </div>

              {cohortCourses.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={<CalendarClock className="h-5 w-5" />}
                    title="No courses scheduled for this cohort yet"
                    description="Use the form on the left to add a course and verify zero slot clashes."
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
                  {cohortCourses.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-[#85580A]">
                          {c.code} · {c.credits} Credits · Sec {c.section ?? 'ALL'}
                        </div>
                        <div className="font-semibold text-[#0A1931]">{c.title}</div>
                        <div className="text-xs text-slate-600">
                          Faculty: <span className="font-semibold">{c.facultyName}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600">
                          {c.schedule
                            .map((s) => `${s.day} ${s.startHour}:00–${s.endHour}:00 (${s.room})`)
                            .join(' · ') || 'No weekly slots added'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExtraSlotCourseId(c.id)}
                          className="bms-btn-secondary"
                        >
                          + Add Slot
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCourse(c.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {extraSlotCourseId && (
                <form
                  onSubmit={handleAddSlotToExisting}
                  className="mt-4 rounded-xl border border-[#D9A436]/50 bg-[#FCF6E8] p-4"
                >
                  <div className="text-xs font-bold text-[#0A1931]">
                    Add Weekly Slot to {courses.find((c) => c.id === extraSlotCourseId)?.code}
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-5">
                    <select
                      aria-label="Slot weekday"
                      value={extraDay}
                      onChange={(e) => setExtraDay(e.target.value as ClassScheduleSlot['day'])}
                      className="bms-input py-1.5 text-xs"
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Slot start hour"
                      type="number"
                      min={8}
                      max={17}
                      value={extraStart}
                      onChange={(e) => setExtraStart(Number(e.target.value))}
                      className="bms-input py-1.5 font-mono text-xs"
                    />
                    <input
                      aria-label="Slot end hour"
                      type="number"
                      min={9}
                      max={19}
                      value={extraEnd}
                      onChange={(e) => setExtraEnd(Number(e.target.value))}
                      className="bms-input py-1.5 font-mono text-xs"
                    />
                    <input
                      aria-label="Slot room"
                      type="text"
                      value={extraRoom}
                      onChange={(e) => setExtraRoom(e.target.value)}
                      placeholder="Room"
                      className="bms-input py-1.5 text-xs"
                    />
                    <button type="submit" disabled={busy} className="bms-btn-primary py-1.5">
                      Save Slot
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: FACULTY-SUBJECT ALLOCATION */}
      {activeTab === 'faculty' && (
        <section className="bms-card overflow-hidden rounded-2xl">
          <div className="border-b border-[#EFECE3] px-6 py-4">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Assign Faculty to Subjects &amp; Sections ({effectiveDept})
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Assigned faculty immediately gain access to test logs, grading, extra classes,
              attendance, and resources for these sections.
            </p>
          </div>

          <div className="divide-y divide-[#EFECE3]">
            {courses
              .filter((c) => c.department === effectiveDept)
              .map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-[#85580A]">
                      {course.code} · Sem {course.semester} · Sec {course.section ?? 'ALL'}
                    </div>
                    <div className="font-semibold text-[#0A1931]">{course.title}</div>
                  </div>
                  <div className="sm:w-72">
                    <label htmlFor={`fac-${course.id}`} className="sr-only">
                      Assigned faculty for {course.code}
                    </label>
                    <select
                      id={`fac-${course.id}`}
                      value={course.facultyId}
                      onChange={(e) => handleReassignFaculty(course, e.target.value)}
                      className="bms-input text-xs font-semibold"
                    >
                      {teachingStaff.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.department})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* TAB 3: STUDENT COURSE SELECTIONS */}
      {activeTab === 'enrollments' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="bms-card rounded-2xl p-5 lg:col-span-5">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Select Student ({deptStudents.length})
            </h2>
            <div className="mt-3 max-h-[420px] divide-y divide-[#EFECE3] overflow-y-auto">
              {deptStudents.length === 0 ? (
                <p className="py-4 text-sm text-slate-600">
                  No signed-in students found in {effectiveDept}.
                </p>
              ) : (
                deptStudents.map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => handleSelectStudent(stu.id)}
                    className={`w-full rounded-lg px-3 py-3 text-left transition ${
                      activeStudent?.id === stu.id
                        ? 'bg-[#0F274A] text-white'
                        : 'hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{stu.name}</div>
                    <div
                      className={`font-mono text-xs ${
                        activeStudent?.id === stu.id ? 'text-[#E4B64C]' : 'text-slate-600'
                      }`}
                    >
                      {stu.rollOrStaffId} · Sem {stu.semester ?? 5} · Sec {stu.section ?? 'A'}
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="bms-card rounded-2xl p-6 lg:col-span-7">
            {activeStudent ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] pb-4">
                  <div>
                    <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                      Registered Courses · {activeStudent.name}
                    </h2>
                    <p className="font-mono text-xs text-slate-600">
                      {activeStudent.rollOrStaffId} · {activeStudent.department} Sem{' '}
                      {activeStudent.semester ?? 5} Sec {activeStudent.section ?? 'A'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={enrollmentSaving}
                    onClick={handleSaveStudentEnrollments}
                    className="bms-btn-primary"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#E4B64C]" />
                    <span>
                      {enrollmentSaving ? 'Saving...' : `Save Courses (${currentStudentCourseIds.length})`}
                    </span>
                  </button>
                </div>

                <div className="mt-4 max-h-[380px] divide-y divide-[#EFECE3] overflow-y-auto">
                  {courses.map((c) => {
                    const checked = currentStudentCourseIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-3 text-sm transition ${
                          checked ? 'bg-[#FAF9F5]' : 'hover:bg-[#FAF9F5]'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-xs font-bold text-[#85580A]">
                            {c.code} · {c.department} Sem {c.semester} · Sec {c.section ?? 'ALL'}
                          </div>
                          <div className="font-semibold text-[#0A1931]">{c.title}</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const base = currentStudentCourseIds;
                            setSelectedStudentId(activeStudent.id);
                            if (e.target.checked) {
                              setDraftCourseIds(Array.from(new Set([...base, c.id])));
                            } else {
                              setDraftCourseIds(base.filter((id) => id !== c.id));
                            }
                          }}
                          className="h-4 w-4 accent-[#0F274A]"
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-600">Select a student to edit their course choices.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
