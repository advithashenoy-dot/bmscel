import { WEBSITE_MANAGER_EMAIL } from '../data/bmsceCatalog';
import type {
  ActivityLedgerEntry,
  AdminOfficeRecord,
  AdminUnit,
  AttendanceRecord,
  AuthorizedAccount,
  CampusEvent,
  CampusUser,
  Course,
  DocumentRequest,
  DocumentStage,
  DocumentType,
  EventRegistration,
  ExtraClassSession,
  GradeRecord,
  LibraryBook,
  LibraryLoan,
  PlacementDrive,
  UserRole,
} from '../types/campus';

export const MAX_ACTIVE_LIBRARY_LOANS = 5;
export const DEFAULT_LOAN_DAYS = 14;
export const MAX_RENEWALS = 2;
export const ATTENDANCE_THRESHOLD_PERCENT = 75;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailToAccountKey(email: string): string {
  return normalizeEmail(email).replace(/[^a-z0-9]+/g, '_');
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isWebsiteManagerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return normalizeEmail(email) === WEBSITE_MANAGER_EMAIL;
}

export function canAccessWebsiteManager(email: string | null | undefined, role: UserRole): boolean {
  return isWebsiteManagerEmail(email) && role === 'website_manager';
}

export type LoginAccessDecision =
  | { granted: true; isWebsiteManager: true; role: 'website_manager' }
  | { granted: true; isWebsiteManager: false; role: AuthorizedAccount['role']; account: AuthorizedAccount }
  | { granted: false; reason: 'not_provisioned' | 'revoked' | 'unverified_email' };

export function evaluateLoginAccess(
  email: string | null | undefined,
  emailVerified: boolean,
  authorizedAccount: AuthorizedAccount | null
): LoginAccessDecision {
  if (!email || !emailVerified) {
    return { granted: false, reason: 'unverified_email' };
  }
  if (isWebsiteManagerEmail(email)) {
    return { granted: true, isWebsiteManager: true, role: 'website_manager' };
  }
  if (!authorizedAccount) {
    return { granted: false, reason: 'not_provisioned' };
  }
  if (authorizedAccount.status !== 'active') {
    return { granted: false, reason: 'revoked' };
  }
  return {
    granted: true,
    isWebsiteManager: false,
    role: authorizedAccount.role,
    account: authorizedAccount,
  };
}

export const PENDING_GOOGLE_NAME = 'Pending Google Sign-In';

export function normalizeDepartmentCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '')
    .slice(0, 16);
}

export function deriveSemesterFromPassingYear(
  passingYear: number,
  referenceDate: Date = new Date()
): number {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1; // 1..12
  // Academic year runs roughly Aug–Jul: odd sem (Aug-Dec), even sem (Jan-Jul)
  const yearsRemaining = passingYear - year;
  const isOddTerm = month >= 8;
  const rawSemester = isOddTerm ? 9 - yearsRemaining * 2 : 8 - yearsRemaining * 2;
  return Math.max(1, Math.min(8, rawSemester));
}

export function resolveGoogleSyncedName(params: {
  accountName?: string;
  googleDisplayName?: string | null;
  email: string;
  preferGoogleName: boolean;
}): string {
  const cleanGoogle = params.googleDisplayName?.trim() ?? '';
  const cleanAccount = params.accountName?.trim() ?? '';
  const isPlaceholder =
    !cleanAccount || cleanAccount.toLowerCase() === PENDING_GOOGLE_NAME.toLowerCase();

  if (params.preferGoogleName && cleanGoogle.length >= 2) {
    return cleanGoogle;
  }
  if (!isPlaceholder && cleanAccount.length >= 2) {
    return cleanAccount;
  }
  if (cleanGoogle.length >= 2) {
    return cleanGoogle;
  }
  const localPart = params.email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() ?? 'BMSCE Member';
  return localPart
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export function buildProvisionalMemberId(params: {
  role: AuthorizedAccount['role'];
  department: string;
  passingYear?: number;
  section?: string;
  email: string;
}): string {
  const emailHash = Math.abs(
    Array.from(normalizeEmail(params.email)).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 900,
      100
    )
  )
    .toString()
    .padStart(3, '0');

  if (params.role === 'student') {
    const admissionYear = Math.max(2020, (params.passingYear ?? 2028) - 4);
    const yr = String(admissionYear).slice(-2);
    const branch = normalizeDepartmentCode(params.department).slice(0, 3) || 'BM';
    return `1BM${yr}${branch}${emailHash}`;
  }

  const prefixMap: Record<AuthorizedAccount['role'], string> = {
    student: '1BM',
    faculty: 'BMS-FAC',
    proctor: 'BMS-PRC',
    hod: 'BMS-HOD',
    principal: 'BMS-PRN',
    placement: 'BMS-PLC',
    librarian: 'BMS-LIB',
    admin: 'BMS-ADM',
  };
  return `${prefixMap[params.role]}-${emailHash}`;
}

