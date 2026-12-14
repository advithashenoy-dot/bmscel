import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { isStaffRole, ROLE_META, WEBSITE_MANAGER_EMAIL } from '../data/bmsceCatalog';
import {
  deriveSemesterFromPassingYear,
  emailToAccountKey,
  normalizeDepartmentCode,
  normalizeEmail,
  PENDING_GOOGLE_NAME,
  resolveGoogleSyncedName,
} from './campusRules';
import type {
  AccountAccessStatus,
  ActivityLedgerEntry,
  AdminOfficeRecord,
  AdminRecordStatus,
  Announcement,
  AnonymousSuggestion,
  AssignableRole,
  AttendanceRecord,
  AuthorizedAccount,
  CampusEvent,
  CampusIssue,
  CampusState,
  CampusUser,
  Course,
  CustomCampusDepartment,
  DocumentRequest,
  EventRegistration,
  ExtraClassSession,
  GradeRecord,
  IssueStatus,
  LibraryBook,
  LibraryLoan,
  PlacementDrive,
  ReferenceNote,
  TestLog,
  TestScore,
} from '../types/campus';

function tsToIso(val: unknown, fallback = new Date().toISOString()): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return fallback;
}

export function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export const EMPTY_CAMPUS_STATE: CampusState = {
  customDepartments: [],
  authorizedAccounts: [],
  users: [],
  courses: [],
  extraClasses: [],
  testLogs: [],
  testScores: [],
  grades: [],
  attendance: [],
  events: [],
  registrations: [],
  activityLedger: [],
  documentRequests: [],
  adminOfficeRecords: [],
  libraryBooks: [],
  libraryLoans: [],
  referenceNotes: [],
  announcements: [],
  placementDrives: [],
  issues: [],
  suggestions: [],
};

function mapCustomDepartmentDoc(id: string, d: Record<string, unknown>): CustomCampusDepartment {
  return {
    id,
    kind: (d.kind as CustomCampusDepartment['kind']) ?? 'academic',
    code: String(d.code ?? ''),
    name: String(d.name ?? ''),
    degree: typeof d.degree === 'string' ? d.degree : undefined,
    stream: typeof d.stream === 'string' ? d.stream : undefined,
    blockLocation: typeof d.blockLocation === 'string' ? d.blockLocation : undefined,
    majorGroups: Array.isArray(d.majorGroups) ? (d.majorGroups as string[]) : undefined,
    summary: typeof d.summary === 'string' ? d.summary : undefined,
    createdBy: String(d.createdBy ?? WEBSITE_MANAGER_EMAIL),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

function mapAuthorizedAccountDoc(id: string, d: Record<string, unknown>): AuthorizedAccount {
  return {
    id,
    email: String(d.email ?? ''),
    name: String(d.name ?? PENDING_GOOGLE_NAME),
    nameAutoSyncFromGoogle: Boolean(d.nameAutoSyncFromGoogle),
    dateOfBirth: typeof d.dateOfBirth === 'string' ? d.dateOfBirth : undefined,
    photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : undefined,
    rollOrStaffId: String(d.rollOrStaffId ?? ''),
    role: d.role as AssignableRole,
    designation: String(d.designation ?? ''),
    department: d.department as AuthorizedAccount['department'],
    majorGroup: String(d.majorGroup ?? ''),
    passingYear: typeof d.passingYear === 'number' ? d.passingYear : undefined,
    semester: typeof d.semester === 'number' ? d.semester : undefined,
    section: typeof d.section === 'string' ? d.section : undefined,
    adminUnit: d.adminUnit as AuthorizedAccount['adminUnit'],
    assignedProctorId: typeof d.assignedProctorId === 'string' ? d.assignedProctorId : undefined,
    enrolledCourseIds: Array.isArray(d.enrolledCourseIds)
      ? (d.enrolledCourseIds as string[])
      : undefined,
    activityPointsTarget: typeof d.activityPointsTarget === 'number' ? d.activityPointsTarget : 100,
    status: (d.status as AccountAccessStatus) ?? 'active',
    grantedBy: String(d.grantedBy ?? WEBSITE_MANAGER_EMAIL),
    linkedUid: typeof d.linkedUid === 'string' ? d.linkedUid : undefined,
    lastLoginAt: typeof d.lastLoginAt === 'string' ? d.lastLoginAt : undefined,
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

// Public read for BMSCE homepage (no sign-in required)
export async function loadPublicCampusFeed(): Promise<{
  events: CampusEvent[];
  announcements: Announcement[];
  customDepartments: CustomCampusDepartment[];
}> {
  try {
    const [eventsSnap, noticesSnap, deptsSnap] = await Promise.all([
      getDocs(query(collection(db, 'events'), where('visibility', '==', 'campus'), limit(25))),
      getDocs(query(collection(db, 'announcements'), where('visibility', '==', 'campus'), limit(25))),
      getDocs(query(collection(db, 'departments'), where('visibility', '==', 'campus'), limit(50))),
    ]);

    const events: CampusEvent[] = eventsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title,
        category: data.category,
        department: data.department,
        date: data.date,
        day: data.day,
        startHour: data.startHour,
        endHour: data.endHour,
        venue: data.venue,
        organizerId: data.organizerId,
        organizerName: data.organizerName,
        activityPoints: data.activityPoints,
        capacity: data.capacity,
        registeredCount: data.registeredCount,
        skillTags: data.skillTags ?? [],
        interestTags: data.interestTags ?? [],
        description: data.description,
        featuredImage: data.featuredImage,
      };
    });

    const announcements: Announcement[] = noticesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title,
        body: data.body,
        category: data.category,
        scopeDepartment: data.scopeDepartment,
        priority: data.priority,
        pinned: Boolean(data.pinned),
        authorId: data.authorId,
        authorName: data.authorName,
        authorRole: data.authorRole,
        createdAt: tsToIso(data.createdAt),
      };
    });

    const customDepartments: CustomCampusDepartment[] = deptsSnap.docs
      .map((d) => mapCustomDepartmentDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      events: events.sort((a, b) => a.date.localeCompare(b.date)),
      announcements: announcements.sort((a, b) =>
        a.pinned === b.pinned ? b.createdAt.localeCompare(a.createdAt) : a.pinned ? -1 : 1
      ),
      customDepartments,
    };
  } catch (error) {
    console.warn('Public BMSCE feed unavailable:', error);
    return { events: [], announcements: [], customDepartments: [] };
  }
}

// Allowlist lookup by caller's verified Google email
export async function fetchAuthorizedAccountForEmail(
  email: string
): Promise<AuthorizedAccount | null> {
  const key = emailToAccountKey(email);
  try {
    const snap = await getDoc(doc(db, 'authorizedAccounts', key));
    if (!snap.exists()) return null;
    return mapAuthorizedAccountDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `authorizedAccounts/${key}`);
  }
}

