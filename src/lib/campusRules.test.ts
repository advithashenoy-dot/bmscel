import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  buildAnonymousSuggestionPayload,
  buildProvisionalMemberId,
  calculateCgpa,
  calculateCourseAttendance,
  canAccessWebsiteManager,
  canActorProcessDocument,
  canManageAcademicGovernance,
  canTeacherManageCourse,
  checkPlacementEligibility,
  computeLibraryClearanceSummary,
  confirmEventParticipation,
  deriveSemesterFromPassingYear,
  detectTimetableConflict,
  emailToAccountKey,
  evaluateLoginAccess,
  filterAdminRecordsByUnit,
  findEmptyTimetableSlots,
  getAssignedCoursesForTeacher,
  getRegisteredCoursesForStudent,
  isLibraryDepartmentUser,
  isLoanOverdue,
  isValidBmsceUsn,
  isWebsiteManagerEmail,
  normalizeDepartmentCode,
  PENDING_GOOGLE_NAME,
  processDocumentDecision,
  resolveGoogleSyncedName,
  routeDocumentToAdminUnit,
  scoreEventForStudent,
  scoreToGrade,
  STANDARD_DOCUMENTS_BY_DEPARTMENT,
  validateLibraryCartAdd,
} from './campusRules';
import {
  getAdminUnitProfile,
  getDepartmentInfo,
  mergeAcademicDepartments,
  mergeAdminDepartments,
} from '../data/bmsceCatalog';
import {
  SAMPLE_LIBRARY_BOOKS,
  SAMPLE_LIBRARY_GUIDES,
} from '../data/bmsceLibrarySampleData';
import type {
  AdminOfficeRecord,
  AttendanceRecord,
  AuthorizedAccount,
  CampusEvent,
  CampusUser,
  Course,
  DocumentRequest,
  EventRegistration,
  ExtraClassSession,
  GradeRecord,
  LibraryBook,
  LibraryLoan,
  PlacementDrive,
} from '../types/campus';

const studentUser: CampusUser = {
  id: 'u-stu-1',
  name: 'Rohan Kulkarni',
  rollOrStaffId: '1BM23CS112',
  role: 'student',
  designation: 'B.E. Student · Sem 5',
  department: 'CSE',
  majorGroup: 'AI & Machine Learning',
  semester: 5,
  assignedProctorId: 'u-proc-1',
  skills: ['Python', 'Machine Learning', 'TypeScript'],
  interests: ['Hackathons', 'Systems'],
  activityPointsTarget: 100,
  titleLabel: 'BMSCE Student',
};

const proctorUser: CampusUser = {
  id: 'u-proc-1',
  name: 'Dr. Kavitha Rao',
  rollOrStaffId: 'BMS-FAC-204',
  role: 'proctor',
  designation: 'Associate Professor & Proctor',
  department: 'CSE',
  majorGroup: 'AI & Machine Learning',
  skills: [],
  interests: [],
  activityPointsTarget: 0,
  titleLabel: 'Faculty Proctor',
};

const hodUser: CampusUser = {
  id: 'u-hod-1',
  name: 'Dr. Suresh Babu',
  rollOrStaffId: 'BMS-HOD-01',
  role: 'hod',
  designation: 'Professor & HOD, CSE',
  department: 'CSE',
  majorGroup: 'All Tracks',
  skills: [],
  interests: [],
  activityPointsTarget: 0,
  titleLabel: 'Head of Department',
};

const principalUser: CampusUser = {
  id: 'u-prin-1',
  name: 'Dr. Bheemsha Arya',
  rollOrStaffId: 'BMS-PRIN-01',
  role: 'principal',
  designation: 'Principal, BMSCE',
  department: 'CSE',
  majorGroup: 'Institution',
  skills: [],
  interests: [],
  activityPointsTarget: 0,
  titleLabel: 'Principal, BMSCE',
};