export interface StandardDocumentGroup {
  unit: AdminUnit;
  unitTitle: string;
  officeLocation: string;
  description: string;
  documents: Array<{
    type: DocumentType;
    processingDays: string;
    summary: string;
  }>;
}

export const STANDARD_DOCUMENTS_BY_DEPARTMENT: StandardDocumentGroup[] = [
  {
    unit: 'Academic',
    unitTitle: 'Academic Section & Controller of Examinations',
    officeLocation: 'Platinum Jubilee Block · Ground Floor',
    description: 'VTU autonomous transcripts, provisional certificates, NOCs, and academic standing letters.',
    documents: [
      {
        type: 'Official VTU Grade Transcript',
        processingDays: '3–5 working days',
        summary: 'Sealed semester-wise CIE/SEE grade transcript for higher studies or employment.',
      },
      {
        type: 'Provisional Degree Certificate',
        processingDays: '5 working days',
        summary: 'Autonomous provisional graduation endorsement pending VTU convocation.',
      },
      {
        type: 'Course Completion & Medium of Instruction Certificate',
        processingDays: '2–3 working days',
        summary: 'Confirms program completion and English medium of instruction at BMSCE.',
      },
      {
        type: 'Internship No-Objection Certificate (NOC)',
        processingDays: '2 working days',
        summary: 'Department & Principal approval for industry or research internships.',
      },
      {
        type: 'Academic Rank & CGPA Conversion Certificate',
        processingDays: '3 working days',
        summary: 'Official VTU CGPA-to-percentage conversion and class rank attestation.',
      },
    ],
  },
  {
    unit: 'Administrative',
    unitTitle: 'Administrative & General Office',
    officeLocation: 'Main Heritage Block · Room 104',
    description: 'Bonafide student status, conduct verification, passport/visa NOCs, and pass endorsements.',
    documents: [
      {
        type: 'Bonafide & Study Certificate',
        processingDays: '1–2 working days',
        summary: 'Verifies current enrollment, branch, semester, and academic year at BMSCE.',
      },
      {
        type: 'Character & Conduct Certificate',
        processingDays: '2–3 working days',
        summary: 'Official institutional conduct attestation for jobs, visas, or transfers.',
      },
      {
        type: 'Passport & Visa Verification NOC',
        processingDays: '2–3 working days',
        summary: 'No-objection letter for passport application or international conference travel.',
      },
      {
        type: 'Hostel / Bus Pass Endorsement Letter',
        processingDays: '1–2 working days',
        summary: 'BMTC student bus pass or BMSCE hostel residency verification.',
      },
    ],
  },
  {
    unit: 'Finance',
    unitTitle: 'Finance & Accounts Section',
    officeLocation: 'Main Heritage Block · Accounts Wing',
    description: 'Fee clearance, education loan documentation, and scholarship reimbursements.',
    documents: [
      {
        type: 'Fee Clearance & No-Dues Certificate',
        processingDays: '2 working days',
        summary: 'Certifies zero outstanding tuition, lab, library, or hostel dues.',
      },
      {
        type: 'Fee Structure & Education Loan Letter',
        processingDays: '2 working days',
        summary: 'Itemized annual B.E./PG fee estimation required by banks for education loans.',
      },
      {
        type: 'Fee Clearance & Scholarship Letter',
        processingDays: '2–3 working days',
        summary: 'Official fee receipt & enrollment attestation for SSP, NSP, or merit scholarships.',
      },
    ],
  },
  {
    unit: 'Data Center',
    unitTitle: 'BMSCE Data Center & IT Cell',
    officeLocation: 'New Academic Block · Level 2',
    description: 'Smart campus ID cards, institutional email accounts, and campus Wi-Fi credentials.',
    documents: [
      {
        type: 'BMSCE Portal & Smart ID Reset',
        processingDays: '1–2 working days',
        summary: 'Replacement Smart ID card issuance or RFID/portal credential reset.',
      },
      {
        type: 'Official BMSCE Email & Wi-Fi Access Reset',
        processingDays: '1 working day',
        summary: 'Provisioning or recovery of official @bmsce.ac.in mail and campus Wi-Fi access.',
      },
    ],
  },
  {
    unit: 'Admissions',
    unitTitle: 'Admissions & Registration Office',
    officeLocation: 'Main Heritage Block · Admissions Counter',
    description: 'Transfer/migration certificates, original document retrieval, and allotment records.',
    documents: [
      {
        type: 'Transfer & Migration Certificate',
        processingDays: '3–5 working days',
        summary: 'Official TC and university migration certificate upon graduation or transfer.',
      },
      {
        type: 'Original Marks Card / Document Retrieval Request',
        processingDays: '2 working days',
        summary: 'Temporary or permanent retrieval of submitted 10th/12th/diploma originals.',
      },
      {
        type: 'Duplicate Admission & Allotment Copy',
        processingDays: '2–3 working days',
        summary: 'Certified duplicate KCET/COMEDK/Management admission confirmation copy.',
      },
    ],
  },
];