// Syncs an authorized user (or exclusive Website Manager) into /users/{uid} and /directory/{uid}
// strictly adhering to the Website Manager's authoritative role & designation,
// while automatically taking basic profile details (name, photo, DOB) from Google sign-in for students.
export async function syncAuthoritativeMemberProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string | null;
  googleDob?: string | null;
  isWebsiteManager: boolean;
  allowlistAccount: AuthorizedAccount | null;
}): Promise<CampusUser> {
  const { uid, email, displayName, photoUrl, googleDob, isWebsiteManager, allowlistAccount } = params;
  const normEmail = normalizeEmail(email);

  const userRef = doc(db, 'users', uid);
  const dirRef = doc(db, 'directory', uid);

  let existingSkills: string[] = [];
  let existingInterests: string[] = [];
  let existingDob: string | undefined;
  let existingEnrolledCourseIds: string[] | undefined;
  let userExists = false;
  let dirExists = false;

  try {
    const [userSnap, dirSnap] = await Promise.all([getDoc(userRef), getDoc(dirRef)]);
    userExists = userSnap.exists();
    dirExists = dirSnap.exists();
    if (userSnap.exists()) {
      const ud = userSnap.data();
      existingSkills = Array.isArray(ud.skills) ? ud.skills : [];
      existingInterests = Array.isArray(ud.interests) ? ud.interests : [];
      existingDob = typeof ud.dateOfBirth === 'string' ? ud.dateOfBirth : undefined;
      if (Array.isArray(ud.enrolledCourseIds)) {
        existingEnrolledCourseIds = ud.enrolledCourseIds as string[];
      }
    }
    if (!existingEnrolledCourseIds && dirSnap.exists()) {
      const dd = dirSnap.data();
      if (Array.isArray(dd.enrolledCourseIds)) {
        existingEnrolledCourseIds = dd.enrolledCourseIds as string[];
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const resolvedEnrolledCourseIds =
    existingEnrolledCourseIds ??
    (Array.isArray(allowlistAccount?.enrolledCourseIds)
      ? allowlistAccount!.enrolledCourseIds
      : undefined);

  const resolvedPhotoUrl = (photoUrl?.trim() || allowlistAccount?.photoUrl || '').slice(0, 500) || undefined;
  const resolvedDob = googleDob?.trim() || existingDob || allowlistAccount?.dateOfBirth || undefined;

  const resolvedName = isWebsiteManager
    ? displayName?.trim() || 'Advitha Shenoy'
    : resolveGoogleSyncedName({
        accountName: allowlistAccount?.name,
        googleDisplayName: displayName,
        email: normEmail,
        preferGoogleName: Boolean(
          allowlistAccount?.nameAutoSyncFromGoogle || allowlistAccount?.role === 'student'
        ),
      });

  const resolvedPassingYear =
    !isWebsiteManager && allowlistAccount?.role === 'student'
      ? allowlistAccount.passingYear
      : undefined;

  const resolvedSemester =
    !isWebsiteManager && allowlistAccount?.role === 'student'
      ? allowlistAccount.semester ??
        (resolvedPassingYear ? deriveSemesterFromPassingYear(resolvedPassingYear) : 5)
      : undefined;

  const authoritative: Omit<CampusUser, 'id' | 'email' | 'titleLabel'> = isWebsiteManager
    ? {
        name: resolvedName,
        photoUrl: resolvedPhotoUrl,
        dateOfBirth: resolvedDob,
        rollOrStaffId: 'BMS-WM-001',
        role: 'website_manager',
        designation: ROLE_META.website_manager.defaultDesignation,
        department: 'CSE',
        majorGroup: 'Digital Campus & Access Governance',
        skills: existingSkills,
        interests: existingInterests,
        activityPointsTarget: 0,
      }
    : {
        name: resolvedName,
        photoUrl: resolvedPhotoUrl,
        dateOfBirth: resolvedDob,
        rollOrStaffId: allowlistAccount!.rollOrStaffId,
        role: allowlistAccount!.role,
        designation: allowlistAccount!.designation,
        department: allowlistAccount!.department,
        majorGroup: allowlistAccount!.majorGroup,
        passingYear: resolvedPassingYear,
        semester: resolvedSemester,
        section: allowlistAccount!.role === 'student' ? allowlistAccount!.section ?? 'A' : undefined,
        adminUnit: allowlistAccount!.role === 'admin' ? allowlistAccount!.adminUnit ?? 'Academic' : undefined,
        assignedProctorId:
          allowlistAccount!.role === 'student' ? allowlistAccount!.assignedProctorId : undefined,
        enrolledCourseIds:
          allowlistAccount!.role === 'student' ? resolvedEnrolledCourseIds : undefined,
        skills: existingSkills,
        interests: existingInterests,
        activityPointsTarget:
          allowlistAccount!.role === 'student' ? allowlistAccount!.activityPointsTarget ?? 100 : 0,
      };

  const baseFields = stripUndefined({
    ownerId: uid,
    name: authoritative.name,
    dateOfBirth: authoritative.dateOfBirth,
    photoUrl: authoritative.photoUrl,
    rollOrStaffId: authoritative.rollOrStaffId,
    role: authoritative.role,
    designation: authoritative.designation,
    department: authoritative.department,
    majorGroup: authoritative.majorGroup,
    passingYear: authoritative.passingYear,
    semester: authoritative.semester,
    section: authoritative.section,
    adminUnit: authoritative.adminUnit,
    assignedProctorId: authoritative.assignedProctorId,
    skills: authoritative.skills.slice(0, 20),
    interests: authoritative.interests.slice(0, 20),
    activityPointsTarget: Math.round(authoritative.activityPointsTarget),
  });

  const updateFields = stripUndefined({
    name: authoritative.name,
    dateOfBirth: authoritative.dateOfBirth,
    photoUrl: authoritative.photoUrl,
    rollOrStaffId: authoritative.rollOrStaffId,
    role: authoritative.role,
    designation: authoritative.designation,
    department: authoritative.department,
    majorGroup: authoritative.majorGroup,
    passingYear: authoritative.passingYear,
    semester: authoritative.semester,
    section: authoritative.section,
    adminUnit: authoritative.adminUnit,
    assignedProctorId: authoritative.assignedProctorId,
    skills: authoritative.skills.slice(0, 20),
    interests: authoritative.interests.slice(0, 20),
    activityPointsTarget: Math.round(authoritative.activityPointsTarget),
    updatedAt: serverTimestamp(),
  });

  try {
    if (!userExists) {
      await setDoc(userRef, {
        ...baseFields,
        email: normEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, updateFields);
    }

    if (!dirExists) {
      await setDoc(dirRef, {
        ...baseFields,
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(dirRef, updateFields);
    }

    if (!isWebsiteManager && allowlistAccount) {
      await updateDoc(
        doc(db, 'authorizedAccounts', allowlistAccount.id),
        stripUndefined({
          name: authoritative.name,
          dateOfBirth: authoritative.dateOfBirth,
          photoUrl: authoritative.photoUrl,
          linkedUid: uid,
          lastLoginAt: new Date().toISOString(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    return {
      id: uid,
      email: normEmail,
      ...authoritative,
      titleLabel: ROLE_META[authoritative.role].titleLabel,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateOwnSkillPreferences(
  uid: string,
  skills: string[],
  interests: string[],
  dateOfBirth?: string
): Promise<void> {
  const payload = stripUndefined({
    skills: skills.slice(0, 20),
    interests: interests.slice(0, 20),
    dateOfBirth: dateOfBirth?.trim() || undefined,
    updatedAt: serverTimestamp(),
  });
  try {
    await Promise.all([
      updateDoc(doc(db, 'users', uid), payload),
      updateDoc(doc(db, 'directory', uid), payload),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Website Manager Exclusive Dynamic Branches & Departments CRUD ---

export async function createCustomDepartmentDoc(
  input: Omit<CustomCampusDepartment, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
): Promise<CustomCampusDepartment> {
  const cleanCode = normalizeDepartmentCode(input.code);
  const id = `${input.kind}_${cleanCode}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  const nowIso = new Date().toISOString();

  const payload = stripUndefined({
    visibility: 'campus',
    kind: input.kind,
    code: cleanCode,
    name: input.name.trim(),
    degree: input.degree?.trim() || undefined,
    stream: input.stream?.trim() || undefined,
    blockLocation: input.blockLocation?.trim() || undefined,
    majorGroups:
      input.majorGroups && input.majorGroups.length > 0
        ? input.majorGroups.map((g) => g.trim()).filter(Boolean).slice(0, 15)
        : undefined,
    summary: input.summary?.trim() || undefined,
    createdBy: WEBSITE_MANAGER_EMAIL,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'departments', id), payload);
    return {
      id,
      kind: input.kind,
      code: cleanCode,
      name: input.name.trim(),
      degree: input.degree?.trim() || undefined,
      stream: input.stream?.trim() || undefined,
      blockLocation: input.blockLocation?.trim() || undefined,
      majorGroups:
        input.majorGroups && input.majorGroups.length > 0
          ? input.majorGroups.map((g) => g.trim()).filter(Boolean).slice(0, 15)
          : undefined,
      summary: input.summary?.trim() || undefined,
      createdBy: WEBSITE_MANAGER_EMAIL,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `departments/${id}`);
  }
}

export async function deleteCustomDepartmentDoc(deptId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'departments', deptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `departments/${deptId}`);
  }
}

// --- Website Manager Exclusive Access Control CRUD ---

export async function upsertAuthorizedAccountDoc(
  input: Omit<AuthorizedAccount, 'id' | 'createdAt' | 'updatedAt' | 'linkedUid' | 'lastLoginAt'>,
  isEdit: boolean
): Promise<AuthorizedAccount> {
  const normEmail = normalizeEmail(input.email);
  const key = emailToAccountKey(normEmail);
  const ref = doc(db, 'authorizedAccounts', key);

  const resolvedPassingYear =
    input.role === 'student' && input.passingYear ? Math.round(input.passingYear) : undefined;
  const resolvedSemester =
    input.role === 'student'
      ? Math.round(
          input.semester ??
            (resolvedPassingYear ? deriveSemesterFromPassingYear(resolvedPassingYear) : 5)
        )
      : undefined;

  const coreFields = stripUndefined({
    name: input.name.trim() || PENDING_GOOGLE_NAME,
    nameAutoSyncFromGoogle: Boolean(input.nameAutoSyncFromGoogle),
    dateOfBirth: input.dateOfBirth?.trim() || undefined,
    photoUrl: input.photoUrl?.trim() || undefined,
    rollOrStaffId: input.rollOrStaffId.trim().toUpperCase(),
    role: input.role,
    designation: input.designation.trim(),
    department: normalizeDepartmentCode(input.department) || input.department,
    majorGroup: input.majorGroup.trim(),
    passingYear: resolvedPassingYear,
    semester: resolvedSemester,
    section: input.role === 'student' ? input.section?.trim().toUpperCase() || 'A' : undefined,
    adminUnit: input.role === 'admin' ? input.adminUnit ?? 'Academic' : undefined,
    assignedProctorId:
      input.role === 'student' && input.assignedProctorId ? input.assignedProctorId : undefined,
    activityPointsTarget: input.role === 'student' ? Math.round(input.activityPointsTarget || 100) : 0,
    status: input.status,
    grantedBy: WEBSITE_MANAGER_EMAIL,
  });

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...coreFields,
        email: normEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...coreFields,
        updatedAt: serverTimestamp(),
      });

      // Also sync linked user's live /users & /directory doc if they have already signed in before
      const linkedUid = existingSnap.data()?.linkedUid as string | undefined;
      if (linkedUid) {
        const memberSync = stripUndefined({
          name: coreFields.name,
          dateOfBirth: coreFields.dateOfBirth,
          photoUrl: coreFields.photoUrl,
          rollOrStaffId: coreFields.rollOrStaffId,
          role: coreFields.role,
          designation: coreFields.designation,
          department: coreFields.department,
          majorGroup: coreFields.majorGroup,
          passingYear: coreFields.passingYear,
          semester: coreFields.semester,
          section: coreFields.section,
          adminUnit: coreFields.adminUnit,
          assignedProctorId: coreFields.assignedProctorId,
          activityPointsTarget: coreFields.activityPointsTarget,
          updatedAt: serverTimestamp(),
        });
        await Promise.allSettled([
          updateDoc(doc(db, 'users', linkedUid), memberSync),
          updateDoc(doc(db, 'directory', linkedUid), memberSync),
        ]);
      }
    }

    const nowIso = new Date().toISOString();
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Record<string, unknown>)
      : null;

    return {
      id: key,
      email: normEmail,
      name: String(coreFields.name),
      nameAutoSyncFromGoogle: Boolean(coreFields.nameAutoSyncFromGoogle),
      dateOfBirth: coreFields.dateOfBirth as string | undefined,
      photoUrl: coreFields.photoUrl as string | undefined,
      rollOrStaffId: String(coreFields.rollOrStaffId),
      role: input.role,
      designation: String(coreFields.designation),
      department: String(coreFields.department),
      majorGroup: String(coreFields.majorGroup),
      passingYear: coreFields.passingYear as number | undefined,
      semester: coreFields.semester as number | undefined,
      section: coreFields.section as string | undefined,
      adminUnit: coreFields.adminUnit as AuthorizedAccount['adminUnit'],
      assignedProctorId: coreFields.assignedProctorId as string | undefined,
      activityPointsTarget: Number(coreFields.activityPointsTarget ?? 0),
      status: input.status,
      grantedBy: WEBSITE_MANAGER_EMAIL,
      linkedUid: existingData?.linkedUid as string | undefined,
      lastLoginAt: existingData?.lastLoginAt as string | undefined,
      createdAt: existingData ? tsToIso(existingData.createdAt, nowIso) : nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isEdit ? OperationType.UPDATE : OperationType.CREATE,
      `authorizedAccounts/${key}`
    );
  }
}

export async function updateAuthorizedAccountStatusDoc(
  accountKey: string,
  status: AccountAccessStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'authorizedAccounts', accountKey), {
      status,
      grantedBy: WEBSITE_MANAGER_EMAIL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `authorizedAccounts/${accountKey}`);
  }
}

export async function deleteAuthorizedAccountDoc(accountKey: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'authorizedAccounts', accountKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `authorizedAccounts/${accountKey}`);
  }
}

export async function loadAuthenticatedCampusState(currentUser: CampusUser): Promise<CampusState> {
  const isManager = currentUser.role === 'website_manager';
  const staff = isStaffRole(currentUser.role);
  const uid = currentUser.id;

  try {
    const [
      deptsSnap,
      authAccountsSnap,
      dirSnap,
      coursesSnap,
      extraClassesSnap,
      testLogsSnap,
      testScoresSnap,
      gradesSnap,
      attendanceSnap,
      eventsSnap,
      regsSnap,
      ledgerSnap,
      docsSnap,
      adminRecordsSnap,
      booksSnap,
      loansSnap,
      notesSnap,
      noticesSnap,
      drivesSnap,
      issuesSnap,
      suggestionsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'departments'), where('visibility', '==', 'campus'), limit(50))),
      isManager
        ? getDocs(query(collection(db, 'authorizedAccounts'), limit(100)))
        : Promise.resolve(null),
      getDocs(query(collection(db, 'directory'), where('visibility', '==', 'campus'), limit(100))),
      getDocs(query(collection(db, 'courses'), where('visibility', '==', 'campus'), limit(80))),
      getDocs(query(collection(db, 'extraClasses'), where('visibility', '==', 'campus'), limit(80))),
      getDocs(query(collection(db, 'testLogs'), where('visibility', '==', 'campus'), limit(80))),
      staff
        ? getDocs(query(collection(db, 'testScores'), limit(150)))
        : getDocs(query(collection(db, 'testScores'), where('studentId', '==', uid), limit(100))),
      staff
        ? getDocs(query(collection(db, 'grades'), limit(100)))
        : getDocs(query(collection(db, 'grades'), where('studentId', '==', uid), limit(50))),
      staff
        ? getDocs(query(collection(db, 'attendance'), limit(150)))
        : getDocs(query(collection(db, 'attendance'), where('studentId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'events'), where('visibility', '==', 'campus'), limit(50))),
      staff
        ? getDocs(query(collection(db, 'eventRegistrations'), limit(100)))
        : getDocs(query(collection(db, 'eventRegistrations'), where('studentId', '==', uid), limit(50))),
      staff
        ? getDocs(query(collection(db, 'activityLedger'), limit(100)))
        : getDocs(query(collection(db, 'activityLedger'), where('studentId', '==', uid), limit(50))),
      staff
        ? getDocs(query(collection(db, 'documentRequests'), limit(100)))
        : getDocs(query(collection(db, 'documentRequests'), where('studentId', '==', uid), limit(50))),
      staff
        ? getDocs(query(collection(db, 'adminRecords'), limit(100)))
        : getDocs(query(collection(db, 'adminRecords'), where('studentId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'libraryBooks'), where('visibility', '==', 'campus'), limit(80))),
      staff
        ? getDocs(query(collection(db, 'libraryLoans'), limit(100)))
        : getDocs(query(collection(db, 'libraryLoans'), where('studentId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'referenceNotes'), where('visibility', '==', 'campus'), limit(80))),
      getDocs(query(collection(db, 'announcements'), where('visibility', '==', 'campus'), limit(50))),
      getDocs(query(collection(db, 'placementDrives'), where('visibility', '==', 'campus'), limit(50))),
      staff
        ? getDocs(query(collection(db, 'issues'), limit(100)))
        : getDocs(query(collection(db, 'issues'), where('studentId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'suggestions'), where('visibility', '==', 'campus'), limit(80))),
    ]);

    const customDepartments: CustomCampusDepartment[] = deptsSnap.docs
      .map((d) => mapCustomDepartmentDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.name.localeCompare(b.name));

    const authorizedAccounts: AuthorizedAccount[] = authAccountsSnap
      ? authAccountsSnap.docs
          .map((d) => mapAuthorizedAccountDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : [];

    const users: CampusUser[] = dirSnap.docs.map((d) => {
      const data = d.data();
      const role = data.role as CampusUser['role'];
      return {
        id: d.id,
        name: data.name,
        dateOfBirth: data.dateOfBirth,
        photoUrl: data.photoUrl,
        rollOrStaffId: data.rollOrStaffId,
        role,
        designation: data.designation ?? ROLE_META[role]?.defaultDesignation ?? 'BMSCE Member',
        department: data.department,
        majorGroup: data.majorGroup,
        passingYear: data.passingYear,
        semester: data.semester,
        section: data.section,
        adminUnit: data.adminUnit,
        assignedProctorId: data.assignedProctorId,
        enrolledCourseIds: Array.isArray(data.enrolledCourseIds)
          ? (data.enrolledCourseIds as string[])
          : undefined,
        skills: data.skills ?? [],
        interests: data.interests ?? [],
        activityPointsTarget: data.activityPointsTarget ?? 100,
        titleLabel: ROLE_META[role]?.titleLabel ?? 'BMSCE Member',
      };
    });

    if (!users.some((u) => u.id === currentUser.id)) {
      users.unshift(currentUser);
    }

    const courses: Course[] = coursesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: data.code,
        title: data.title,
        department: data.department,
        majorGroup: data.majorGroup,
        semester: data.semester,
        section: data.section,
        credits: data.credits,
        facultyId: data.facultyId,
        facultyName: data.facultyName,
        facultyEmail: data.facultyEmail,
        schedule: data.schedule ?? [],
      };
    });

    const extraClasses: ExtraClassSession[] = extraClassesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          courseId: data.courseId,
          courseCode: data.courseCode,
          courseTitle: data.courseTitle,
          department: data.department,
          semester: data.semester,
          section: data.section,
          facultyId: data.facultyId,
          facultyName: data.facultyName,
          date: data.date,
          day: data.day,
          startHour: data.startHour,
          endHour: data.endHour,
          room: data.room,
          topic: data.topic,
          status: data.status,
          createdAt: tsToIso(data.createdAt),
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startHour - b.startHour);

    const testLogs: TestLog[] = testLogsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          courseId: data.courseId,
          courseCode: data.courseCode,
          department: data.department,
          semester: data.semester,
          section: data.section,
          title: data.title,
          testType: data.testType,
          date: data.date,
          maxMarks: data.maxMarks,
          syllabusUnits: data.syllabusUnits,
          createdById: data.createdById,
          createdByName: data.createdByName,
          createdAt: tsToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const testScores: TestScore[] = testScoresSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        testLogId: data.testLogId,
        courseId: data.courseId,
        studentId: data.studentId,
        studentName: data.studentName,
        studentUsn: data.studentUsn,
        department: data.department,
        marksObtained: data.marksObtained,
        maxMarks: data.maxMarks,
        remarks: data.remarks,
        gradedBy: data.gradedBy,
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const grades: GradeRecord[] = gradesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        studentId: data.studentId,
        studentName: data.studentName,
        studentUsn: data.studentUsn,
        courseId: data.courseId,
        department: data.department,
        internalMarks: data.internalMarks,
        assignmentMarks: data.assignmentMarks,
        examMarks: data.examMarks,
        remarks: data.remarks,
        updatedAt: tsToIso(data.updatedAt),
        updatedBy: data.updatedBy,
      };
    });

    const attendance: AttendanceRecord[] = attendanceSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        studentId: data.studentId,
        courseId: data.courseId,
        date: data.date,
        day: data.day,
        slotLabel: data.slotLabel,
        status: data.status,
        eventId: data.eventId,
        eventTitle: data.eventTitle,
        markedBy: data.markedBy,
      };
    });

    const events: CampusEvent[] = eventsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          category: data.category,
          department: data.department,
          date: data.date,
          day: data.day,
          startHour: data.startHour,
          endHour: data.endHour,
          venue: data.venue,
          organizerId: data.organizerId,
          organizerName: data.organizerName,
          activityPoints: data.activityPoints,
          capacity: data.capacity,
          registeredCount: data.registeredCount,
          skillTags: data.skillTags ?? [],
          interestTags: data.interestTags ?? [],
          description: data.description,
          featuredImage: data.featuredImage,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const registrations: EventRegistration[] = regsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        eventId: data.eventId,
        studentId: data.studentId,
        studentName: data.studentName,
        studentUsn: data.studentUsn,
        studentDepartment: data.studentDepartment,
        registeredAt: data.registeredAt,
        status: data.status,
        confirmedAt: data.confirmedAt,
        confirmedBy: data.confirmedBy,
        awardedPoints: data.awardedPoints,
        compensatoryCourseIds: data.compensatoryCourseIds ?? [],
      };
    });

    const activityLedger: ActivityLedgerEntry[] = ledgerSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        studentId: data.studentId,
        eventId: data.eventId,
        eventTitle: data.eventTitle,
        category: data.category,
        points: data.points,
        awardedAt: data.awardedAt,
        confirmedBy: data.confirmedBy,
      };
    });

    const documentRequests: DocumentRequest[] = docsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          referenceNo: data.referenceNo,
          studentId: data.studentId,
          studentName: data.studentName,
          studentRollId: data.studentRollId,
          department: data.department,
          majorGroup: data.majorGroup,
          documentType: data.documentType,
          targetAdminUnit: data.targetAdminUnit,
          purpose: data.purpose,
          urgency: data.urgency,
          assignedProctorId: data.assignedProctorId,
          currentStage: data.currentStage,
          issuedCertificateCode: data.issuedCertificateCode,
          history: data.history ?? [],
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const adminOfficeRecords: AdminOfficeRecord[] = adminRecordsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          adminUnit: data.adminUnit,
          recordType: data.recordType,
          title: data.title,
          studentId: data.studentId,
          studentName: data.studentName,
          studentRollId: data.studentRollId,
          department: data.department,
          referenceCode: data.referenceCode,
          status: data.status,
          details: data.details,
          officeNotes: data.officeNotes,
          assignedToName: data.assignedToName,
          createdById: data.createdById,
          createdByName: data.createdByName,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const libraryBooks: LibraryBook[] = booksSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        isbn: data.isbn,
        title: data.title,
        author: data.author,
        department: data.department,
        subject: data.subject,
        shelfLocation: data.shelfLocation,
        callNumber: data.callNumber,
        format: data.format,
        totalCopies: data.totalCopies,
        availableCopies: data.availableCopies,
        publicationYear: data.publicationYear,
        eResourceUrl: data.eResourceUrl,
        description: data.description,
      };
    });

    const libraryLoans: LibraryLoan[] = loansSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        bookId: data.bookId,
        bookTitle: data.bookTitle,
        isbn: data.isbn,
        studentId: data.studentId,
        studentName: data.studentName,
        borrowedAt: data.borrowedAt,
        dueDate: data.dueDate,
        returnedAt: data.returnedAt,
        status: data.status,
        renewalCount: data.renewalCount,
      };
    });

    const referenceNotes: ReferenceNote[] = notesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          department: data.department,
          courseId: data.courseId,
          courseCode: data.courseCode,
          courseTitle: data.courseTitle,
          semester: data.semester,
          section: data.section,
          resourceType: data.resourceType,
          contributorId: data.contributorId,
          contributorName: data.contributorName,
          contributorRole: data.contributorRole,
          contributorBatch: data.contributorBatch,
          verifiedByFaculty: Boolean(data.verifiedByFaculty),
          upvotes: data.upvotes ?? 0,
          upvotedBy: data.upvotedBy ?? [],
          bookmarkedBy: data.bookmarkedBy ?? [],
          pageCount: data.pageCount,
          summary: data.summary,
          contentNotes: data.contentNotes,
          externalUrl: data.externalUrl,
          keyTopics: data.keyTopics ?? [],
          uploadedAt: data.uploadedAt,
        };
      })
      .sort((a, b) => b.upvotes - a.upvotes);

    const announcements: Announcement[] = noticesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          body: data.body,
          category: data.category,
          scopeDepartment: data.scopeDepartment,
          priority: data.priority,
          pinned: Boolean(data.pinned),
          authorId: data.authorId,
          authorName: data.authorName,
          authorRole: data.authorRole,
          createdAt: tsToIso(data.createdAt),
        };
      })
      .sort((a, b) =>
        a.pinned === b.pinned ? b.createdAt.localeCompare(a.createdAt) : a.pinned ? -1 : 1
      );

    const placementDrives: PlacementDrive[] = drivesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          company: data.company,
          roleTitle: data.roleTitle,
          packageLabel: data.packageLabel,
          driveDate: data.driveDate,
          location: data.location,
          eligibleDepartments: data.eligibleDepartments ?? [],
          minCgpa: data.minCgpa,
          minActivityPoints: data.minActivityPoints,
          skillsPreferred: data.skillsPreferred ?? [],
          applicants: data.applicants ?? [],
          shortlisted: data.shortlisted ?? [],
          status: data.status,
        };
      })
      .sort((a, b) => a.driveDate.localeCompare(b.driveDate));

    const issues: CampusIssue[] = issuesSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ticketNo: data.ticketNo,
          studentId: data.studentId,
          studentName: data.studentName,
          studentUsn: data.studentUsn,
          department: data.department,
          section: data.section,
          category: data.category,
          priority: data.priority,
          subject: data.subject,
          description: data.description,
          status: data.status,
          staffResponse: data.staffResponse,
          resolvedBy: data.resolvedBy,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const suggestions: AnonymousSuggestion[] = suggestionsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          category: data.category,
          departmentScope: data.departmentScope,
          title: data.title,
          message: data.message,
          status: data.status,
          staffResponse: data.staffResponse,
          respondedBy: data.respondedBy,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      customDepartments,
      authorizedAccounts,
      users,
      courses,
      extraClasses,
      testLogs,
      testScores,
      grades,
      attendance,
      events,
      registrations,
      activityLedger,
      documentRequests,
      adminOfficeRecords,
      libraryBooks,
      libraryLoans,
      referenceNotes,
      announcements,
      placementDrives,
      issues,
      suggestions,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bmsce-campus-state');
  }
}

// --- Institutional Collection CRUD Operations ---

export async function createCourseDoc(course: Course): Promise<void> {
  try {
    await setDoc(
      doc(db, 'courses', course.id),
      stripUndefined({
        visibility: 'campus',
        code: course.code,
        title: course.title,
        department: course.department,
        majorGroup: course.majorGroup,
        semester: Math.round(course.semester),
        section: course.section?.trim().toUpperCase() || 'ALL',
        credits: Math.round(course.credits),
        facultyId: course.facultyId,
        facultyName: course.facultyName,
        facultyEmail: course.facultyEmail?.trim() || undefined,
        schedule: course.schedule,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${course.id}`);
  }
}

export async function updateCourseAssignmentDoc(course: Course): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'courses', course.id),
      stripUndefined({
        title: course.title,
        department: course.department,
        majorGroup: course.majorGroup,
        semester: Math.round(course.semester),
        section: course.section?.trim().toUpperCase() || 'ALL',
        credits: Math.round(course.credits),
        facultyId: course.facultyId,
        facultyName: course.facultyName,
        facultyEmail: course.facultyEmail?.trim() || undefined,
        schedule: course.schedule,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${course.id}`);
  }
}

export async function deleteCourseDoc(courseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${courseId}`);
  }
}

export async function updateStudentCourseSelectionsDoc(
  studentId: string,
  enrolledCourseIds: string[]
): Promise<void> {
  const cleanIds = Array.from(new Set(enrolledCourseIds.filter(Boolean))).slice(0, 40);
  try {
    await updateDoc(doc(db, 'directory', studentId), {
      enrolledCourseIds: cleanIds,
      updatedAt: serverTimestamp(),
    });
    await Promise.allSettled([
      updateDoc(doc(db, 'users', studentId), {
        enrolledCourseIds: cleanIds,
        updatedAt: serverTimestamp(),
      }),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `directory/${studentId}`);
  }
}

export async function createExtraClassDoc(session: ExtraClassSession): Promise<void> {
  try {
    await setDoc(doc(db, 'extraClasses', session.id), {
      visibility: 'campus',
      courseId: session.courseId,
      courseCode: session.courseCode,
      courseTitle: session.courseTitle,
      department: session.department,
      semester: Math.round(session.semester),
      section: session.section.trim().toUpperCase() || 'A',
      facultyId: session.facultyId,
      facultyName: session.facultyName,
      date: session.date,
      day: session.day,
      startHour: Math.round(session.startHour),
      endHour: Math.round(session.endHour),
      room: session.room,
      topic: session.topic,
      status: session.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `extraClasses/${session.id}`);
  }
}

export async function updateExtraClassStatusDoc(
  sessionId: string,
  status: ExtraClassSession['status'],
  topic?: string,
  room?: string
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'extraClasses', sessionId),
      stripUndefined({
        status,
        topic: topic?.trim() || undefined,
        room: room?.trim() || undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `extraClasses/${sessionId}`);
  }
}

export async function createTestLogDoc(testLog: TestLog): Promise<void> {
  try {
    await setDoc(doc(db, 'testLogs', testLog.id), {
      visibility: 'campus',
      courseId: testLog.courseId,
      courseCode: testLog.courseCode,
      department: testLog.department,
      semester: Math.round(testLog.semester),
      section: testLog.section.trim().toUpperCase() || 'A',
      title: testLog.title,
      testType: testLog.testType,
      date: testLog.date,
      maxMarks: Math.round(testLog.maxMarks),
      syllabusUnits: testLog.syllabusUnits,
      createdById: testLog.createdById,
      createdByName: testLog.createdByName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `testLogs/${testLog.id}`);
  }
}

export async function upsertTestScoreDoc(score: TestScore, exists: boolean): Promise<void> {
  try {
    const ref = doc(db, 'testScores', score.id);
    if (!exists) {
      await setDoc(
        ref,
        stripUndefined({
          testLogId: score.testLogId,
          courseId: score.courseId,
          studentId: score.studentId,
          studentName: score.studentName,
          studentUsn: score.studentUsn,
          department: score.department,
          marksObtained: Number(score.marksObtained),
          maxMarks: Math.round(score.maxMarks),
          remarks: score.remarks?.trim() || undefined,
          gradedBy: score.gradedBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          marksObtained: Number(score.marksObtained),
          maxMarks: Math.round(score.maxMarks),
          remarks: score.remarks?.trim() || undefined,
          gradedBy: score.gradedBy,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(
      error,
      exists ? OperationType.UPDATE : OperationType.CREATE,
      `testScores/${score.id}`
    );
  }
}

export async function createAdminOfficeRecordDoc(record: AdminOfficeRecord): Promise<void> {
  try {
    await setDoc(
      doc(db, 'adminRecords', record.id),
      stripUndefined({
        adminUnit: record.adminUnit,
        recordType: record.recordType,
        title: record.title,
        studentId: record.studentId || undefined,
        studentName: record.studentName || undefined,
        studentRollId: record.studentRollId || undefined,
        department: record.department || undefined,
        referenceCode: record.referenceCode,
        status: record.status,
        details: record.details,
        officeNotes: record.officeNotes?.trim() || undefined,
        assignedToName: record.assignedToName,
        createdById: record.createdById,
        createdByName: record.createdByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminRecords/${record.id}`);
  }
}

export async function updateAdminOfficeRecordDoc(
  recordId: string,
  status: AdminRecordStatus,
  officeNotes: string,
  assignedToName: string
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'adminRecords', recordId),
      stripUndefined({
        status,
        officeNotes: officeNotes.trim() || undefined,
        assignedToName,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `adminRecords/${recordId}`);
  }
}

export async function upsertGradeDoc(grade: GradeRecord, exists: boolean): Promise<void> {
  try {
    const ref = doc(db, 'grades', grade.id);
    if (!exists) {
      await setDoc(
        ref,
        stripUndefined({
          studentId: grade.studentId,
          studentName: grade.studentName,
          studentUsn: grade.studentUsn,
          courseId: grade.courseId,
          department: grade.department,
          internalMarks: Math.round(grade.internalMarks),
          assignmentMarks: Math.round(grade.assignmentMarks),
          examMarks: Math.round(grade.examMarks),
          remarks: grade.remarks?.trim() || undefined,
          updatedBy: grade.updatedBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          internalMarks: Math.round(grade.internalMarks),
          assignmentMarks: Math.round(grade.assignmentMarks),
          examMarks: Math.round(grade.examMarks),
          remarks: grade.remarks?.trim() || undefined,
          updatedBy: grade.updatedBy,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, `grades/${grade.id}`);
  }
}

export async function createAttendanceDoc(record: AttendanceRecord): Promise<void> {
  try {
    await setDoc(
      doc(db, 'attendance', record.id),
      stripUndefined({
        studentId: record.studentId,
        courseId: record.courseId,
        date: record.date,
        day: record.day,
        slotLabel: record.slotLabel,
        status: record.status,
        eventId: record.eventId,
        eventTitle: record.eventTitle,
        markedBy: record.markedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `attendance/${record.id}`);
  }
}

export async function createEventDoc(event: CampusEvent): Promise<void> {
  try {
    await setDoc(
      doc(db, 'events', event.id),
      stripUndefined({
        visibility: 'campus',
        title: event.title,
        category: event.category,
        department: event.department,
        date: event.date,
        day: event.day,
        startHour: Math.round(event.startHour),
        endHour: Math.round(event.endHour),
        venue: event.venue,
        organizerId: event.organizerId,
        organizerName: event.organizerName,
        activityPoints: Math.round(event.activityPoints),
        capacity: Math.round(event.capacity),
        registeredCount: 0,
        skillTags: event.skillTags,
        interestTags: event.interestTags,
        description: event.description,
        featuredImage: event.featuredImage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `events/${event.id}`);
  }
}

export async function registerForEventDoc(
  registration: EventRegistration,
  nextRegisteredCount: number
): Promise<void> {
  try {
    await setDoc(doc(db, 'eventRegistrations', registration.id), {
      eventId: registration.eventId,
      studentId: registration.studentId,
      studentName: registration.studentName,
      studentUsn: registration.studentUsn,
      studentDepartment: registration.studentDepartment,
      registeredAt: registration.registeredAt,
      status: 'registered',
      awardedPoints: 0,
      compensatoryCourseIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'events', registration.eventId), {
      registeredCount: Math.round(nextRegisteredCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `eventRegistrations/${registration.id}`);
  }
}

export async function confirmRegistrationDoc(
  updatedReg: EventRegistration,
  newAttendance: AttendanceRecord[],
  newLedger: ActivityLedgerEntry | null
): Promise<void> {
  try {
    await updateDoc(doc(db, 'eventRegistrations', updatedReg.id), {
      status: 'confirmed',
      confirmedAt: updatedReg.confirmedAt ?? new Date().toISOString(),
      confirmedBy: updatedReg.confirmedBy ?? 'BMSCE Organizer',
      awardedPoints: Math.round(updatedReg.awardedPoints),
      compensatoryCourseIds: updatedReg.compensatoryCourseIds,
      updatedAt: serverTimestamp(),
    });

    for (const att of newAttendance) {
      await createAttendanceDoc(att);
    }

    if (newLedger) {
      await setDoc(doc(db, 'activityLedger', newLedger.id), {
        studentId: newLedger.studentId,
        eventId: newLedger.eventId,
        eventTitle: newLedger.eventTitle,
        category: newLedger.category,
        points: Math.round(newLedger.points),
        awardedAt: newLedger.awardedAt,
        confirmedBy: newLedger.confirmedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `eventRegistrations/${updatedReg.id}`);
  }
}

export async function createDocumentRequestDoc(req: DocumentRequest): Promise<void> {
  try {
    await setDoc(doc(db, 'documentRequests', req.id), {
      referenceNo: req.referenceNo,
      studentId: req.studentId,
      studentName: req.studentName,
      studentRollId: req.studentRollId,
      department: req.department,
      majorGroup: req.majorGroup,
      documentType: req.documentType,
      targetAdminUnit: req.targetAdminUnit,
      purpose: req.purpose,
      urgency: req.urgency,
      assignedProctorId: req.assignedProctorId,
      currentStage: 'proctor',
      history: req.history,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `documentRequests/${req.id}`);
  }
}

export async function updateDocumentRequestDoc(req: DocumentRequest): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'documentRequests', req.id),
      stripUndefined({
        currentStage: req.currentStage,
        issuedCertificateCode: req.issuedCertificateCode,
        history: req.history,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `documentRequests/${req.id}`);
  }
}

export async function createLibraryBookDoc(book: LibraryBook): Promise<void> {
  try {
    await setDoc(
      doc(db, 'libraryBooks', book.id),
      stripUndefined({
        visibility: 'campus',
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        department: book.department,
        subject: book.subject,
        shelfLocation: book.shelfLocation,
        callNumber: book.callNumber?.trim() || undefined,
        format: book.format,
        totalCopies: Math.round(book.totalCopies),
        availableCopies: Math.round(book.availableCopies),
        publicationYear: Math.round(book.publicationYear),
        eResourceUrl: book.eResourceUrl?.trim() || undefined,
        description: book.description?.trim() || undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `libraryBooks/${book.id}`);
  }
}

export async function updateLibraryBookDoc(book: LibraryBook): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'libraryBooks', book.id),
      stripUndefined({
        title: book.title,
        author: book.author,
        department: book.department,
        subject: book.subject,
        format: book.format,
        shelfLocation: book.shelfLocation,
        callNumber: book.callNumber?.trim() || undefined,
        eResourceUrl: book.eResourceUrl?.trim() || undefined,
        description: book.description?.trim() || undefined,
        totalCopies: Math.round(book.totalCopies),
        availableCopies: Math.max(0, Math.min(Math.round(book.totalCopies), Math.round(book.availableCopies))),
        publicationYear: Math.round(book.publicationYear),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `libraryBooks/${book.id}`);
  }
}

export async function deleteLibraryBookDoc(bookId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'libraryBooks', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `libraryBooks/${bookId}`);
  }
}

export async function checkoutLibraryLoanDoc(
  loan: LibraryLoan,
  nextAvailableCopies: number
): Promise<void> {
  try {
    await setDoc(doc(db, 'libraryLoans', loan.id), {
      bookId: loan.bookId,
      bookTitle: loan.bookTitle,
      isbn: loan.isbn,
      studentId: loan.studentId,
      studentName: loan.studentName,
      borrowedAt: loan.borrowedAt,
      dueDate: loan.dueDate,
      status: 'borrowed',
      renewalCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'libraryBooks', loan.bookId), {
      availableCopies: Math.max(0, Math.round(nextAvailableCopies)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `libraryLoans/${loan.id}`);
  }
}

export async function renewLibraryLoanDoc(
  loanId: string,
  newDueDate: string,
  newRenewalCount: number
): Promise<void> {
  try {
    await updateDoc(doc(db, 'libraryLoans', loanId), {
      dueDate: newDueDate,
      renewalCount: Math.round(newRenewalCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `libraryLoans/${loanId}`);
  }
}

export async function returnLibraryLoanDoc(
  loanId: string,
  bookId: string,
  returnedAt: string,
  nextAvailableCopies: number
): Promise<void> {
  try {
    await updateDoc(doc(db, 'libraryLoans', loanId), {
      status: 'returned',
      returnedAt,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'libraryBooks', bookId), {
      availableCopies: Math.round(nextAvailableCopies),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `libraryLoans/${loanId}`);
  }
}

export async function createReferenceNoteDoc(note: ReferenceNote): Promise<void> {
  try {
    await setDoc(
      doc(db, 'referenceNotes', note.id),
      stripUndefined({
        visibility: 'campus',
        title: note.title,
        department: note.department,
        courseId: note.courseId || undefined,
        courseCode: note.courseCode,
        courseTitle: note.courseTitle,
        semester: Math.round(note.semester),
        section: note.section?.trim().toUpperCase() || undefined,
        resourceType: note.resourceType,
        contributorId: note.contributorId,
        contributorName: note.contributorName,
        contributorRole: note.contributorRole,
        contributorBatch: note.contributorBatch,
        verifiedByFaculty: Boolean(note.verifiedByFaculty),
        upvotes: Math.round(note.upvotes),
        upvotedBy: note.upvotedBy,
        bookmarkedBy: note.bookmarkedBy,
        pageCount: Math.round(note.pageCount),
        summary: note.summary,
        contentNotes: note.contentNotes,
        externalUrl: note.externalUrl || undefined,
        keyTopics: note.keyTopics,
        uploadedAt: note.uploadedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `referenceNotes/${note.id}`);
  }
}

export async function updateReferenceNoteUpvoteDoc(
  noteId: string,
  upvotes: number,
  upvotedBy: string[]
): Promise<void> {
  try {
    await updateDoc(doc(db, 'referenceNotes', noteId), {
      upvotes: Math.round(upvotes),
      upvotedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `referenceNotes/${noteId}`);
  }
}

export async function updateReferenceNoteBookmarkDoc(
  noteId: string,
  bookmarkedBy: string[]
): Promise<void> {
  try {
    await updateDoc(doc(db, 'referenceNotes', noteId), {
      bookmarkedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `referenceNotes/${noteId}`);
  }
}

export async function verifyReferenceNoteDoc(
  noteId: string,
  verifiedByFaculty: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'referenceNotes', noteId), {
      verifiedByFaculty,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `referenceNotes/${noteId}`);
  }
}

export async function createAnnouncementDoc(notice: Announcement): Promise<void> {
  try {
    await setDoc(doc(db, 'announcements', notice.id), {
      visibility: 'campus',
      title: notice.title,
      body: notice.body,
      category: notice.category,
      scopeDepartment: notice.scopeDepartment,
      priority: notice.priority,
      pinned: Boolean(notice.pinned),
      authorId: notice.authorId,
      authorName: notice.authorName,
      authorRole: notice.authorRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcements/${notice.id}`);
  }
}

export async function toggleAnnouncementPinDoc(
  noticeId: string,
  pinned: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'announcements', noticeId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `announcements/${noticeId}`);
  }
}

export async function createPlacementDriveDoc(drive: PlacementDrive): Promise<void> {
  try {
    await setDoc(doc(db, 'placementDrives', drive.id), {
      visibility: 'campus',
      company: drive.company,
      roleTitle: drive.roleTitle,
      packageLabel: drive.packageLabel,
      driveDate: drive.driveDate,
      location: drive.location,
      eligibleDepartments: drive.eligibleDepartments,
      minCgpa: Number(drive.minCgpa),
      minActivityPoints: Math.round(drive.minActivityPoints),
      skillsPreferred: drive.skillsPreferred,
      applicants: [],
      shortlisted: [],
      status: drive.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `placementDrives/${drive.id}`);
  }
}

export async function applyToPlacementDriveDoc(
  driveId: string,
  applicants: string[]
): Promise<void> {
  try {
    await updateDoc(doc(db, 'placementDrives', driveId), {
      applicants,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `placementDrives/${driveId}`);
  }
}

export async function updatePlacementShortlistDoc(
  driveId: string,
  shortlisted: string[],
  status: PlacementDrive['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'placementDrives', driveId), {
      shortlisted,
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `placementDrives/${driveId}`);
  }
}

export async function createCampusIssueDoc(issue: CampusIssue): Promise<void> {
  try {
    await setDoc(
      doc(db, 'issues', issue.id),
      stripUndefined({
        ticketNo: issue.ticketNo,
        studentId: issue.studentId,
        studentName: issue.studentName,
        studentUsn: issue.studentUsn,
        department: issue.department,
        section: issue.section,
        category: issue.category,
        priority: issue.priority,
        subject: issue.subject,
        description: issue.description,
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `issues/${issue.id}`);
  }
}

export async function updateCampusIssueDoc(
  issueId: string,
  status: IssueStatus,
  staffResponse: string,
  resolvedBy: string
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'issues', issueId),
      stripUndefined({
        status,
        staffResponse: staffResponse.trim() || undefined,
        resolvedBy,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `issues/${issueId}`);
  }
}

// Strictly anonymous write: never attaches uid, email, name, or USN
export async function createAnonymousSuggestionDoc(suggestion: AnonymousSuggestion): Promise<void> {
  try {
    await setDoc(doc(db, 'suggestions', suggestion.id), {
      visibility: 'campus',
      category: suggestion.category,
      departmentScope: suggestion.departmentScope,
      title: suggestion.title,
      message: suggestion.message,
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `suggestions/${suggestion.id}`);
  }
}

export async function respondToSuggestionDoc(
  suggestionId: string,
  status: AnonymousSuggestion['status'],
  staffResponse: string,
  respondedBy: string
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'suggestions', suggestionId),
      stripUndefined({
        status,
        staffResponse: staffResponse.trim() || undefined,
        respondedBy,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `suggestions/${suggestionId}`);
  }
}