const adminAcademicUser: CampusUser = {
  id: 'u-adm-1',
  name: 'Meenakshi Deshpande',
  rollOrStaffId: 'BMS-ADM-09',
  role: 'admin',
  designation: 'Academic Section Officer',
  department: 'CSE',
  majorGroup: 'Academic Section',
  adminUnit: 'Academic',
  skills: [],
  interests: [],
  activityPointsTarget: 0,
  titleLabel: 'Administrative Officer',
};

describe('Website Manager & Allowlist Access Control', () => {
  it('restricts Website Manager UI exclusively to advithashenoy@gmail.com', () => {
    assert.equal(isWebsiteManagerEmail('advithashenoy@gmail.com'), true);
    assert.equal(isWebsiteManagerEmail('  ADVITHASHENOY@GMAIL.COM '), true);
    assert.equal(isWebsiteManagerEmail('other.admin@bmsce.ac.in'), false);
    assert.equal(canAccessWebsiteManager('advithashenoy@gmail.com', 'website_manager'), true);
    assert.equal(canAccessWebsiteManager('other.admin@bmsce.ac.in', 'website_manager'), false);
    assert.equal(canAccessWebsiteManager('advithashenoy@gmail.com', 'student'), false);
  });

  it('normalizes email addresses to Firestore-safe deterministic keys', () => {
    assert.equal(emailToAccountKey('AdvithaShenoy@gmail.com'), 'advithashenoy_gmail_com');
    assert.equal(emailToAccountKey('priya.cs23@bmsce.ac.in'), 'priya_cs23_bmsce_ac_in');
  });

  it('grants login access only to Website Manager or active allowlisted database accounts', () => {
    const managerDecision = evaluateLoginAccess('advithashenoy@gmail.com', true, null);
    assert.equal(managerDecision.granted, true);
    if (managerDecision.granted) {
      assert.equal(managerDecision.role, 'website_manager');
    }

    const deniedMissing = evaluateLoginAccess('unknown@bmsce.ac.in', true, null);
    assert.deepEqual(deniedMissing, { granted: false, reason: 'not_provisioned' });

    const activeAccount: AuthorizedAccount = {
      id: 'rohan_bmsce_ac_in',
      email: 'rohan@bmsce.ac.in',
      name: 'Rohan Kulkarni',
      rollOrStaffId: '1BM23CS112',
      role: 'hod',
      designation: 'Professor & HOD, CSE',
      department: 'CSE',
      majorGroup: 'AI & Machine Learning',
      activityPointsTarget: 0,
      status: 'active',
      grantedBy: 'advithashenoy@gmail.com',
      createdAt: '2026-04-01T00:00:00Z',
      updatedAt: '2026-04-01T00:00:00Z',
    };

    const grantedHod = evaluateLoginAccess('rohan@bmsce.ac.in', true, activeAccount);
    assert.equal(grantedHod.granted, true);
    if (grantedHod.granted) {
      assert.equal(grantedHod.role, 'hod');
    }

    const deniedRevoked = evaluateLoginAccess('rohan@bmsce.ac.in', true, {
      ...activeAccount,
      status: 'revoked',
    });
    assert.deepEqual(deniedRevoked, { granted: false, reason: 'revoked' });

    const deniedUnverified = evaluateLoginAccess('rohan@bmsce.ac.in', false, activeAccount);
    assert.deepEqual(deniedUnverified, { granted: false, reason: 'unverified_email' });
  });
});