export const DOCUMENT_ADMIN_ROUTING: Record<DocumentType, AdminUnit> =
  STANDARD_DOCUMENTS_BY_DEPARTMENT.reduce(
    (acc, group) => {
      for (const item of group.documents) {
        acc[item.type] = group.unit;
      }
      return acc;
    },
    {} as Record<DocumentType, AdminUnit>
  );

export const DOCUMENT_TYPES: DocumentType[] = STANDARD_DOCUMENTS_BY_DEPARTMENT.flatMap((group) =>
  group.documents.map((d) => d.type)
);

export function getRegisteredCoursesForStudent(courses: Course[], student: CampusUser): Course[] {
  if (Array.isArray(student.enrolledCourseIds)) {
    const chosen = new Set(student.enrolledCourseIds);
    return courses.filter((course) => chosen.has(course.id));
  }
  const studentSection = student.section?.trim().toUpperCase();
  return courses.filter((course) => {
    if (course.department !== student.department) return false;
    if (student.semester && course.semester !== student.semester) return false;
    if (studentSection && course.section && course.section.toUpperCase() !== 'ALL') {
      return course.section.trim().toUpperCase() === studentSection;
    }
    return true;
  });
}

export function getAssignedCoursesForTeacher(courses: Course[], teacher: CampusUser): Course[] {
  const teacherEmail = teacher.email ? normalizeEmail(teacher.email) : '';
  return courses.filter(
    (c) =>
      c.facultyId === teacher.id ||
      (teacherEmail && c.facultyEmail && normalizeEmail(c.facultyEmail) === teacherEmail)
  );
}

export function canManageAcademicGovernance(user: CampusUser): boolean {
  if (user.role === 'website_manager' || user.role === 'principal' || user.role === 'hod') {
    return true;
  }
  if (user.role === 'admin') {
    return !user.adminUnit || user.adminUnit === 'Academic';
  }
  return false;
}

export function canTeacherManageCourse(course: Course, user: CampusUser): boolean {
  if (canManageAcademicGovernance(user)) {
    if (user.role === 'hod') return course.department === user.department;
    return true;
  }
  const emailMatch =
    user.email && course.facultyEmail
      ? normalizeEmail(course.facultyEmail) === normalizeEmail(user.email)
      : false;
  return course.facultyId === user.id || emailMatch;
}

