import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateCourseAttendance,
  canActorProcessDocument,
  detectTimetableConflict,
  getAssignedCoursesForTeacher,
  getRegisteredCoursesForStudent,
  isLoanOverdue,
  isValidBmsceUsn,
} from '../lib/campusRules';
import {
  ALL_DEMO_ROLE_CATEGORIES,
  createInitialDemoState,
  DEMO_PERSONAS,
} from './bmsceSampleData';

test('DEMO_PERSONAS covers every single BMSCE role category', () => {
  const coveredRoles = new Set(DEMO_PERSONAS.map((p) => p.user.role));
  for (const role of ALL_DEMO_ROLE_CATEGORIES) {
    assert.equal(coveredRoles.has(role), true, `Missing demo persona for role: ${role}`);
  }
  const adminUnits = new Set(
    DEMO_PERSONAS.filter((p) => p.user.role === 'admin').map((p) => p.user.adminUnit)
  );
  assert.equal(adminUnits.has('Academic'), true);
  assert.equal(adminUnits.has('Finance'), true);
});

test('createInitialDemoState populates every CampusState collection with valid, interconnected sample data', () => {
  const state = createInitialDemoState();
  const safeIdRegex = /^[a-zA-Z0-9_-]+$/;

  assert.ok(state.customDepartments.length >= 2);
  assert.ok(state.authorizedAccounts.length >= 15);
  assert.ok(state.users.length >= 15);
  assert.ok(state.courses.length >= 10);
  assert.ok(state.extraClasses.length >= 3);
  assert.ok(state.testLogs.length >= 5);
  assert.ok(state.testScores.length >= 8);
  assert.ok(state.grades.length >= 8);
  assert.ok(state.attendance.length >= 30);
  assert.ok(state.events.length >= 5);
  assert.ok(state.registrations.length >= 3);
  assert.ok(state.activityLedger.length >= 3);
  assert.ok(state.documentRequests.length >= 7);
  assert.ok(state.adminOfficeRecords.length >= 6);
  assert.ok(state.libraryBooks.length >= 10);
  assert.ok(state.libraryLoans.length >= 5);
  assert.ok(state.referenceNotes.length >= 8);
  assert.ok(state.announcements.length >= 5);
  assert.ok(state.placementDrives.length >= 4);
  assert.ok(state.issues.length >= 4);
  assert.ok(state.suggestions.length >= 4);

  // Verify student USNs & course enrollment links
  const students = state.users.filter((u) => u.role === 'student');
  for (const stu of students) {
    assert.equal(isValidBmsceUsn(stu.rollOrStaffId), true, `Invalid USN for ${stu.name}`);
    const enrolled = getRegisteredCoursesForStudent(state.courses, stu);
    assert.ok(enrolled.length >= 2, `Expected registered courses for ${stu.name}`);
  }

  // Verify Faculty has assigned courses
  const facultyPersona = DEMO_PERSONAS.find((p) => p.user.role === 'faculty')!;
  assert.ok(getAssignedCoursesForTeacher(state.courses, facultyPersona.user).length >= 3);

  // Verify regular courses have zero schedule/faculty clashes
  for (const course of state.courses) {
    assert.match(course.id, safeIdRegex);
    for (const slot of course.schedule) {
      const conflict = detectTimetableConflict({
        courses: state.courses,
        candidateCourseId: course.id,
        department: course.department,
        semester: course.semester,
        section: course.section ?? 'ALL',
        facultyId: course.facultyId,
        day: slot.day,
        startHour: slot.startHour,
        endHour: slot.endHour,
      });
      assert.equal(conflict, null, `Unexpected timetable conflict on ${course.code}: ${conflict}`);
    }
  }

  // Verify HOD & Proctor shortage watch has at least 1 real shortage student (<75%)
  const rohan = state.users.find((u) => u.id === 'demo-student-2')!;
  const rohanOs = calculateCourseAttendance(state.attendance, rohan.id, 'crs-cs51');
  assert.equal(rohanOs.isShortage, true);

  // Verify Document Requests cover all 4 approval pipeline stages + terminal stages
  const stages = new Set(state.documentRequests.map((d) => d.currentStage));
  for (const stage of ['proctor', 'hod', 'principal', 'admin', 'issued', 'returned'] as const) {
    assert.equal(stages.has(stage), true, `Missing document stage: ${stage}`);
  }

  // Verify demo Proctor, HOD, Principal, Academic Admin & Finance Admin each have actionable queue items
  for (const personaId of [
    'persona-proctor',
    'persona-hod',
    'persona-principal',
    'persona-admin-academic',
    'persona-admin-finance',
  ]) {
    const actor = DEMO_PERSONAS.find((p) => p.id === personaId)!.user;
    const actionable = state.documentRequests.filter((req) => canActorProcessDocument(req, actor));
    assert.ok(actionable.length >= 1, `Expected actionable document queue for ${personaId}`);
  }

  // Verify at least 1 overdue loan exists for Library Faculty overdue alert & No-Dues audit
  assert.ok(state.libraryLoans.some((loan) => isLoanOverdue(loan)));

  // Verify anonymous suggestions contain ZERO student identity fields
  for (const sug of state.suggestions) {
    const raw = sug as unknown as Record<string, unknown>;
    assert.equal(raw.studentId, undefined);
    assert.equal(raw.studentName, undefined);
    assert.equal(raw.studentUsn, undefined);
    assert.equal(raw.email, undefined);
    assert.equal(raw.uid, undefined);
  }
});