describe('BMSCE Campus Rules', () => {
  it('validates authentic BMSCE USN formats', () => {
    assert.equal(isValidBmsceUsn('1BM23CS042'), true);
    assert.equal(isValidBmsceUsn('1BM22ISE108'), true);
    assert.equal(isValidBmsceUsn('INVALID123'), false);
  });

  it('routes BMSCE document types to the right administrative office', () => {
    assert.equal(routeDocumentToAdminUnit('Official VTU Grade Transcript'), 'Academic');
    assert.equal(routeDocumentToAdminUnit('Fee Clearance & Scholarship Letter'), 'Finance');
    assert.equal(routeDocumentToAdminUnit('BMSCE Portal & Smart ID Reset'), 'Data Center');
    assert.equal(routeDocumentToAdminUnit('Transfer & Migration Certificate'), 'Admissions');
    assert.equal(routeDocumentToAdminUnit('Bonafide & Study Certificate'), 'Administrative');
  });

  it('enforces the 4-stage Proctor -> HOD -> Principal -> Concerned Admin pipeline with BMSCE certificate issuance', () => {
    let req: DocumentRequest = {
      id: 'doc-1',
      referenceNo: 'BMS-DOC-2026-4091',
      studentId: studentUser.id,
      studentName: studentUser.name,
      studentRollId: studentUser.rollOrStaffId,
      department: 'CSE',
      majorGroup: 'AI & Machine Learning',
      documentType: 'Official VTU Grade Transcript',
      targetAdminUnit: 'Academic',
      purpose: 'Summer research internship application at IISc Bengaluru.',
      urgency: 'Standard',
      assignedProctorId: proctorUser.id,
      currentStage: 'proctor',
      createdAt: '2026-04-01T09:00:00Z',
      updatedAt: '2026-04-01T09:00:00Z',
      history: [],
    };

    assert.equal(canActorProcessDocument(req, hodUser), false);
    assert.equal(canActorProcessDocument(req, proctorUser), true);

    req = processDocumentDecision(req, proctorUser, 'approve', 'Verified attendance.', '2026-04-01T10:00:00Z');
    assert.equal(req.currentStage, 'hod');

    req = processDocumentDecision(req, hodUser, 'approve', 'Endorsed by CSE HOD.', '2026-04-01T11:00:00Z');
    assert.equal(req.currentStage, 'principal');

    req = processDocumentDecision(req, principalUser, 'approve', 'Approved.', '2026-04-01T12:00:00Z');
    assert.equal(req.currentStage, 'admin');

    req = processDocumentDecision(req, adminAcademicUser, 'approve', 'Transcript sealed.', '2026-04-01T13:00:00Z');
    assert.equal(req.currentStage, 'issued');
    assert.equal(req.issuedCertificateCode, 'BMSCE-ACA-4091');
    assert.equal(canActorProcessDocument(req, adminAcademicUser), false);
  });

  it('calculates VTU 10-point CGPA accurately', () => {
    assert.deepEqual(scoreToGrade(92), { letter: 'O', points: 10 });
    assert.deepEqual(scoreToGrade(74), { letter: 'A', points: 8 });
    assert.deepEqual(scoreToGrade(44), { letter: 'P', points: 4 });

    const courses: Course[] = [
      {
        id: 'c1',
        code: '22CS5PCML',
        title: 'Machine Learning',
        department: 'CSE',
        majorGroup: 'AI & Machine Learning',
        semester: 5,
        credits: 4,
        facultyId: 'f1',
        facultyName: 'Dr. Rao',
        schedule: [],
      },
      {
        id: 'c2',
        code: '22CS5PCOS',
        title: 'Operating Systems',
        department: 'CSE',
        majorGroup: 'Systems',
        semester: 5,
        credits: 3,
        facultyId: 'f2',
        facultyName: 'Prof. Nair',
        schedule: [],
      },
    ];

    const grades: GradeRecord[] = [
      {
        id: 'g1',
        studentId: studentUser.id,
        studentName: studentUser.name,
        studentUsn: studentUser.rollOrStaffId,
        courseId: 'c1',
        department: 'CSE',
        internalMarks: 28,
        assignmentMarks: 19,
        examMarks: 45,
        updatedAt: '2026-04-01',
        updatedBy: 'Dr. Rao',
      },
      {
        id: 'g2',
        studentId: studentUser.id,
        studentName: studentUser.name,
        studentUsn: studentUser.rollOrStaffId,
        courseId: 'c2',
        department: 'CSE',
        internalMarks: 22,
        assignmentMarks: 16,
        examMarks: 36,
        updatedAt: '2026-04-01',
        updatedBy: 'Prof. Nair',
      },
    ];

    assert.equal(calculateCgpa(grades, courses), 9.14);
  });

  it('awards compensatory attendance and activity points idempotently on event confirmation', () => {
    const course: Course = {
      id: 'c-os',
      code: '22CS5PCOS',
      title: 'Operating Systems',
      department: 'CSE',
      majorGroup: 'Systems',
      semester: 5,
      credits: 4,
      facultyId: 'f1',
      facultyName: 'Prof. Nair',
      schedule: [{ day: 'Thu', startHour: 10, endHour: 12, room: 'PJB-304' }],
    };

    const event: CampusEvent = {
      id: 'ev-phaseshift',
      title: 'Phase Shift AI Hackathon',
      category: 'Phase Shift (Tech Fest)',
      department: 'CSE',
      date: '2026-11-12',
      day: 'Thu',
      startHour: 9,
      endHour: 13,
      venue: 'BMSCE Auditorium, Bull Temple Road',
      organizerId: 'f1',
      organizerName: 'Dr. Kavitha Rao',
      activityPoints: 20,
      capacity: 150,
      registeredCount: 1,
      skillTags: ['Python', 'Machine Learning'],
      interestTags: ['Hackathons'],
      description: 'Annual BMSCE Phase Shift technical hackathon.',
    };

    const match = scoreEventForStudent(event, studentUser, [], 40);
    assert.ok(match.score >= 85);

    const reg: EventRegistration = {
      id: 'reg-1',
      eventId: event.id,
      studentId: studentUser.id,
      studentName: studentUser.name,
      studentUsn: studentUser.rollOrStaffId,
      studentDepartment: 'CSE',
      registeredAt: '2026-11-01T10:00:00Z',
      status: 'registered',
      awardedPoints: 0,
      compensatoryCourseIds: [],
    };

    const res1 = confirmEventParticipation({
      registration: reg,
      event,
      enrolledCourses: [course],
      existingAttendance: [],
      existingLedger: [],
      organizerName: 'Dr. Kavitha Rao',
      timestampIso: '2026-11-12T14:00:00Z',
    });

    assert.equal(res1.updatedRegistration.status, 'confirmed');
    assert.equal(res1.newAttendanceRecords.length, 1);
    assert.equal(res1.newAttendanceRecords[0].status, 'compensatory');
    assert.equal(res1.newLedgerEntry?.points, 20);

    const summary = calculateCourseAttendance(
      [
        {
          id: 'a1',
          studentId: studentUser.id,
          courseId: course.id,
          date: '2026-11-05',
          day: 'Thu',
          slotLabel: 'Thu 10:00–12:00',
          status: 'absent',
          markedBy: 'Prof. Nair',
        },
        ...res1.newAttendanceRecords,
      ] as AttendanceRecord[],
      studentUser.id,
      course.id
    );
    assert.equal(summary.compensatoryCount, 1);
    assert.equal(summary.effectivePercent, 50);
    assert.equal(summary.isShortage, true);

    const res2 = confirmEventParticipation({
      registration: res1.updatedRegistration,
      event,
      enrolledCourses: [course],
      existingAttendance: res1.newAttendanceRecords,
      existingLedger: res1.newLedgerEntry ? [res1.newLedgerEntry] : [],
      organizerName: 'Dr. Kavitha Rao',
      timestampIso: '2026-11-12T15:00:00Z',
    });
    assert.equal(res2.newAttendanceRecords.length, 0);
    assert.equal(res2.newLedgerEntry, null);
  });

  it('enforces Central Library borrowing limits and placement eligibility', () => {
    const book: LibraryBook = {
      id: 'bk-1',
      isbn: '978-0262033848',
      title: 'Introduction to Algorithms',
      author: 'Cormen et al.',
      department: 'CSE',
      subject: 'Algorithms',
      shelfLocation: 'Rack CS-04',
      format: 'Textbook',
      totalCopies: 3,
      availableCopies: 2,
      publicationYear: 2022,
    };
    const activeLoans: LibraryLoan[] = [
      {
        id: 'ln-1',
        bookId: 'bk-other',
        bookTitle: 'Operating Systems',
        isbn: '978-1119800361',
        studentId: studentUser.id,
        studentName: studentUser.name,
        borrowedAt: '2026-04-01',
        dueDate: addDaysIso('2026-04-01', 14),
        status: 'borrowed',
        renewalCount: 0,
      },
    ];
    assert.equal(validateLibraryCartAdd([], activeLoans, book, studentUser.id).ok, true);
    assert.equal(addDaysIso('2026-04-01', 14), '2026-04-15');

    const drive: PlacementDrive = {
      id: 'pl-1',
      company: 'Atlassian Bengaluru',
      roleTitle: 'Software Development Engineer',
      packageLabel: '28 LPA',
      driveDate: '2026-09-18',
      location: 'BMSCE Placement Auditorium',
      eligibleDepartments: ['CSE', 'ISE', 'ECE'],
      minCgpa: 8.0,
      minActivityPoints: 50,
      skillsPreferred: ['TypeScript'],
      applicants: [],
      shortlisted: [],
      status: 'Open',
    };
    assert.equal(checkPlacementEligibility(drive, studentUser, 8.6, 60).eligible, true);
    assert.equal(checkPlacementEligibility(drive, studentUser, 7.5, 40).eligible, false);
  });

  it('filters registered courses by student department, semester, and section', () => {
    const stuSecA: CampusUser = { ...studentUser, semester: 5, section: 'A' };
    const courses: Course[] = [
      {
        id: 'c-sec-a',
        code: '22CS5PCOS',
        title: 'Operating Systems',
        department: 'CSE',
        majorGroup: 'Systems',
        semester: 5,
        section: 'A',
        credits: 4,
        facultyId: 'f1',
        facultyName: 'Dr. Nair',
        schedule: [],
      },
      {
        id: 'c-sec-b',
        code: '22CS5PCOS',
        title: 'Operating Systems (Sec B)',
        department: 'CSE',
        majorGroup: 'Systems',
        semester: 5,
        section: 'B',
        credits: 4,
        facultyId: 'f2',
        facultyName: 'Prof. Rao',
        schedule: [],
      },
      {
        id: 'c-all',
        code: '22CS5OEAI',
        title: 'Applied AI Elective',
        department: 'CSE',
        majorGroup: 'AI',
        semester: 5,
        section: 'ALL',
        credits: 3,
        facultyId: 'f3',
        facultyName: 'Dr. Menon',
        schedule: [],
      },
      {
        id: 'c-sem-3',
        code: '22CS3PCDS',
        title: 'Data Structures',
        department: 'CSE',
        majorGroup: 'Core',
        semester: 3,
        section: 'A',
        credits: 4,
        facultyId: 'f4',
        facultyName: 'Prof. Shetty',
        schedule: [],
      },
    ];

    const registered = getRegisteredCoursesForStudent(courses, stuSecA);
    assert.deepEqual(
      registered.map((c) => c.id),
      ['c-sec-a', 'c-all']
    );
  });

  it('orders standard documents cleanly under all 5 concerned administrative departments and guarantees anonymous suggestions have zero identity fields', () => {
    assert.deepEqual(
      STANDARD_DOCUMENTS_BY_DEPARTMENT.map((g) => g.unit),
      ['Academic', 'Administrative', 'Finance', 'Data Center', 'Admissions']
    );
    assert.ok(STANDARD_DOCUMENTS_BY_DEPARTMENT.every((g) => g.documents.length >= 2));

    const payload = buildAnonymousSuggestionPayload({
      category: 'Library & Study Spaces',
      departmentScope: 'All Departments',
      title: 'Extend Central Library evening hours during CIE week',
      message: 'Keeping the reading hall open until 10 PM during internals helps hostellers and day scholars.',
    });
    assert.equal('studentId' in payload, false);
    assert.equal('email' in payload, false);
    assert.equal('authorName' in payload, false);
    assert.equal(payload.status, 'submitted');
  });

  it('derives semester from student year of passing, syncs Google account name, and merges custom branches & admin departments', () => {
    // Dec 2026 (odd term): Batch of 2028 is in Sem 5; Batch of 2027 is in Sem 7
    const dec2026 = new Date('2026-12-13T10:00:00Z');
    assert.equal(deriveSemesterFromPassingYear(2028, dec2026), 5);
    assert.equal(deriveSemesterFromPassingYear(2027, dec2026), 7);
    assert.equal(deriveSemesterFromPassingYear(2030, dec2026), 1);

    // Google account name sync automatically fills pending student accounts
    assert.equal(
      resolveGoogleSyncedName({
        accountName: PENDING_GOOGLE_NAME,
        googleDisplayName: 'Ananya Deshpande',
        email: 'ananya.cs24@bmsce.ac.in',
        preferGoogleName: true,
      }),
      'Ananya Deshpande'
    );

    // Teaching faculty manually named by Website Manager keeps manager-entered name unless auto-sync enabled
    assert.equal(
      resolveGoogleSyncedName({
        accountName: 'Dr. Kavitha Rao',
        googleDisplayName: 'Kavitha R',
        email: 'kavitha.cse@bmsce.ac.in',
        preferGoogleName: false,
      }),
      'Dr. Kavitha Rao'
    );

    assert.equal(normalizeDepartmentCode(' ai-ml 2026 '), 'AI-ML2026');
    const provisionalUsn = buildProvisionalMemberId({
      role: 'student',
      department: 'AIML',
      passingYear: 2028,
      section: 'A',
      email: 'student.aiml@gmail.com',
    });
    assert.match(provisionalUsn, /^1BM24AIM\d{3}$/);

    // Custom academic branch & administrative department merge cleanly with built-ins
    const mergedAcademic = mergeAcademicDepartments([
      {
        id: 'academic_AIML',
        kind: 'academic',
        code: 'AIML',
        name: 'Artificial Intelligence & Machine Learning',
        degree: 'B.E.',
        stream: 'Computing & AI',
        createdBy: 'advithashenoy@gmail.com',
        createdAt: '2026-12-13T00:00:00Z',
        updatedAt: '2026-12-13T00:00:00Z',
      },
    ]);
    assert.equal(mergedAcademic.length, 15);
    assert.ok(mergedAcademic.some((d) => d.code === 'AIML' && d.isCustom));

    const mergedAdmin = mergeAdminDepartments([
      {
        id: 'administrative_EXAM',
        kind: 'administrative',
        code: 'EXAM',
        name: 'Examination & Evaluation Cell',
        createdBy: 'advithashenoy@gmail.com',
        createdAt: '2026-12-13T00:00:00Z',
        updatedAt: '2026-12-13T00:00:00Z',
      },
    ]);
    assert.equal(mergedAdmin.length, 6);
    assert.ok(mergedAdmin.includes('Examination & Evaluation Cell'));
  });

  it('honors explicit student course choices (enrolledCourseIds), discovers empty timetable slots without clashes, and scopes admin office records', () => {
    const courses: Course[] = [
      {
        id: 'c1',
        code: '22CS5PCOS',
        title: 'Operating Systems',
        department: 'CSE',
        majorGroup: 'Systems',
        semester: 5,
        section: 'A',
        credits: 4,
        facultyId: 'f1',
        facultyName: 'Dr. Rao',
        facultyEmail: 'rao@bmsce.ac.in',
        schedule: [{ day: 'Mon', startHour: 9, endHour: 11, room: 'PJB-301' }],
      },
      {
        id: 'c2',
        code: '22CS5PCCN',
        title: 'Computer Networks',
        department: 'CSE',
        majorGroup: 'Systems',
        semester: 5,
        section: 'B',
        credits: 4,
        facultyId: 'f1',
        facultyName: 'Dr. Rao',
        facultyEmail: 'rao@bmsce.ac.in',
        schedule: [{ day: 'Mon', startHour: 11, endHour: 12, room: 'PJB-302' }],
      },
      {
        id: 'c3',
        code: '22CS5OEAI',
        title: 'Open Elective: Applied AI',
        department: 'ISE',
        majorGroup: 'AI',
        semester: 5,
        section: 'ALL',
        credits: 3,
        facultyId: 'f2',
        facultyName: 'Prof. Nair',
        schedule: [{ day: 'Tue', startHour: 14, endHour: 15, room: 'PJB-405' }],
      },
    ];

    // Student with explicit enrolledCourseIds gets exact chosen courses even across branches
    const customizedStudent: CampusUser = {
      ...studentUser,
      section: 'A',
      enrolledCourseIds: ['c1', 'c3'],
    };
    assert.deepEqual(
      getRegisteredCoursesForStudent(courses, customizedStudent).map((c) => c.id),
      ['c1', 'c3']
    );

    const teacherUser: CampusUser = {
      ...proctorUser,
      id: 'f1',
      email: 'rao@bmsce.ac.in',
      role: 'faculty',
    };
    assert.deepEqual(
      getAssignedCoursesForTeacher(courses, teacherUser).map((c) => c.id),
      ['c1', 'c2']
    );
    assert.equal(canTeacherManageCourse(courses[0], teacherUser), true);
    assert.equal(canTeacherManageCourse(courses[2], teacherUser), false);
    assert.equal(canTeacherManageCourse(courses[0], hodUser), true);
    assert.equal(canManageAcademicGovernance(adminAcademicUser), true);
    assert.equal(canManageAcademicGovernance(principalUser), true);
    assert.equal(canManageAcademicGovernance(hodUser), true);
    assert.equal(
      canManageAcademicGovernance({ ...adminAcademicUser, adminUnit: 'Finance' }),
      false
    );

    const extraClasses: ExtraClassSession[] = [
      {
        id: 'ex-1',
        courseId: 'c1',
        courseCode: '22CS5PCOS',
        courseTitle: 'Operating Systems',
        department: 'CSE',
        semester: 5,
        section: 'A',
        facultyId: 'f1',
        facultyName: 'Dr. Rao',
        date: '2026-12-14',
        day: 'Mon',
        startHour: 14,
        endHour: 15,
        room: 'PJB-301',
        topic: 'Deadlock Recovery Tutorial',
        status: 'scheduled',
        createdAt: '2026-12-13T09:00:00Z',
      },
    ];

    // Mon 9-10 & 10-11 occupied by CSE 5A regular; Mon 11-12 occupied by faculty f1 in Sec B; Mon 14-15 occupied by extra class
    const slots = findEmptyTimetableSlots({
      courses,
      extraClasses,
      department: 'CSE',
      semester: 5,
      section: 'A',
      day: 'Mon',
      date: '2026-12-14',
      facultyId: 'f1',
    });
    const byHour = Object.fromEntries(slots.map((s) => [s.startHour, s]));
    assert.equal(byHour[8].available, true);
    assert.equal(byHour[9].available, false);
    assert.equal(byHour[10].available, false);
    assert.equal(byHour[11].available, false);
    assert.equal(byHour[12].available, true);
    assert.equal(byHour[14].available, false);

    // Clash detection catches section & faculty overlap
    assert.ok(
      detectTimetableConflict({
        courses,
        department: 'CSE',
        semester: 5,
        section: 'A',
        facultyId: 'f9',
        day: 'Mon',
        startHour: 10,
        endHour: 11,
      })
    );
    assert.equal(
      detectTimetableConflict({
        courses,
        department: 'CSE',
        semester: 5,
        section: 'A',
        facultyId: 'f1',
        day: 'Wed',
        startHour: 10,
        endHour: 11,
      }),
      null
    );

    const records: AdminOfficeRecord[] = [
      {
        id: 'adm-1',
        adminUnit: 'Finance',
        recordType: 'Semester Tuition Fee Clearance',
        title: 'No-Dues Audit 1BM23CS112',
        referenceCode: 'FIN-2026-01',
        status: 'completed',
        details: 'All semester fees verified.',
        assignedToName: 'Accounts Officer',
        createdById: 'u-fin',
        createdByName: 'Accounts Officer',
        createdAt: '2026-12-13T10:00:00Z',
        updatedAt: '2026-12-13T10:00:00Z',
      },
      {
        id: 'adm-2',
        adminUnit: 'Data Center',
        recordType: 'Smart RFID Campus ID Issuance',
        title: 'RFID Print Batch Sem 5',
        referenceCode: 'DC-2026-09',
        status: 'pending',
        details: 'Print Smart ID card.',
        assignedToName: 'Data Center Lead',
        createdById: 'u-dc',
        createdByName: 'Data Center Lead',
        createdAt: '2026-12-13T10:00:00Z',
        updatedAt: '2026-12-13T10:00:00Z',
      },
    ];
    assert.equal(filterAdminRecordsByUnit(records, 'Finance').length, 1);
    assert.equal(filterAdminRecordsByUnit(records, 'Data Center').length, 1);
    assert.ok(getAdminUnitProfile('Finance').recordTypes.length >= 3);
    assert.ok(getAdminUnitProfile('Admissions').officeTitle.includes('Admissions'));
    assert.ok(getAdminUnitProfile('Library').officeTitle.includes('Central Library'));
  });

  it('supports Library Department faculty role, overdue/no-dues clearance audit, and valid sample resource seeds', () => {
    const libStaffId = buildProvisionalMemberId({
      role: 'librarian',
      department: 'LIB',
      email: 'chief.librarian@bmsce.ac.in',
    });
    assert.match(libStaffId, /^BMS-LIB-\d{3}$/);

    const librarianUser: CampusUser = {
      ...proctorUser,
      id: 'u-lib-1',
      role: 'librarian',
      department: 'LIB',
      titleLabel: 'Central Library Faculty',
    };
    const facultyInLibUser: CampusUser = {
      ...proctorUser,
      id: 'u-lib-2',
      role: 'faculty',
      department: 'LIB',
    };
    assert.equal(isLibraryDepartmentUser(librarianUser), true);
    assert.equal(isLibraryDepartmentUser(facultyInLibUser), true);
    assert.equal(isLibraryDepartmentUser(studentUser), false);
    assert.equal(getDepartmentInfo('LIB').code, 'LIB');

    const loans: LibraryLoan[] = [
      {
        id: 'ln-active',
        bookId: 'bk-1',
        bookTitle: 'Introduction to Algorithms',
        isbn: '978-0262046305',
        studentId: studentUser.id,
        studentName: studentUser.name,
        borrowedAt: '2026-11-01',
        dueDate: '2026-11-15',
        status: 'borrowed',
        renewalCount: 0,
      },
      {
        id: 'ln-returned',
        bookId: 'bk-2',
        bookTitle: 'Operating System Concepts',
        isbn: '978-1119800361',
        studentId: studentUser.id,
        studentName: studentUser.name,
        borrowedAt: '2026-10-01',
        dueDate: '2026-10-15',
        returnedAt: '2026-10-12',
        status: 'returned',
        renewalCount: 0,
      },
    ];

    assert.equal(isLoanOverdue(loans[0], '2026-12-13'), true);
    assert.equal(isLoanOverdue(loans[0], '2026-11-10'), false);
    assert.equal(isLoanOverdue(loans[1], '2026-12-13'), false);

    const clearanceBlocked = computeLibraryClearanceSummary(loans, studentUser.id, '2026-12-13');
    assert.deepEqual(clearanceBlocked, {
      activeCount: 1,
      overdueCount: 1,
      eligibleForNoDues: false,
    });

    const clearanceOk = computeLibraryClearanceSummary([loans[1]], studentUser.id, '2026-12-13');
    assert.deepEqual(clearanceOk, {
      activeCount: 0,
      overdueCount: 0,
      eligibleForNoDues: true,
    });

    // Verify sample library resources respect schema & quota constraints (<= 10 books, valid copy counts)
    assert.equal(SAMPLE_LIBRARY_BOOKS.length, 10);
    assert.ok(SAMPLE_LIBRARY_BOOKS.every((b) => b.totalCopies >= b.availableCopies && b.isbn.length >= 5));
    assert.equal(SAMPLE_LIBRARY_GUIDES.length, 4);
  });
});