export interface TimetableSlotAvailability {
  startHour: number;
  endHour: number;
  label: string;
  available: boolean;
  conflictReason?: string;
}

export const TEACHING_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

export function findEmptyTimetableSlots(params: {
  courses: Course[];
  extraClasses: ExtraClassSession[];
  department: string;
  semester: number;
  section: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  date?: string;
  facultyId?: string;
}): TimetableSlotAvailability[] {
  const targetSection = params.section.trim().toUpperCase() || 'A';

  const sectionCourses = params.courses.filter((c) => {
    if (c.department !== params.department || c.semester !== params.semester) return false;
    const cSec = c.section?.trim().toUpperCase() || 'ALL';
    return cSec === 'ALL' || targetSection === 'ALL' || cSec === targetSection;
  });

  const teacherCourses = params.facultyId
    ? params.courses.filter((c) => c.facultyId === params.facultyId)
    : [];

  const activeExtra = params.extraClasses.filter((ex) => ex.status !== 'cancelled');

  return TEACHING_HOURS.map((hour) => {
    const label = `${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00`;

    // Check section regular timetable
    const secClash = sectionCourses.find((c) =>
      c.schedule.some((s) => s.day === params.day && s.startHour <= hour && s.endHour > hour)
    );
    if (secClash) {
      return {
        startHour: hour,
        endHour: hour + 1,
        label,
        available: false,
        conflictReason: `${secClash.code} (${secClash.title}) regular class`,
      };
    }

    // Check section extra class on same date (or same day if date omitted)
    const secExtraClash = activeExtra.find((ex) => {
      if (ex.department !== params.department || ex.semester !== params.semester) return false;
      const exSec = ex.section.trim().toUpperCase() || 'ALL';
      if (exSec !== 'ALL' && targetSection !== 'ALL' && exSec !== targetSection) return false;
      const dayOrDateMatch = params.date ? ex.date === params.date : ex.day === params.day;
      return dayOrDateMatch && ex.startHour <= hour && ex.endHour > hour;
    });
    if (secExtraClash) {
      return {
        startHour: hour,
        endHour: hour + 1,
        label,
        available: false,
        conflictReason: `${secExtraClash.courseCode} extra class (${secExtraClash.date})`,
      };
    }

    // Check teacher regular timetable clash
    const facClash = teacherCourses.find((c) =>
      c.schedule.some((s) => s.day === params.day && s.startHour <= hour && s.endHour > hour)
    );
    if (facClash) {
      return {
        startHour: hour,
        endHour: hour + 1,
        label,
        available: false,
        conflictReason: `Faculty teaching ${facClash.code} (${facClash.department} Sec ${facClash.section ?? 'ALL'})`,
      };
    }

    // Check teacher extra class clash
    if (params.facultyId) {
      const facExtraClash = activeExtra.find((ex) => {
        if (ex.facultyId !== params.facultyId) return false;
        const dayOrDateMatch = params.date ? ex.date === params.date : ex.day === params.day;
        return dayOrDateMatch && ex.startHour <= hour && ex.endHour > hour;
      });
      if (facExtraClash) {
        return {
          startHour: hour,
          endHour: hour + 1,
          label,
          available: false,
          conflictReason: `Faculty extra class ${facExtraClash.courseCode}`,
        };
      }
    }

    return {
      startHour: hour,
      endHour: hour + 1,
      label,
      available: true,
    };
  });
}

export function detectTimetableConflict(params: {
  courses: Course[];
  candidateCourseId?: string;
  department: string;
  semester: number;
  section: string;
  facultyId: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  startHour: number;
  endHour: number;
}): string | null {
  const sec = params.section.trim().toUpperCase() || 'ALL';
  for (const c of params.courses) {
    if (params.candidateCourseId && c.id === params.candidateCourseId) continue;
    for (const s of c.schedule) {
      if (s.day !== params.day) continue;
      const overlap = s.startHour < params.endHour && s.endHour > params.startHour;
      if (!overlap) continue;

      const sameCohort =
        c.department === params.department &&
        c.semester === params.semester &&
        ((c.section?.toUpperCase() || 'ALL') === 'ALL' ||
          sec === 'ALL' ||
          c.section?.toUpperCase() === sec);
      if (sameCohort) {
        return `Section clash with ${c.code} (${c.title}) on ${s.day} ${s.startHour}:00–${s.endHour}:00`;
      }
      if (params.facultyId && c.facultyId === params.facultyId) {
        return `Faculty clash: already scheduled for ${c.code} (${c.department} Sec ${c.section ?? 'ALL'})`;
      }
    }
  }
  return null;
}

