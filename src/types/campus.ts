export type UserRole =
  | 'website_manager'
  | 'student'
  | 'faculty'
  | 'proctor'
  | 'hod'
  | 'principal'
  | 'placement'
  | 'librarian'
  | 'admin';

export type AssignableRole = Exclude<UserRole, 'website_manager'>;

export type DepartmentCode = string;

export type AdminUnit = string;

export type OrganizationUnitKind = 'academic' | 'administrative';

export interface CustomCampusDepartment {
  id: string;
  kind: OrganizationUnitKind;
  code: string;
  name: string;
  degree?: string;
  stream?: string;
  blockLocation?: string;
  majorGroups?: string[];
  summary?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type DocumentStage =
  | 'proctor'
  | 'hod'
  | 'principal'
  | 'admin'
  | 'issued'
  | 'returned';

export type DocumentType =
  // Academic Section
  | 'Official VTU Grade Transcript'
  | 'Provisional Degree Certificate'
  | 'Course Completion & Medium of Instruction Certificate'
  | 'Internship No-Objection Certificate (NOC)'
  | 'Academic Rank & CGPA Conversion Certificate'
  // Administrative Office
  | 'Bonafide & Study Certificate'
  | 'Character & Conduct Certificate'
  | 'Passport & Visa Verification NOC'
  | 'Hostel / Bus Pass Endorsement Letter'
  // Finance & Accounts Section
  | 'Fee Clearance & No-Dues Certificate'
  | 'Fee Structure & Education Loan Letter'
  | 'Fee Clearance & Scholarship Letter'
  // Data Center & IT Cell
  | 'BMSCE Portal & Smart ID Reset'
  | 'Official BMSCE Email & Wi-Fi Access Reset'
  // Admissions & Registration Office
  | 'Transfer & Migration Certificate'
  | 'Original Marks Card / Document Retrieval Request'
  | 'Duplicate Admission & Allotment Copy';

export type AttendanceStatus = 'present' | 'absent' | 'compensatory';

export type EventCategory =
  | 'Phase Shift (Tech Fest)'
  | 'Utsav (Cultural Fest)'
  | 'Department Symposium'
  | 'Technical Workshop'
  | 'Hackathon & Innovation'
  | 'Industry Colloquium'
  | 'Sports & NSS Activity';

export type ResourceType =
  | 'Handwritten Notes'
  | 'Lecture Slides'
  | 'VTU / CIE Past Paper'
  | 'Lab Manual'
  | 'Senior Reference Guide';

export type AccountAccessStatus = 'active' | 'revoked';

export type IssueCategory =
  | 'Academic & Timetable'
  | 'Attendance / Marks Discrepancy'
  | 'Campus Infrastructure & Labs'
  | 'Library & Resources'
  | 'Hostel & Facilities'
  | 'IT & Portal Support'
  | 'Administrative / Fee Desk';

export type IssueStatus = 'open' | 'in_review' | 'resolved';

export type SuggestionCategory =
  | 'Academics & Curriculum'
  | 'Campus Facilities & Labs'
  | 'Library & Study Spaces'
  | 'Events, Clubs & Fests'
  | 'Student Welfare & Cafeteria'
  | 'Digital Portal & IT';

export interface AuthorizedAccount {
  id: string; // deterministic key from emailToAccountKey(email)
  email: string; // normalized lowercase Google email
  name: string;
  nameAutoSyncFromGoogle?: boolean;
  dateOfBirth?: string;
  photoUrl?: string;
  rollOrStaffId: string;
  role: AssignableRole;
  designation: string;
  department: DepartmentCode;
  majorGroup: string;
  passingYear?: number;
  semester?: number;
  section?: string;
  adminUnit?: AdminUnit;
  assignedProctorId?: string;
  enrolledCourseIds?: string[];
  activityPointsTarget: number;
  status: AccountAccessStatus;
  grantedBy: string;
  linkedUid?: string;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampusUser {
  id: string;
  name: string;
  email?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  rollOrStaffId: string;
  role: UserRole;
  designation: string;
  department: DepartmentCode;
  majorGroup: string;
  passingYear?: number;
  semester?: number;
  section?: string;
  adminUnit?: AdminUnit;
  assignedProctorId?: string;
  enrolledCourseIds?: string[];
  skills: string[];
  interests: string[];
  activityPointsTarget: number;
  titleLabel: string;
}

export interface ClassScheduleSlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  startHour: number;
  endHour: number;
  room: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: DepartmentCode;
  majorGroup: string;
  semester: number;
  section?: string; // e.g. 'A', 'B', 'C', 'ALL'
  credits: number;
  facultyId: string;
  facultyName: string;
  facultyEmail?: string;
  schedule: ClassScheduleSlot[];
}

export interface ExtraClassSession {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  department: DepartmentCode;
  semester: number;
  section: string;
  facultyId: string;
  facultyName: string;
  date: string; // YYYY-MM-DD
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  startHour: number;
  endHour: number;
  room: string;
  topic: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export type TestLogType =
  | 'CIE-I'
  | 'CIE-II'
  | 'CIE-III'
  | 'AAT / Quiz'
  | 'Lab Internal'
  | 'Assignment';

export interface TestLog {
  id: string;
  courseId: string;
  courseCode: string;
  department: DepartmentCode;
  semester: number;
  section: string;
  title: string;
  testType: TestLogType;
  date: string; // YYYY-MM-DD
  maxMarks: number;
  syllabusUnits: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface TestScore {
  id: string;
  testLogId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  department: DepartmentCode;
  marksObtained: number;
  maxMarks: number;
  remarks?: string;
  gradedBy: string;
  updatedAt: string;
}

export type AdminRecordStatus = 'pending' | 'in_progress' | 'completed' | 'flagged';

export interface AdminOfficeRecord {
  id: string;
  adminUnit: AdminUnit;
  recordType: string;
  title: string;
  studentId?: string;
  studentName?: string;
  studentRollId?: string;
  department?: DepartmentCode;
  referenceCode: string;
  status: AdminRecordStatus;
  details: string;
  officeNotes?: string;
  assignedToName: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  courseId: string;
  department: DepartmentCode;
  internalMarks: number; // CIE out of 30
  assignmentMarks: number; // AAT / Lab out of 20
  examMarks: number; // SEE out of 50
  remarks?: string; // Faculty evaluation remarks shown view-only to student
  updatedAt: string;
  updatedBy: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  slotLabel: string;
  status: AttendanceStatus;
  eventId?: string;
  eventTitle?: string;
  markedBy: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  department: DepartmentCode | 'All Departments';
  date: string; // YYYY-MM-DD
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  startHour: number;
  endHour: number;
  venue: string;
  organizerId: string;
  organizerName: string;
  activityPoints: number;
  capacity: number;
  registeredCount: number;
  skillTags: string[];
  interestTags: string[];
  description: string;
  featuredImage?: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  studentDepartment: DepartmentCode;
  registeredAt: string;
  status: 'registered' | 'confirmed';
  confirmedAt?: string;
  confirmedBy?: string;
  awardedPoints: number;
  compensatoryCourseIds: string[];
}

export interface ActivityLedgerEntry {
  id: string;
  studentId: string;
  eventId: string;
  eventTitle: string;
  category: EventCategory;
  points: number;
  awardedAt: string;
  confirmedBy: string;
}

export interface ApprovalHistoryItem {
  stage: DocumentStage;
  actorName: string;
  actorRole: UserRole;
  actorUnit?: AdminUnit;
  decision: 'submitted' | 'approved' | 'returned' | 'issued';
  remarks: string;
  timestamp: string;
}

export interface DocumentRequest {
  id: string;
  referenceNo: string;
  studentId: string;
  studentName: string;
  studentRollId: string;
  department: DepartmentCode;
  majorGroup: string;
  documentType: DocumentType;
  targetAdminUnit: AdminUnit;
  purpose: string;
  urgency: 'Standard' | 'Urgent';
  assignedProctorId: string;
  currentStage: DocumentStage;
  createdAt: string;
  updatedAt: string;
  issuedCertificateCode?: string;
  history: ApprovalHistoryItem[];
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  department: DepartmentCode;
  subject: string;
  shelfLocation: string;
  callNumber?: string;
  format: 'Textbook' | 'Reference' | 'Journal';
  totalCopies: number;
  availableCopies: number;
  publicationYear: number;
  eResourceUrl?: string;
  description?: string;
}

export interface LibraryLoan {
  id: string;
  bookId: string;
  bookTitle: string;
  isbn: string;
  studentId: string;
  studentName: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt?: string;
  status: 'borrowed' | 'overdue' | 'returned';
  renewalCount: number;
}

export interface ReferenceNote {
  id: string;
  title: string;
  department: DepartmentCode;
  courseId?: string;
  courseCode: string;
  courseTitle: string;
  semester: number;
  section?: string;
  resourceType: ResourceType;
  contributorId: string;
  contributorName: string;
  contributorRole: 'Senior Student' | 'Faculty' | 'Alumni';
  contributorBatch: string;
  verifiedByFaculty: boolean;
  upvotes: number;
  upvotedBy: string[];
  bookmarkedBy: string[];
  pageCount: number;
  summary: string;
  contentNotes: string;
  externalUrl?: string;
  keyTopics: string[];
  uploadedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'Academic' | 'Events' | 'Placement' | 'Administration' | 'Library';
  scopeDepartment: DepartmentCode | 'All Departments';
  priority: 'Normal' | 'Important' | 'Urgent';
  pinned: boolean;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface PlacementDrive {
  id: string;
  company: string;
  roleTitle: string;
  packageLabel: string;
  driveDate: string;
  location: string;
  eligibleDepartments: DepartmentCode[];
  minCgpa: number;
  minActivityPoints: number;
  skillsPreferred: string[];
  applicants: string[];
  shortlisted: string[];
  status: 'Open' | 'Shortlisting' | 'Completed';
}

export interface CampusIssue {
  id: string;
  ticketNo: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  department: DepartmentCode;
  section?: string;
  category: IssueCategory;
  priority: 'Normal' | 'Urgent';
  subject: string;
  description: string;
  status: IssueStatus;
  staffResponse?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// Strictly anonymous — zero student identity fields stored
export interface AnonymousSuggestion {
  id: string;
  category: SuggestionCategory;
  departmentScope: DepartmentCode | 'All Departments';
  title: string;
  message: string;
  status: 'submitted' | 'reviewed' | 'implemented';
  staffResponse?: string;
  respondedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiEventRecommendation {
  eventId: string;
  matchScore: number;
  rationale: string;
  skillBenefit: string;
}

export interface CampusState {
  customDepartments: CustomCampusDepartment[];
  authorizedAccounts: AuthorizedAccount[];
  users: CampusUser[];
  courses: Course[];
  extraClasses: ExtraClassSession[];
  testLogs: TestLog[];
  testScores: TestScore[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  events: CampusEvent[];
  registrations: EventRegistration[];
  activityLedger: ActivityLedgerEntry[];
  documentRequests: DocumentRequest[];
  adminOfficeRecords: AdminOfficeRecord[];
  libraryBooks: LibraryBook[];
  libraryLoans: LibraryLoan[];
  referenceNotes: ReferenceNote[];
  announcements: Announcement[];
  placementDrives: PlacementDrive[];
  issues: CampusIssue[];
  suggestions: AnonymousSuggestion[];
}
