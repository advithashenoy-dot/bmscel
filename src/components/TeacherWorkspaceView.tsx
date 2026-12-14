import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarPlus,
  ClipboardCheck,
  FilePlus2,
  Users,
} from 'lucide-react';
import { RESOURCE_TYPES } from '../data/bmsceCatalog';
import {
  calculateCourseAttendance,
  calculateGradeTotal,
  findEmptyTimetableSlots,
  getAssignedCoursesForTeacher,
  getRegisteredCoursesForStudent,
  scoreToGrade,
} from '../lib/campusRules';
import type {
  AttendanceRecord,
  AttendanceStatus,
  CampusUser,
  Course,
  ExtraClassSession,
  GradeRecord,
  ReferenceNote,
  ResourceType,
  TestLog,
  TestLogType,
  TestScore,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { FeedbackBanner, PageBanner, SegmentedTabs } from './ui/Primitives';

interface TeacherWorkspaceViewProps {
  currentUser: CampusUser;
  courses: Course[];
  users: CampusUser[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  extraClasses: ExtraClassSession[];
  testLogs: TestLog[];
  testScores: TestScore[];
  referenceNotes: ReferenceNote[];
  onCreateTestLog: (log: Omit<TestLog, 'id' | 'createdAt' | 'createdById' | 'createdByName'>) => Promise<void>;
  onSaveTestScore: (score: Omit<TestScore, 'id' | 'updatedAt'>) => Promise<void>;
  onUpsertGrade: (grade: Omit<GradeRecord, 'id' | 'updatedAt' | 'updatedBy'>) => Promise<void>;
  onBatchMarkAttendance: (
    records: Array<Omit<AttendanceRecord, 'id' | 'markedBy'>>
  ) => Promise<void>;
  onCreateExtraClass: (
    session: Omit<ExtraClassSession, 'id' | 'createdAt' | 'status'>
  ) => Promise<void>;
  onUpdateExtraClassStatus: (
    sessionId: string,
    status: ExtraClassSession['status']
  ) => Promise<void>;
  onUploadCourseResource: (
    note: Omit<
      ReferenceNote,
      | 'id'
      | 'contributorId'
      | 'contributorName'
      | 'contributorRole'
      | 'contributorBatch'
      | 'verifiedByFaculty'
      | 'upvotes'
      | 'upvotedBy'
      | 'bookmarkedBy'
      | 'uploadedAt'
    >
  ) => Promise<void>;
}

const TEST_TYPES: TestLogType[] = [
  'CIE-I',
  'CIE-II',
  'CIE-III',
  'AAT / Quiz',
  'Lab Internal',
  'Assignment',
];

const DAYS: ExtraClassSession['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TeacherWorkspaceView({
  currentUser,
  courses,
  users,
  attendance,
  grades,
  extraClasses,
  testLogs,
  testScores,
  referenceNotes,
  onCreateTestLog,
  onSaveTestScore,
  onUpsertGrade,
  onBatchMarkAttendance,
  onCreateExtraClass,
  onUpdateExtraClassStatus,
  onUploadCourseResource,
}: TeacherWorkspaceViewProps) {
  const assignedCourses = useMemo(() => {
    const mine = getAssignedCoursesForTeacher(courses, currentUser);
    if (mine.length > 0) return mine;
    if (currentUser.role === 'hod') {
      return courses.filter((c) => c.department === currentUser.department);
    }
    return [];
  }, [courses, currentUser]);

  const [selectedCourseId, setSelectedCourseId] = useState(assignedCourses[0]?.id ?? '');
  const activeCourse =
    assignedCourses.find((c) => c.id === selectedCourseId) ?? assignedCourses[0] ?? null;

  const [activeTab, setActiveTab] = useState<'tests' | 'attendance' | 'extra' | 'resources'>('tests');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Test Log state
  const [testTitle, setTestTitle] = useState('');
  const [testType, setTestType] = useState<TestLogType>('CIE-I');
  const [testDate, setTestDate] = useState(new Date().toISOString().slice(0, 10));
  const [testMaxMarks, setTestMaxMarks] = useState(30);
  const [syllabusUnits, setSyllabusUnits] = useState('Modules 1 & 2');
  const [activeTestId, setActiveTestId] = useState('');
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, { marks: number; remarks: string }>>({});

  // Attendance state
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attDay, setAttDay] = useState<AttendanceRecord['day']>('Mon');
  const [attSlotLabel, setAttSlotLabel] = useState('09:00–10:00 Regular');
  const [attDrafts, setAttDrafts] = useState<Record<string, AttendanceStatus>>({});

  // Extra Class state
  const [extraDate, setExtraDate] = useState(new Date().toISOString().slice(0, 10));
  const [extraDay, setExtraDay] = useState<ExtraClassSession['day']>('Tue');
  const [extraRoom, setExtraRoom] = useState('PJB-302');
  const [extraTopic, setExtraTopic] = useState('');
  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(null);

  // Resource Upload state
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<ResourceType>('Lecture Slides');
  const [resSection, setResSection] = useState(activeCourse?.section ?? 'ALL');
  const [resSummary, setResSummary] = useState('');
  const [resContent, setResContent] = useState('');
  const [resUrl, setResUrl] = useState('');

  // Enrolled students for the active course
  const courseStudents = useMemo(() => {
    if (!activeCourse) return [];
    return users.filter(
      (u) =>
        u.role === 'student' &&
        getRegisteredCoursesForStudent([activeCourse], u).some((c) => c.id === activeCourse.id)
    );
  }, [users, activeCourse]);

  const courseTestLogs = useMemo(
    () => (activeCourse ? testLogs.filter((t) => t.courseId === activeCourse.id) : []),
    [testLogs, activeCourse]
  );

  const selectedTestLog =
    courseTestLogs.find((t) => t.id === activeTestId) ?? courseTestLogs[0] ?? null;

  const emptySlotChoices = useMemo(() => {
    if (!activeCourse) return [];
    return findEmptyTimetableSlots({
      courses,
      extraClasses,
      department: activeCourse.department,
      semester: activeCourse.semester,
      section: activeCourse.section ?? 'ALL',
      day: extraDay,
      date: extraDate,
      facultyId: activeCourse.facultyId,
    });
  }, [activeCourse, courses, extraClasses, extraDay, extraDate]);

  const courseExtraClasses = activeCourse
    ? extraClasses.filter((ex) => ex.courseId === activeCourse.id)
    : [];
  const courseResources = activeCourse
    ? referenceNotes.filter(
        (n) => n.courseId === activeCourse.id || n.courseCode === activeCourse.code
      )
    : [];

  const tabItems = useMemo(
    () => [
      {
        id: 'tests' as const,
        label: 'Test Logs & Scoring',
        count: courseTestLogs.length,
        icon: <Award className="h-3.5 w-3.5" />,
      },
      {
        id: 'attendance' as const,
        label: 'Attendance Register',
        count: courseStudents.length,
        icon: <ClipboardCheck className="h-3.5 w-3.5" />,
      },
      {
        id: 'extra' as const,
        label: 'Extra Classes',
        count: courseExtraClasses.length,
        icon: <CalendarPlus className="h-3.5 w-3.5" />,
      },
      {
        id: 'resources' as const,
        label: 'Course Resources',
        count: courseResources.length,
        icon: <FilePlus2 className="h-3.5 w-3.5" />,
      },
    ],
    [courseTestLogs.length, courseStudents.length, courseExtraClasses.length, courseResources.length]
  );

  if (assignedCourses.length === 0 || !activeCourse) {
    return (
      <EmptyState
        icon={<Users className="h-6 w-6" />}
        title="No Assigned Subjects & Sections Yet"
        description="Academic Administration or your Department HOD can assign subjects and section timetables to you in the Academic Governance console."
      />
    );
  }

  const handleCreateTestLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await onCreateTestLog({
        courseId: activeCourse.id,
        courseCode: activeCourse.code,
        department: activeCourse.department,
        semester: activeCourse.semester,
        section: activeCourse.section ?? 'ALL',
        title: testTitle.trim(),
        testType,
        date: testDate,
        maxMarks: testMaxMarks,
        syllabusUnits: syllabusUnits.trim(),
      });
      setTestTitle('');
      setFeedback(`Created ${testType} test log for ${activeCourse.code}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStudentTestScore = async (student: CampusUser) => {
    if (!selectedTestLog) return;
    const existing = testScores.find(
      (s) => s.testLogId === selectedTestLog.id && s.studentId === student.id
    );
    const draft = scoreDrafts[student.id];
    const marks = draft ? draft.marks : existing?.marksObtained ?? 0;
    const remarks = draft ? draft.remarks : existing?.remarks ?? '';

    await onSaveTestScore({
      testLogId: selectedTestLog.id,
      courseId: activeCourse.id,
      studentId: student.id,
      studentName: student.name,
      studentUsn: student.rollOrStaffId,
      department: activeCourse.department,
      marksObtained: Math.min(selectedTestLog.maxMarks, Math.max(0, marks)),
      maxMarks: selectedTestLog.maxMarks,
      remarks,
      gradedBy: currentUser.name,
    });

    const existingGrade = grades.find(
      (g) => g.studentId === student.id && g.courseId === activeCourse.id
    );
    if (selectedTestLog.testType.startsWith('CIE')) {
      const scaledCie = Math.round((marks / selectedTestLog.maxMarks) * 30);
      await onUpsertGrade({
        studentId: student.id,
        studentName: student.name,
        studentUsn: student.rollOrStaffId,
        courseId: activeCourse.id,
        department: activeCourse.department,
        internalMarks: Math.min(30, scaledCie),
        assignmentMarks: existingGrade?.assignmentMarks ?? 16,
        examMarks: existingGrade?.examMarks ?? 38,
        remarks: remarks || existingGrade?.remarks,
      });
    }
    setFeedback(`Saved ${selectedTestLog.testType} score for ${student.name}.`);
  };

  const handleBatchAttendanceSave = async (defaultAllPresent = false) => {
    if (courseStudents.length === 0) return;
    setBusy(true);
    setFeedback(null);
    try {
      const batch = courseStudents.map((stu) => ({
        studentId: stu.id,
        courseId: activeCourse.id,
        date: attDate,
        day: attDay,
        slotLabel: attSlotLabel.trim() || '09:00–10:00 Regular',
        status: defaultAllPresent ? ('present' as const) : (attDrafts[stu.id] ?? 'present'),
      }));
      await onBatchMarkAttendance(batch);
      setFeedback(
        `Recorded attendance for ${batch.length} student(s) in ${activeCourse.code} (${attDate}).`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleExtraClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStartHour === null) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onCreateExtraClass({
        courseId: activeCourse.id,
        courseCode: activeCourse.code,
        courseTitle: activeCourse.title,
        department: activeCourse.department,
        semester: activeCourse.semester,
        section: activeCourse.section ?? 'ALL',
        facultyId: activeCourse.facultyId,
        facultyName: activeCourse.facultyName,
        date: extraDate,
        day: extraDay,
        startHour: selectedStartHour,
        endHour: selectedStartHour + 1,
        room: extraRoom.trim() || 'PJB-302',
        topic: extraTopic.trim(),
      });
      setExtraTopic('');
      setSelectedStartHour(null);
      setFeedback(
        `Scheduled extra class for ${activeCourse.code} on ${extraDate} at ${selectedStartHour}:00.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResourceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await onUploadCourseResource({
        title: resTitle.trim(),
        department: activeCourse.department,
        courseId: activeCourse.id,
        courseCode: activeCourse.code,
        courseTitle: activeCourse.title,
        semester: activeCourse.semester,
        section: resSection.trim().toUpperCase() || activeCourse.section || 'ALL',
        resourceType: resType,
        pageCount: 18,
        summary: resSummary.trim(),
        contentNotes: resContent.trim(),
        externalUrl: resUrl.trim() || undefined,
        keyTopics: [activeCourse.code, resType],
      });
      setResTitle('');
      setResSummary('');
      setResContent('');
      setResUrl('');
      setFeedback(`Uploaded "${resTitle.trim()}" for ${activeCourse.code} (Sec ${resSection}).`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="navy"
        eyebrow={`Faculty Teaching Desk · ${currentUser.department}`}
        title={`${activeCourse.code} — ${activeCourse.title}`}
        description={`Sem ${activeCourse.semester} · Section ${activeCourse.section ?? 'ALL'} · ${courseStudents.length} registered student(s)`}
        actions={
          <div>
            <label htmlFor="tw-course-select" className="sr-only">
              Select active assigned course
            </label>
            <select
              id="tw-course-select"
              value={activeCourse.id}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="min-h-[42px] rounded-xl border border-white/25 bg-[#0A1931] px-4 py-2 text-xs font-semibold text-white"
            >
              {assignedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title} (Sem {c.semester} Sec {c.section ?? 'ALL'})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {feedback && <FeedbackBanner tone="success" message={feedback} />}

      <SegmentedTabs
        items={tabItems}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Faculty teaching desk tabs"
      />

      {/* TAB 1: TEST LOGS & SCORING */}
      {activeTab === 'tests' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateTestLog}
            className="bms-card space-y-4 rounded-2xl p-6 lg:col-span-4"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Create Test / CIE Log
            </h2>
            <div>
              <label htmlFor="tw-test-type" className="bms-label">
                Assessment Type
              </label>
              <select
                id="tw-test-type"
                value={testType}
                onChange={(e) => setTestType(e.target.value as TestLogType)}
                className="bms-input mt-1"
              >
                {TEST_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tw-test-title" className="bms-label">
                Test Title *
              </label>
              <input
                id="tw-test-title"
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="CIE-I Written Exam"
                className="bms-input mt-1"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="tw-test-date" className="bms-label">
                  Date
                </label>
                <input
                  id="tw-test-date"
                  type="date"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="tw-test-max" className="bms-label">
                  Max Marks
                </label>
                <input
                  id="tw-test-max"
                  type="number"
                  min={5}
                  max={100}
                  value={testMaxMarks}
                  onChange={(e) => setTestMaxMarks(Number(e.target.value))}
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="tw-test-syllabus" className="bms-label">
                Syllabus Coverage
              </label>
              <input
                id="tw-test-syllabus"
                type="text"
                required
                value={syllabusUnits}
                onChange={(e) => setSyllabusUnits(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <button type="submit" disabled={busy} className="bms-btn-primary w-full">
              {busy ? 'Creating...' : 'Create Test Log'}
            </button>
          </form>

          <section className="bms-card rounded-2xl p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE3] pb-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Score Students &amp; Add Remarks
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Marks &amp; remarks appear directly on each student&apos;s view-only course sheet
                </p>
              </div>
              {courseTestLogs.length > 0 && (
                <div>
                  <label htmlFor="tw-active-test" className="sr-only">
                    Select test log
                  </label>
                  <select
                    id="tw-active-test"
                    value={selectedTestLog?.id ?? ''}
                    onChange={(e) => setActiveTestId(e.target.value)}
                    className="bms-input w-auto text-xs font-semibold"
                  >
                    {courseTestLogs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.testType} — {t.title} ({t.maxMarks}M)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {!selectedTestLog ? (
              <div className="mt-4">
                <EmptyState
                  icon={<Award className="h-5 w-5" />}
                  title="No test logs created yet"
                  description="Create a Test Log on the left to start entering student marks and feedback."
                />
              </div>
            ) : courseStudents.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No enrolled students found"
                  description={`No signed-in students are enrolled in ${activeCourse.code} yet.`}
                />
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#EFECE3]">
                {courseStudents.map((stu) => {
                  const savedScore = testScores.find(
                    (s) => s.testLogId === selectedTestLog.id && s.studentId === stu.id
                  );
                  const draft = scoreDrafts[stu.id] ?? {
                    marks: savedScore?.marksObtained ?? 0,
                    remarks: savedScore?.remarks ?? '',
                  };
                  const pct = Math.round((draft.marks / selectedTestLog.maxMarks) * 100);
                  const grade = scoreToGrade(
                    calculateGradeTotal({
                      internalMarks: Math.round((pct / 100) * 30),
                      assignmentMarks: 16,
                      examMarks: 40,
                    })
                  );
                  return (
                    <div
                      key={stu.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0A1931]">{stu.name}</div>
                        <div className="font-mono text-xs text-slate-600">
                          {stu.rollOrStaffId} · Est. Grade {grade.letter}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          aria-label={`Marks for ${stu.name}`}
                          type="number"
                          min={0}
                          max={selectedTestLog.maxMarks}
                          value={draft.marks}
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({
                              ...prev,
                              [stu.id]: { ...draft, marks: Number(e.target.value) },
                            }))
                          }
                          className="bms-input w-20 py-1.5 font-mono text-xs"
                        />
                        <span className="font-mono text-xs text-slate-600">
                          / {selectedTestLog.maxMarks}
                        </span>
                        <input
                          aria-label={`Remarks for ${stu.name}`}
                          type="text"
                          value={draft.remarks}
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({
                              ...prev,
                              [stu.id]: { ...draft, remarks: e.target.value },
                            }))
                          }
                          placeholder="Faculty remarks..."
                          className="bms-input w-44 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveStudentTestScore(stu)}
                          className="bms-btn-primary py-1.5"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ATTENDANCE REGISTER */}
      {activeTab === 'attendance' && (
        <section className="bms-card rounded-2xl p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EFECE3] pb-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="tw-att-date" className="bms-label">
                  Session Date
                </label>
                <input
                  id="tw-att-date"
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="bms-input mt-1 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="tw-att-day" className="bms-label">
                  Day
                </label>
                <select
                  id="tw-att-day"
                  value={attDay}
                  onChange={(e) => setAttDay(e.target.value as AttendanceRecord['day'])}
                  className="bms-input mt-1 py-1.5 text-xs"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tw-att-slot" className="bms-label">
                  Session Slot Label
                </label>
                <input
                  id="tw-att-slot"
                  type="text"
                  value={attSlotLabel}
                  onChange={(e) => setAttSlotLabel(e.target.value)}
                  className="bms-input mt-1 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || courseStudents.length === 0}
                onClick={() => handleBatchAttendanceSave(true)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-emerald-700 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-50"
              >
                Mark All Present &amp; Save
              </button>
              <button
                type="button"
                disabled={busy || courseStudents.length === 0}
                onClick={() => handleBatchAttendanceSave(false)}
                className="bms-btn-primary"
              >
                Save Register ({courseStudents.length})
              </button>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#EFECE3]">
            {courseStudents.map((stu) => {
              const summary = calculateCourseAttendance(attendance, stu.id, activeCourse.id);
              const val = attDrafts[stu.id] ?? 'present';
              return (
                <div
                  key={stu.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-semibold text-[#0A1931]">{stu.name}</div>
                    <div className="font-mono text-xs text-slate-600">
                      {stu.rollOrStaffId} · Cumulative{' '}
                      <span
                        className={summary.isShortage ? 'font-bold text-red-700' : 'text-emerald-700'}
                      >
                        {summary.effectivePercent}%
                      </span>{' '}
                      ({summary.effectivePresent}/{summary.totalSessions})
                      {summary.isShortage && (
                        <span className="ml-2 inline-flex items-center gap-1 text-red-700">
                          <AlertTriangle className="h-3 w-3" /> Shortage
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {(['present', 'absent'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setAttDrafts((prev) => ({ ...prev, [stu.id]: status }))}
                        className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                          val === status
                            ? status === 'present'
                              ? 'bg-emerald-700 text-white'
                              : 'bg-red-700 text-white'
                            : 'border border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: EXTRA CLASS SCHEDULER */}
      {activeTab === 'extra' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleScheduleExtraClass}
            className="bms-card space-y-4 rounded-2xl p-6 lg:col-span-6"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Schedule Extra Class in Verified Empty Slot
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="tw-ex-date" className="bms-label">
                  Date *
                </label>
                <input
                  id="tw-ex-date"
                  type="date"
                  required
                  value={extraDate}
                  onChange={(e) => setExtraDate(e.target.value)}
                  className="bms-input mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="tw-ex-day" className="bms-label">
                  Weekday *
                </label>
                <select
                  id="tw-ex-day"
                  value={extraDay}
                  onChange={(e) => setExtraDay(e.target.value as ExtraClassSession['day'])}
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
                <label htmlFor="tw-ex-room" className="bms-label">
                  Room *
                </label>
                <input
                  id="tw-ex-room"
                  type="text"
                  required
                  value={extraRoom}
                  onChange={(e) => setExtraRoom(e.target.value)}
                  className="bms-input mt-1 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="bms-label">
                Select Free Timetable Slot (Clashes Locked Automatically)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {emptySlotChoices.map((slot) => (
                  <button
                    key={slot.startHour}
                    type="button"
                    disabled={!slot.available}
                    title={slot.conflictReason ?? 'Available slot'}
                    onClick={() => setSelectedStartHour(slot.startHour)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      selectedStartHour === slot.startHour
                        ? 'border-[#0F274A] bg-[#0F274A] text-white'
                        : slot.available
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-600'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    <div className="font-mono font-bold">{slot.label}</div>
                    <div className="truncate text-[10px]">
                      {slot.available ? 'Free Slot' : slot.conflictReason}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="tw-ex-topic" className="bms-label">
                Lecture / Tutorial Topic *
              </label>
              <input
                id="tw-ex-topic"
                type="text"
                required
                value={extraTopic}
                onChange={(e) => setExtraTopic(e.target.value)}
                placeholder="CIE-II Revision & Problem Solving"
                className="bms-input mt-1"
              />
            </div>

            <button
              type="submit"
              disabled={busy || selectedStartHour === null}
              className="bms-btn-primary w-full"
            >
              Confirm Extra Class
            </button>
          </form>

          <section className="bms-card rounded-2xl p-6 lg:col-span-6">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Scheduled Extra Classes ({courseExtraClasses.length})
            </h2>
            <div className="mt-4 divide-y divide-[#EFECE3]">
              {courseExtraClasses.length === 0 ? (
                <EmptyState
                  icon={<CalendarPlus className="h-5 w-5" />}
                  title="No extra classes scheduled yet"
                  description="Pick an open timetable slot on the left to schedule an extra session for this section."
                />
              ) : (
                courseExtraClasses.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="font-semibold text-[#0A1931]">{ex.topic}</div>
                      <div className="font-mono text-xs text-slate-600">
                        {ex.date} ({ex.day}) · {ex.startHour}:00–{ex.endHour}:00 · {ex.room}
                      </div>
                    </div>
                    {ex.status === 'scheduled' ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateExtraClassStatus(ex.id, 'completed')}
                          className="min-h-[34px] rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateExtraClassStatus(ex.id, 'cancelled')}
                          className="min-h-[34px] rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono text-xs font-bold uppercase text-slate-600">
                        {ex.status}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: COURSE RESOURCES */}
      {activeTab === 'resources' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleResourceSubmit}
            className="bms-card space-y-4 rounded-2xl p-6 lg:col-span-5"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Upload Section Course Resource
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="tw-res-type" className="bms-label">
                  Resource Type
                </label>
                <select
                  id="tw-res-type"
                  value={resType}
                  onChange={(e) => setResType(e.target.value as ResourceType)}
                  className="bms-input mt-1 text-xs"
                >
                  {RESOURCE_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tw-res-sec" className="bms-label">
                  Target Section
                </label>
                <input
                  id="tw-res-sec"
                  type="text"
                  value={resSection}
                  onChange={(e) => setResSection(e.target.value)}
                  placeholder="A or ALL"
                  className="bms-input mt-1 font-mono text-xs uppercase"
                />
              </div>
            </div>
            <div>
              <label htmlFor="tw-res-title" className="bms-label">
                Title *
              </label>
              <input
                id="tw-res-title"
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="tw-res-summary" className="bms-label">
                Summary *
              </label>
              <input
                id="tw-res-summary"
                type="text"
                required
                value={resSummary}
                onChange={(e) => setResSummary(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="tw-res-content" className="bms-label">
                Study Notes / Instructions *
              </label>
              <textarea
                id="tw-res-content"
                rows={3}
                required
                value={resContent}
                onChange={(e) => setResContent(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="tw-res-url" className="bms-label">
                PDF / Drive URL (Optional)
              </label>
              <input
                id="tw-res-url"
                type="url"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <button type="submit" disabled={busy} className="bms-btn-primary w-full">
              Publish Course Resource
            </button>
          </form>

          <section className="bms-card rounded-2xl p-6 lg:col-span-7">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Published Resources for {activeCourse.code} ({courseResources.length})
            </h2>
            <div className="mt-4 divide-y divide-[#EFECE3]">
              {courseResources.length === 0 ? (
                <EmptyState
                  icon={<FilePlus2 className="h-5 w-5" />}
                  title="No course resources uploaded yet"
                  description="Upload lecture slides, lab manuals, or question banks using the form on the left."
                />
              ) : (
                courseResources.map((note) => (
                  <div key={note.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0A1931]">{note.title}</span>
                      <span className="font-mono text-xs text-slate-600">
                        Sec {note.section ?? 'ALL'} · {note.resourceType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{note.summary}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