export function filterAdminRecordsByUnit(
  records: AdminOfficeRecord[],
  unit: AdminUnit
): AdminOfficeRecord[] {
  const norm = unit.trim().toLowerCase();
  return records.filter((r) => r.adminUnit.trim().toLowerCase() === norm);
}

export function buildAnonymousSuggestionPayload(input: {
  category: string;
  departmentScope: string;
  title: string;
  message: string;
}): {
  visibility: 'campus';
  category: string;
  departmentScope: string;
  title: string;
  message: string;
  status: 'submitted';
} {
  return {
    visibility: 'campus',
    category: input.category,
    departmentScope: input.departmentScope,
    title: input.title.trim(),
    message: input.message.trim(),
    status: 'submitted',
  };
}

export const NEXT_STAGE_MAP: Partial<Record<DocumentStage, DocumentStage>> = {
  proctor: 'hod',
  hod: 'principal',
  principal: 'admin',
  admin: 'issued',
};

export function isValidBmsceUsn(usn: string): boolean {
  return /^1BM\d{2}[A-Z]{2,3}\d{3}$/i.test(usn.trim());
}

export function routeDocumentToAdminUnit(documentType: DocumentType): AdminUnit {
  return DOCUMENT_ADMIN_ROUTING[documentType];
}

export function getStageLabel(stage: DocumentStage, targetAdminUnit?: AdminUnit): string {
  switch (stage) {
    case 'proctor':
      return 'Stage 1 · Assigned Proctor';
    case 'hod':
      return 'Stage 2 · Department HOD';
    case 'principal':
      return 'Stage 3 · Principal, BMSCE';
    case 'admin':
      return `Stage 4 · ${targetAdminUnit ?? 'Administration'} Office`;
    case 'issued':
      return 'Issued & Verified';
    case 'returned':
      return 'Returned for Revision';
  }
}

export function canActorProcessDocument(
  request: DocumentRequest,
  actor: CampusUser
): boolean {
  if (request.currentStage === 'issued' || request.currentStage === 'returned') {
    return false;
  }
  if (request.currentStage === 'proctor') {
    return (
      actor.role === 'proctor' &&
      (request.assignedProctorId === actor.id ||
        request.assignedProctorId === 'unassigned' ||
        request.department === actor.department)
    );
  }
  if (request.currentStage === 'hod') {
    return actor.role === 'hod' && request.department === actor.department;
  }
  if (request.currentStage === 'principal') {
    return actor.role === 'principal';
  }
  if (request.currentStage === 'admin') {
    return (
      actor.role === 'admin' &&
      (!actor.adminUnit || actor.adminUnit === request.targetAdminUnit)
    );
  }
  return false;
}

export function processDocumentDecision(
  request: DocumentRequest,
  actor: CampusUser,
  decision: 'approve' | 'return',
  remarks: string,
  timestampIso: string
): DocumentRequest {
  if (!canActorProcessDocument(request, actor)) {
    throw new Error('Actor is not authorized to process this document at its current stage.');
  }

  const trimmedRemarks = remarks.trim();
  if (decision === 'return' && trimmedRemarks.length < 3) {
    throw new Error('Please provide a clear reason when returning a document request.');
  }

  if (decision === 'return') {
    return {
      ...request,
      currentStage: 'returned',
      updatedAt: timestampIso,
      history: [
        ...request.history,
        {
          stage: request.currentStage,
          actorName: actor.name,
          actorRole: actor.role,
          actorUnit: actor.adminUnit,
          decision: 'returned',
          remarks: trimmedRemarks,
          timestamp: timestampIso,
        },
      ],
    };
  }

  const nextStage = NEXT_STAGE_MAP[request.currentStage];
  if (!nextStage) {
    throw new Error('Document request has already reached a terminal state.');
  }

  const isIssuing = nextStage === 'issued';
  const certCode = isIssuing
    ? `BMSCE-${request.targetAdminUnit.slice(0, 3).toUpperCase()}-${request.referenceNo.slice(-4)}`
    : request.issuedCertificateCode;

  return {
    ...request,
    currentStage: nextStage,
    updatedAt: timestampIso,
    issuedCertificateCode: certCode,
    history: [
      ...request.history,
      {
        stage: request.currentStage,
        actorName: actor.name,
        actorRole: actor.role,
        actorUnit: actor.adminUnit,
        decision: isIssuing ? 'issued' : 'approved',
        remarks:
          trimmedRemarks ||
          (isIssuing
            ? `Verified and officially issued by BMSCE ${request.targetAdminUnit} Office.`
            : 'Reviewed and endorsed for next approval stage.'),
        timestamp: timestampIso,
      },
    ],
  };
}

export function calculateGradeTotal(
  record: Pick<GradeRecord, 'internalMarks' | 'assignmentMarks' | 'examMarks'>
): number {
  return Math.min(
    100,
    Math.max(0, record.internalMarks + record.assignmentMarks + record.examMarks)
  );
}

// VTU Autonomous 10-point grading scale (BMSCE)
export function scoreToGrade(total: number): { letter: string; points: number } {
  if (total >= 90) return { letter: 'O', points: 10 };
  if (total >= 80) return { letter: 'A+', points: 9 };
  if (total >= 70) return { letter: 'A', points: 8 };
  if (total >= 60) return { letter: 'B+', points: 7 };
  if (total >= 55) return { letter: 'B', points: 6 };
  if (total >= 50) return { letter: 'C', points: 5 };
  if (total >= 40) return { letter: 'P', points: 4 };
  return { letter: 'F', points: 0 };
}

export function calculateCgpa(grades: GradeRecord[], courses: Course[]): number {
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  let totalWeighted = 0;
  let totalCredits = 0;

  for (const grade of grades) {
    const course = courseMap.get(grade.courseId);
    if (!course) continue;
    const total = calculateGradeTotal(grade);
    const { points } = scoreToGrade(total);
    totalWeighted += points * course.credits;
    totalCredits += course.credits;
  }

  if (totalCredits === 0) return 0;
  return Number((totalWeighted / totalCredits).toFixed(2));
}

export interface CourseAttendanceSummary {
  courseId: string;
  totalSessions: number;
  presentCount: number;
  compensatoryCount: number;
  absentCount: number;
  effectivePresent: number;
  effectivePercent: number;
  isShortage: boolean;
}

export function calculateCourseAttendance(
  records: AttendanceRecord[],
  studentId: string,
  courseId: string
): CourseAttendanceSummary {
  const filtered = records.filter(
    (r) => r.studentId === studentId && r.courseId === courseId
  );
  let presentCount = 0;
  let compensatoryCount = 0;
  let absentCount = 0;

  for (const rec of filtered) {
    if (rec.status === 'present') presentCount += 1;
    else if (rec.status === 'compensatory') compensatoryCount += 1;
    else absentCount += 1;
  }

  const totalSessions = filtered.length;
  const effectivePresent = presentCount + compensatoryCount;
  const effectivePercent =
    totalSessions === 0
      ? 100
      : Number(((effectivePresent / totalSessions) * 100).toFixed(1));

  return {
    courseId,
    totalSessions,
    presentCount,
    compensatoryCount,
    absentCount,
    effectivePresent,
    effectivePercent,
    isShortage: totalSessions > 0 && effectivePercent < ATTENDANCE_THRESHOLD_PERCENT,
  };
}

export function findOverlappingClasses(
  event: CampusEvent,
  enrolledCourses: Course[]
): { course: Course; slotLabel: string }[] {
  const overlaps: { course: Course; slotLabel: string }[] = [];

  for (const course of enrolledCourses) {
    for (const slot of course.schedule) {
      if (slot.day !== event.day) continue;
      const intersects = slot.startHour < event.endHour && slot.endHour > event.startHour;
      if (intersects) {
        overlaps.push({
          course,
          slotLabel: `${slot.day} ${String(slot.startHour).padStart(2, '0')}:00–${String(slot.endHour).padStart(2, '0')}:00`,
        });
      }
    }
  }

  return overlaps;
}

export interface SmartEventMatch {
  event: CampusEvent;
  score: number;
  matchedSkills: string[];
  matchedInterests: string[];
  reasons: string[];
}

export function scoreEventForStudent(
  event: CampusEvent,
  student: CampusUser,
  pastEventCategories: string[],
  currentActivityPoints: number
): SmartEventMatch {
  const studentSkillsLower = new Set(student.skills.map((s) => s.toLowerCase()));
  const studentInterestsLower = new Set(student.interests.map((i) => i.toLowerCase()));

  const matchedSkills = event.skillTags.filter((tag) =>
    studentSkillsLower.has(tag.toLowerCase())
  );
  const matchedInterests = event.interestTags.filter((tag) =>
    studentInterestsLower.has(tag.toLowerCase())
  );

  let score = 38;
  const reasons: string[] = [];

  if (matchedSkills.length > 0) {
    score += Math.min(30, matchedSkills.length * 14);
    reasons.push(`Matches your skills in ${matchedSkills.slice(0, 2).join(' & ')}`);
  }

  if (matchedInterests.length > 0) {
    score += Math.min(20, matchedInterests.length * 10);
    reasons.push(`Aligns with ${matchedInterests[0]} interest`);
  }

  if (event.department === student.department || event.department === 'All Departments') {
    score += event.department === student.department ? 10 : 5;
    if (event.department === student.department) {
      reasons.push(`Hosted by BMSCE ${student.department} Department`);
    }
  }

  if (pastEventCategories.includes(event.category)) {
    score += 7;
    reasons.push(`Builds on previous ${event.category} participation`);
  }

  const remainingPoints = Math.max(0, student.activityPointsTarget - currentActivityPoints);
  if (remainingPoints > 0 && event.activityPoints >= 15) {
    score += 6;
    reasons.push(
      `High impact +${event.activityPoints} AICTE/VTU activity pts toward your ${student.activityPointsTarget} pt goal`
    );
  }

  if (reasons.length === 0) {
    reasons.push(`Interdisciplinary BMSCE campus engagement (+${event.activityPoints} pts)`);
  }

  return {
    event,
    score: Math.min(99, score),
    matchedSkills,
    matchedInterests,
    reasons,
  };
}

export function confirmEventParticipation(params: {
  registration: EventRegistration;
  event: CampusEvent;
  enrolledCourses: Course[];
  existingAttendance: AttendanceRecord[];
  existingLedger: ActivityLedgerEntry[];
  organizerName: string;
  timestampIso: string;
}): {
  updatedRegistration: EventRegistration;
  newAttendanceRecords: AttendanceRecord[];
  newLedgerEntry: ActivityLedgerEntry | null;
} {
  const {
    registration,
    event,
    enrolledCourses,
    existingAttendance,
    existingLedger,
    organizerName,
    timestampIso,
  } = params;

  if (registration.status === 'confirmed') {
    return {
      updatedRegistration: registration,
      newAttendanceRecords: [],
      newLedgerEntry: null,
    };
  }

  const overlaps = findOverlappingClasses(event, enrolledCourses);
  const newAttendanceRecords: AttendanceRecord[] = [];

  for (const overlap of overlaps) {
    const alreadyExists = existingAttendance.some(
      (a) =>
        a.studentId === registration.studentId &&
        a.courseId === overlap.course.id &&
        a.eventId === event.id
    );
    if (!alreadyExists) {
      newAttendanceRecords.push({
        id: `att-comp-${event.id}-${overlap.course.id}-${registration.studentId}`.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120),
        studentId: registration.studentId,
        courseId: overlap.course.id,
        date: event.date,
        day: event.day,
        slotLabel: overlap.slotLabel,
        status: 'compensatory',
        eventId: event.id,
        eventTitle: event.title,
        markedBy: `${organizerName} (BMSCE Event Duty)`,
      });
    }
  }

  const alreadyAwarded = existingLedger.some(
    (entry) =>
      entry.studentId === registration.studentId && entry.eventId === event.id
  );

  const newLedgerEntry: ActivityLedgerEntry | null = alreadyAwarded
    ? null
    : {
        id: `act-${event.id}-${registration.studentId}`.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120),
        studentId: registration.studentId,
        eventId: event.id,
        eventTitle: event.title,
        category: event.category,
        points: event.activityPoints,
        awardedAt: timestampIso,
        confirmedBy: organizerName,
      };

  return {
    updatedRegistration: {
      ...registration,
      status: 'confirmed',
      confirmedAt: timestampIso,
      confirmedBy: organizerName,
      awardedPoints: event.activityPoints,
      compensatoryCourseIds: overlaps.map((o) => o.course.id),
    },
    newAttendanceRecords,
    newLedgerEntry,
  };
}

export function validateLibraryCartAdd(
  cartBookIds: string[],
  activeLoans: LibraryLoan[],
  book: LibraryBook,
  studentId: string
): { ok: boolean; error?: string } {
  if (book.availableCopies <= 0) {
    return { ok: false, error: 'All copies of this title are currently checked out.' };
  }
  if (cartBookIds.includes(book.id)) {
    return { ok: false, error: 'This book is already in your borrowing cart.' };
  }
  const studentActiveLoans = activeLoans.filter(
    (l) => l.studentId === studentId && l.status !== 'returned'
  );
  if (studentActiveLoans.some((l) => l.bookId === book.id)) {
    return { ok: false, error: 'You already have an active loan for this book.' };
  }
  if (studentActiveLoans.length + cartBookIds.length >= MAX_ACTIVE_LIBRARY_LOANS) {
    return {
      ok: false,
      error: `Borrowing limit reached (maximum ${MAX_ACTIVE_LIBRARY_LOANS} active books at once).`,
    };
  }
  return { ok: true };
}

export function addDaysIso(startDateIso: string, days: number): string {
  const dt = new Date(startDateIso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function isLibraryDepartmentUser(
  user: Pick<CampusUser, 'role' | 'department' | 'adminUnit'>
): boolean {
  return (
    user.role === 'librarian' ||
    user.department.trim().toUpperCase() === 'LIB' ||
    user.adminUnit?.trim().toLowerCase() === 'library'
  );
}

export function isLoanOverdue(
  loan: Pick<LibraryLoan, 'dueDate' | 'status'>,
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (loan.status === 'returned') return false;
  if (loan.status === 'overdue') return true;
  return loan.dueDate < referenceDateIso;
}

export function computeLibraryClearanceSummary(
  loans: LibraryLoan[],
  memberId: string,
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): {
  activeCount: number;
  overdueCount: number;
  eligibleForNoDues: boolean;
} {
  const memberLoans = loans.filter((l) => l.studentId === memberId && l.status !== 'returned');
  const overdueCount = memberLoans.filter((l) => isLoanOverdue(l, referenceDateIso)).length;
  return {
    activeCount: memberLoans.length,
    overdueCount,
    eligibleForNoDues: memberLoans.length === 0,
  };
}

export function checkPlacementEligibility(
  drive: PlacementDrive,
  student: CampusUser,
  cgpa: number,
  activityPoints: number
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!drive.eligibleDepartments.includes(student.department)) {
    reasons.push(`Open to ${drive.eligibleDepartments.join(', ')} departments`);
  }
  if (cgpa < drive.minCgpa) {
    reasons.push(`Requires CGPA >= ${drive.minCgpa.toFixed(1)} (yours: ${cgpa.toFixed(2)})`);
  }
  if (activityPoints < drive.minActivityPoints) {
    reasons.push(
      `Requires ${drive.minActivityPoints} activity pts (yours: ${activityPoints})`
    );
  }
  return { eligible: reasons.length === 0, reasons };
}
