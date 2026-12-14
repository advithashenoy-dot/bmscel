import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Library,
  LifeBuoy,
  Lightbulb,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';
import {
  applyToPlacementDriveDoc,
  checkoutLibraryLoanDoc,
  confirmRegistrationDoc,
  createAdminOfficeRecordDoc,
  createAnnouncementDoc,
  createAnonymousSuggestionDoc,
  createAttendanceDoc,
  createCampusIssueDoc,
  createCourseDoc,
  createCustomDepartmentDoc,
  createDocumentRequestDoc,
  createEventDoc,
  createExtraClassDoc,
  createLibraryBookDoc,
  createPlacementDriveDoc,
  createReferenceNoteDoc,
  createSafeId,
  createTestLogDoc,
  deleteAuthorizedAccountDoc,
  deleteCourseDoc,
  deleteCustomDepartmentDoc,
  deleteLibraryBookDoc,
  EMPTY_CAMPUS_STATE,
  fetchAuthorizedAccountForEmail,
  loadAuthenticatedCampusState,
  loadPublicCampusFeed,
  registerForEventDoc,
  renewLibraryLoanDoc,
  respondToSuggestionDoc,
  returnLibraryLoanDoc,
  syncAuthoritativeMemberProfile,
  toggleAnnouncementPinDoc,
  updateAdminOfficeRecordDoc,
  updateAuthorizedAccountStatusDoc,
  updateCampusIssueDoc,
  updateCourseAssignmentDoc,
  updateDocumentRequestDoc,
  updateExtraClassStatusDoc,
  updateLibraryBookDoc,
  updateOwnSkillPreferences,
  updatePlacementShortlistDoc,
  updateReferenceNoteBookmarkDoc,
  updateReferenceNoteUpvoteDoc,
  updateStudentCourseSelectionsDoc,
  upsertAuthorizedAccountDoc,
  upsertGradeDoc,
  upsertTestScoreDoc,
  verifyReferenceNoteDoc,
} from './lib/bmsceFirestore';
import {
  addDaysIso,
  buildAnonymousSuggestionPayload,
  canAccessWebsiteManager,
  confirmEventParticipation,
  DEFAULT_LOAN_DAYS,
  emailToAccountKey,
  evaluateLoginAccess,
  isLibraryDepartmentUser,
  isWebsiteManagerEmail,
  MAX_RENEWALS,
  normalizeEmail,
  processDocumentDecision,
  routeDocumentToAdminUnit,
} from './lib/campusRules';
import { BMSCE_INSTITUTION, ROLE_META, WEBSITE_MANAGER_EMAIL } from './data/bmsceCatalog';
import { SAMPLE_LIBRARY_BOOKS, SAMPLE_LIBRARY_GUIDES } from './data/bmsceLibrarySampleData';
import {
  createInitialDemoState,
  DEMO_PERSONAS,
  PUBLIC_SAMPLE_ANNOUNCEMENTS,
  PUBLIC_SAMPLE_CUSTOM_DEPARTMENTS,
  PUBLIC_SAMPLE_EVENTS,
  type DemoPersona,
} from './data/bmsceSampleData';
import { BmsceCrest, CampusErrorBoundary, ToastStack, type ToastMessage } from './components/BmsceCrest';
import { WorkspaceSkeleton } from './components/ui/CampusVisuals';
import { QuickJumpModal } from './components/ui/QuickJumpModal';
import { BmscePublicPortal } from './components/BmscePublicPortal';
import { AccessDeniedScreen } from './components/AccessDeniedScreen';
import { WebsiteManagerView } from './components/WebsiteManagerView';
import { ProfilePreferencesModal } from './components/ProfilePreferencesModal';
import { OverviewDashboard, type NavSection } from './components/OverviewDashboard';
import { AcademicsView } from './components/AcademicsView';
import { TimetableView } from './components/TimetableView';
import { EventsView } from './components/EventsView';
import { DocumentsView } from './components/DocumentsView';
import { LibraryView } from './components/LibraryView';
import { LibraryFacultyView } from './components/LibraryFacultyView';
import { AcademicGovernanceView } from './components/AcademicGovernanceView';
import { TeacherWorkspaceView } from './components/TeacherWorkspaceView';
import { HodPortalView } from './components/HodPortalView';
import { PrincipalPortalView } from './components/PrincipalPortalView';
import { AdminDepartmentView } from './components/AdminDepartmentView';
import { ReferenceHubView } from './components/ReferenceHubView';
import { CalendarNoticesView, PlacementCellView } from './components/CalendarNoticesPlacementView';
import { DirectoryView } from './components/DirectoryView';
import { IssuesView } from './components/IssuesView';
import { SuggestionBoxView } from './components/SuggestionBoxView';
import type {
  AccountAccessStatus,
  AdminOfficeRecord,
  AdminRecordStatus,
  AdminUnit,
  Announcement,
  AnonymousSuggestion,
  AttendanceRecord,
  AuthorizedAccount,
  CampusEvent,
  CampusIssue,
  CampusState,
  CampusUser,
  Course,
  CustomCampusDepartment,
  DocumentRequest,
  DocumentType,
  EventRegistration,
  ExtraClassSession,
  GradeRecord,
  IssueCategory,
  IssueStatus,
  LibraryBook,
  LibraryLoan,
  PlacementDrive,
  ReferenceNote,
  SuggestionCategory,
  TestLog,
  TestScore,
  UserRole,
} from './types/campus';

type NavItem = { id: NavSection; label: string; icon: typeof LayoutDashboard };

const ALL_NAV_MAP: Record<NavSection, NavItem> = {
  'access-manager': { id: 'access-manager', label: 'Website Manager', icon: KeyRound },
  overview: { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  'library-faculty': { id: 'library-faculty', label: 'Library Faculty Desk', icon: Library },
  'academic-gov': { id: 'academic-gov', label: 'Academic Governance', icon: Building2 },
  teaching: { id: 'teaching', label: 'Faculty Teaching Desk', icon: ClipboardCheck },
  'hod-desk': { id: 'hod-desk', label: 'HOD Portal', icon: ShieldCheck },
  'principal-desk': { id: 'principal-desk', label: 'Principal Command', icon: Landmark },
  'admin-desk': { id: 'admin-desk', label: 'Admin Section Desk', icon: Building2 },
  academics: { id: 'academics', label: 'Grades & Attendance', icon: GraduationCap },
  timetable: { id: 'timetable', label: 'Section Timetable', icon: CalendarRange },
  events: { id: 'events', label: 'Events & Suggestions', icon: Sparkles },
  documents: { id: 'documents', label: 'Document Requests', icon: FileCheck2 },
  library: { id: 'library', label: 'Central Library', icon: BookOpen },
  reference: { id: 'reference', label: 'Senior Notes Hub', icon: BookMarked },
  calendar: { id: 'calendar', label: 'Calendar & Notices', icon: CalendarDays },
  placement: { id: 'placement', label: 'Placement Cell', icon: Briefcase },
  directory: { id: 'directory', label: 'BMSCE Directory', icon: Users },
  issues: { id: 'issues', label: 'Student Issues', icon: LifeBuoy },
  suggestions: { id: 'suggestions', label: 'Suggestion Box', icon: Lightbulb },
};

function getDefaultNavForRole(role: UserRole): NavSection {
  if (role === 'website_manager') return 'access-manager';
  if (role === 'librarian') return 'library-faculty';
  if (role === 'hod') return 'hod-desk';
  if (role === 'principal') return 'principal-desk';
  if (role === 'admin') return 'admin-desk';
  if (role === 'placement') return 'placement';
  return 'overview';
}

function getNavItemsForUser(user: CampusUser): NavItem[] {
  const managerAllowed = canAccessWebsiteManager(user.email, user.role);
  const libraryStaff = isLibraryDepartmentUser(user);

  // Exact student workspace feature set (includes Central Library)
  if (user.role === 'student') {
    return [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'academics', label: 'My Courses (View Only)', icon: GraduationCap },
      { id: 'timetable', label: 'Section Timetable', icon: CalendarRange },
      { id: 'events', label: 'Events & Suggestions', icon: Sparkles },
      { id: 'library', label: 'Central Library', icon: BookOpen },
      { id: 'documents', label: 'Apply For', icon: FileCheck2 },
      { id: 'issues', label: 'Raise an Issue', icon: LifeBuoy },
      { id: 'suggestions', label: 'Suggestion Box', icon: Lightbulb },
    ];
  }

  let ids: NavSection[];
  switch (user.role) {
    case 'website_manager':
      ids = [
        'access-manager',
        'overview',
        'principal-desk',
        'academic-gov',
        'admin-desk',
        'library-faculty',
        'library',
        'documents',
        'academics',
        'timetable',
        'events',
        'reference',
        'calendar',
        'placement',
        'directory',
        'issues',
        'suggestions',
      ];
      break;
    case 'librarian':
      ids = [
        'library-faculty',
        'library',
        'overview',
        'calendar',
        'reference',
        'issues',
        'suggestions',
        'directory',
      ];
      break;
    case 'hod':
      ids = [
        'hod-desk',
        'overview',
        'academic-gov',
        'teaching',
        'timetable',
        'documents',
        'academics',
        'library',
        'events',
        'reference',
        'calendar',
        'placement',
        'directory',
        'issues',
        'suggestions',
      ];
      break;
    case 'principal':
      ids = [
        'principal-desk',
        'overview',
        'academic-gov',
        'admin-desk',
        'documents',
        'academics',
        'timetable',
        'library',
        'events',
        'calendar',
        'placement',
        'reference',
        'directory',
        'issues',
        'suggestions',
      ];
      break;
    case 'admin': {
      const isAcademicUnit = !user.adminUnit || user.adminUnit === 'Academic';
      ids = [
        'admin-desk',
        'overview',
        ...(isAcademicUnit ? (['academic-gov', 'timetable'] as NavSection[]) : []),
        ...(libraryStaff ? (['library-faculty'] as NavSection[]) : []),
        'documents',
        'library',
        'calendar',
        'events',
        'directory',
        'issues',
        'suggestions',
      ];
      break;
    }
    case 'placement':
      ids = [
        'placement',
        'overview',
        'library',
        'calendar',
        'events',
        'academics',
        'directory',
        'suggestions',
      ];
      break;
    case 'proctor':
      ids = [
        'overview',
        'teaching',
        'documents',
        'academics',
        'timetable',
        'library',
        ...(libraryStaff ? (['library-faculty'] as NavSection[]) : []),
        'events',
        'calendar',
        'reference',
        'issues',
        'suggestions',
        'directory',
      ];
      break;
    case 'faculty':
    default:
      ids = [
        'overview',
        'teaching',
        ...(libraryStaff ? (['library-faculty'] as NavSection[]) : []),
        'academics',
        'timetable',
        'library',
        'events',
        'reference',
        'calendar',
        'issues',
        'suggestions',
        'directory',
      ];
      break;
  }

  return Array.from(new Set(ids))
    .filter((id) => id !== 'access-manager' || managerAllowed)
    .map((id) => ALL_NAV_MAP[id]);
}

function PortalShell() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publicEvents, setPublicEvents] = useState<CampusEvent[]>([]);
  const [publicAnnouncements, setPublicAnnouncements] = useState<Announcement[]>([]);
  const [publicCustomDepartments, setPublicCustomDepartments] = useState<CustomCampusDepartment[]>([]);
  const [publicFeedLoading, setPublicFeedLoading] = useState(true);

  const [currentUser, setCurrentUser] = useState<CampusUser | null>(null);
  const [accessDeniedReason, setAccessDeniedReason] = useState<
    'not_provisioned' | 'revoked' | 'unverified_email' | null
  >(null);
  const [recheckingAccess, setRecheckingAccess] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [state, setState] = useState<CampusState>(EMPTY_CAMPUS_STATE);
  const [stateLoading, setStateLoading] = useState(false);
  const [demoActive, setDemoActive] = useState(false);
  const [activeDemoPersonaId, setActiveDemoPersonaId] = useState<string>('');
  const demoActiveRef = useRef(false);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    demoActiveRef.current = demoActive;
  }, [demoActive]);

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = createSafeId('toast');
    setToasts([{ id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Load public BMSCE homepage feed & verify Firestore connection
  useEffect(() => {
    testFirestoreConnection();
    let mounted = true;
    loadPublicCampusFeed().then((feed) => {
      if (!mounted) return;
      setPublicEvents(feed.events);
      setPublicAnnouncements(feed.announcements);
      setPublicCustomDepartments(feed.customDepartments);
      setPublicFeedLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const verifyAndLoadSession = useCallback(
    async (user: FirebaseUser) => {
      setStateLoading(true);
      try {
        const email = user.email ?? '';
        const isManager = isWebsiteManagerEmail(email);
        const allowlistAccount =
          !isManager && email ? await fetchAuthorizedAccountForEmail(email) : null;

        const decision = evaluateLoginAccess(email, Boolean(user.emailVerified), allowlistAccount);

        if (!decision.granted) {
          setCurrentUser(null);
          setState(EMPTY_CAMPUS_STATE);
          setAccessDeniedReason(decision.reason);
          return;
        }

        setAccessDeniedReason(null);
        const profile = await syncAuthoritativeMemberProfile({
          uid: user.uid,
          email,
          displayName: user.displayName ?? '',
          photoUrl: user.photoURL,
          isWebsiteManager: decision.isWebsiteManager,
          allowlistAccount: decision.isWebsiteManager ? null : decision.account,
        });

        setCurrentUser(profile);
        setActiveNav(getDefaultNavForRole(profile.role));

        const campusData = await loadAuthenticatedCampusState(profile);
        setState(campusData);
        setPublicCustomDepartments(campusData.customDepartments);
      } catch (err) {
        notify('error', 'Unable to verify BMSCE account authorization. Please retry.');
        console.error(err);
      } finally {
        setStateLoading(false);
        setAuthReady(true);
        setRecheckingAccess(false);
      }
    },
    [notify]
  );

  // Listen to Firebase Auth state & enforce strict allowlist gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        if (!demoActiveRef.current) {
          setCurrentUser(null);
          setAccessDeniedReason(null);
          setState(EMPTY_CAMPUS_STATE);
        }
        setAuthReady(true);
        return;
      }
      setDemoActive(false);
      setActiveDemoPersonaId('');
      await verifyAndLoadSession(user);
    });
    return () => unsub();
  }, [verifyAndLoadSession]);

  const handleRecheckAccess = async () => {
    if (!fbUser) return;
    setRecheckingAccess(true);
    await verifyAndLoadSession(fbUser);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In was cancelled or blocked. Please allow popups and try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartDemo = (persona: DemoPersona) => {
    const initialDemo = createInitialDemoState();
    setDemoActive(true);
    demoActiveRef.current = true;
    setActiveDemoPersonaId(persona.id);
    setState(initialDemo);
    setCurrentUser(persona.user);
    setAccessDeniedReason(null);
    setAuthError(null);
    setMobileMenuOpen(false);
    setSettingsOpen(false);
    setActiveNav(getDefaultNavForRole(persona.user.role));
    notify(
      'info',
      `Entered ${ROLE_META[persona.user.role].label} demo workspace as ${persona.user.name}.`
    );
  };

  const handleSwitchDemoPersona = (personaId: string) => {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId);
    if (!persona) return;
    const latestUser = state.users.find((u) => u.id === persona.user.id) ?? persona.user;
    setActiveDemoPersonaId(persona.id);
    setCurrentUser(latestUser);
    setMobileMenuOpen(false);
    setSettingsOpen(false);
    setActiveNav(getDefaultNavForRole(latestUser.role));
    notify(
      'info',
      `Switched Demo Role to ${ROLE_META[latestUser.role].label} (${latestUser.name}).`
    );
  };

  const handleResetDemoData = () => {
    const fresh = createInitialDemoState();
    setState(fresh);
    const activePersona = DEMO_PERSONAS.find((p) => p.id === activeDemoPersonaId);
    if (activePersona) {
      const resetUser = fresh.users.find((u) => u.id === activePersona.user.id) ?? activePersona.user;
      setCurrentUser(resetUser);
    }
    notify('success', 'Reset all demo sample data back to initial BMSCE campus snapshot.');
  };

  const handleSignOut = async () => {
    if (demoActive) {
      setDemoActive(false);
      demoActiveRef.current = false;
      setActiveDemoPersonaId('');
      setCurrentUser(null);
      setState(EMPTY_CAMPUS_STATE);
      setActiveNav('overview');
      setSettingsOpen(false);
      setAccessDeniedReason(null);
      notify('info', 'Exited BMSCE interactive role demo mode.');
      return;
    }
    await signOut(auth);
    setActiveNav('overview');
    setSettingsOpen(false);
    setAccessDeniedReason(null);
    notify('info', 'Signed out of B.M.S. College of Engineering portal.');
  };

  const handleSaveSkillPreferences = async (
    skills: string[],
    interests: string[],
    dateOfBirth?: string
  ) => {
    if (!currentUser) return;
    setProfileSaving(true);
    try {
      if (!demoActive) {
        await updateOwnSkillPreferences(currentUser.id, skills, interests, dateOfBirth);
      }
      const updatedUser: CampusUser = { ...currentUser, skills, interests, dateOfBirth };
      setCurrentUser(updatedUser);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? updatedUser : u)),
      }));
      setSettingsOpen(false);
      notify('success', 'Updated your personal profile and campus event preferences.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setProfileSaving(false);
    }
  };

  // --- Website Manager Exclusive Dynamic Branches & Departments Handlers ---

  const handleCreateDepartment = async (
    input: Omit<CustomCampusDepartment, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => {
    const now = new Date().toISOString();
    const created: CustomCampusDepartment = demoActive
      ? {
          ...input,
          id: createSafeId('cdept'),
          createdBy: currentUser?.email ?? WEBSITE_MANAGER_EMAIL,
          createdAt: now,
          updatedAt: now,
        }
      : await createCustomDepartmentDoc(input);
    setState((prev) => ({
      ...prev,
      customDepartments: [...prev.customDepartments, created].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
    if (!demoActive) {
      setPublicCustomDepartments((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    notify(
      'success',
      `Created ${created.kind === 'academic' ? 'academic branch' : 'administrative department'} "${created.name}".`
    );
  };

  const handleDeleteDepartment = async (deptId: string) => {
    try {
      if (!demoActive) {
        await deleteCustomDepartmentDoc(deptId);
      }
      setState((prev) => ({
        ...prev,
        customDepartments: prev.customDepartments.filter((d) => d.id !== deptId),
      }));
      if (!demoActive) {
        setPublicCustomDepartments((prev) => prev.filter((d) => d.id !== deptId));
      }
      notify('info', 'Removed custom branch/department from BMSCE registry.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to remove department.');
    }
  };

  // --- Website Manager Exclusive Access Handlers ---

  const handleSaveAuthorizedAccount = async (
    input: Omit<AuthorizedAccount, 'id' | 'createdAt' | 'updatedAt' | 'linkedUid' | 'lastLoginAt'>,
    isEdit: boolean
  ) => {
    try {
      let saved: AuthorizedAccount;
      if (demoActive) {
        const now = new Date().toISOString();
        const key = emailToAccountKey(input.email);
        const existing = state.authorizedAccounts.find((a) => a.id === key);
        saved = {
          ...input,
          id: key,
          email: normalizeEmail(input.email),
          linkedUid: existing?.linkedUid,
          lastLoginAt: existing?.lastLoginAt,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
      } else {
        saved = await upsertAuthorizedAccountDoc(input, isEdit);
      }
      setState((prev) => {
        const exists = prev.authorizedAccounts.some((a) => a.id === saved.id);
        return {
          ...prev,
          authorizedAccounts: exists
            ? prev.authorizedAccounts.map((a) => (a.id === saved.id ? saved : a))
            : [saved, ...prev.authorizedAccounts],
          users: saved.linkedUid
            ? prev.users.map((u) =>
                u.id === saved.linkedUid
                  ? {
                      ...u,
                      name: saved.name,
                      dateOfBirth: saved.dateOfBirth,
                      photoUrl: saved.photoUrl,
                      rollOrStaffId: saved.rollOrStaffId,
                      role: saved.role,
                      designation: saved.designation,
                      department: saved.department,
                      majorGroup: saved.majorGroup,
                      passingYear: saved.passingYear,
                      semester: saved.semester,
                      section: saved.section,
                      adminUnit: saved.adminUnit,
                      assignedProctorId: saved.assignedProctorId,
                      activityPointsTarget: saved.activityPointsTarget,
                      titleLabel: ROLE_META[saved.role].titleLabel,
                    }
                  : u
              )
            : prev.users,
        };
      });
      notify(
        'success',
        isEdit
          ? `Updated ${saved.email} (${ROLE_META[saved.role].label}).`
          : `Granted portal access to ${saved.email} as ${ROLE_META[saved.role].label}.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to update authorized account.');
      throw err;
    }
  };

  const handleToggleAccountStatus = async (
    accountKey: string,
    nextStatus: AccountAccessStatus
  ) => {
    try {
      if (!demoActive) {
        await updateAuthorizedAccountStatusDoc(accountKey, nextStatus);
      }
      setState((prev) => ({
        ...prev,
        authorizedAccounts: prev.authorizedAccounts.map((a) =>
          a.id === accountKey
            ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() }
            : a
        ),
      }));
      notify(
        'success',
        nextStatus === 'active'
          ? 'Restored user portal access.'
          : 'Revoked user portal access. They will be denied at login.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to change account status.');
    }
  };

  const handleDeleteAuthorizedAccount = async (accountKey: string) => {
    try {
      if (!demoActive) {
        await deleteAuthorizedAccountDoc(accountKey);
      }
      setState((prev) => ({
        ...prev,
        authorizedAccounts: prev.authorizedAccounts.filter((a) => a.id !== accountKey),
      }));
      notify('info', 'Removed account from BMSCE authorized registry.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to remove account.');
    }
  };

  // --- Production Firestore Campus Action Handlers (with in-memory Demo Sandbox support) ---

  const handleCreateCourse = async (courseInput: Omit<Course, 'id'>) => {
    const course: Course = { ...courseInput, id: createSafeId('crs') };
    if (!demoActive) await createCourseDoc(course);
    setState((prev) => ({ ...prev, courses: [course, ...prev.courses] }));
    notify('success', `Published course ${course.code} — ${course.title}.`);
  };

  const handleUpdateCourse = async (course: Course) => {
    if (!demoActive) await updateCourseAssignmentDoc(course);
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === course.id ? course : c)),
    }));
    notify('success', `Updated timetable & faculty assignment for ${course.code}.`);
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!demoActive) await deleteCourseDoc(courseId);
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
    }));
    notify('info', 'Removed course from department timetable.');
  };

  const handleUpdateStudentCourses = async (studentId: string, courseIds: string[]) => {
    if (!demoActive) await updateStudentCourseSelectionsDoc(studentId, courseIds);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === studentId ? { ...u, enrolledCourseIds: courseIds } : u
      ),
    }));
    notify('success', 'Updated student course registrations.');
  };

  const handleCreateExtraClass = async (
    sessionInput: Omit<ExtraClassSession, 'id' | 'createdAt' | 'status'>
  ) => {
    const session: ExtraClassSession = {
      ...sessionInput,
      id: createSafeId('ext'),
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    if (!demoActive) await createExtraClassDoc(session);
    setState((prev) => ({
      ...prev,
      extraClasses: [...prev.extraClasses, session].sort(
        (a, b) => a.date.localeCompare(b.date) || a.startHour - b.startHour
      ),
    }));
    notify('success', `Scheduled extra class for ${session.courseCode} on ${session.date}.`);
  };

  const handleUpdateExtraClassStatus = async (
    sessionId: string,
    status: ExtraClassSession['status']
  ) => {
    if (!demoActive) await updateExtraClassStatusDoc(sessionId, status);
    setState((prev) => ({
      ...prev,
      extraClasses: prev.extraClasses.map((ex) =>
        ex.id === sessionId ? { ...ex, status } : ex
      ),
    }));
    notify('info', `Extra class marked as ${status}.`);
  };

  const handleCreateTestLog = async (
    logInput: Omit<TestLog, 'id' | 'createdAt' | 'createdById' | 'createdByName'>
  ) => {
    if (!currentUser) return;
    const log: TestLog = {
      ...logInput,
      id: createSafeId('tst'),
      createdById: currentUser.id,
      createdByName: currentUser.name,
      createdAt: new Date().toISOString(),
    };
    if (!demoActive) await createTestLogDoc(log);
    setState((prev) => ({
      ...prev,
      testLogs: [log, ...prev.testLogs],
    }));
    notify('success', `Created test log "${log.title}" (${log.courseCode}).`);
  };

  const handleSaveTestScore = async (scoreInput: Omit<TestScore, 'id' | 'updatedAt'>) => {
    const existing = state.testScores.find(
      (s) => s.testLogId === scoreInput.testLogId && s.studentId === scoreInput.studentId
    );
    const score: TestScore = {
      ...scoreInput,
      id: existing ? existing.id : createSafeId('tsc'),
      updatedAt: new Date().toISOString(),
    };
    if (!demoActive) await upsertTestScoreDoc(score, Boolean(existing));
    setState((prev) => ({
      ...prev,
      testScores: existing
        ? prev.testScores.map((s) => (s.id === score.id ? score : s))
        : [score, ...prev.testScores],
    }));
    notify('success', `Saved test score for ${score.studentName}.`);
  };

  const handleSaveGrade = async (payload: {
    studentId: string;
    studentName: string;
    studentUsn: string;
    courseId: string;
    department: Course['department'];
    internalMarks: number;
    assignmentMarks: number;
    examMarks: number;
    remarks?: string;
  }) => {
    if (!currentUser) return;
    const existing = state.grades.find(
      (g) => g.studentId === payload.studentId && g.courseId === payload.courseId
    );
    const grade: GradeRecord = {
      id: existing ? existing.id : createSafeId('grd'),
      ...payload,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser.name,
    };
    if (!demoActive) await upsertGradeDoc(grade, Boolean(existing));
    setState((prev) => ({
      ...prev,
      grades: existing
        ? prev.grades.map((g) => (g.id === grade.id ? grade : g))
        : [grade, ...prev.grades],
    }));
    notify('success', `Saved VTU marks & remarks for ${payload.studentName}.`);
  };

  const handleMarkAttendance = async (recordInput: Omit<AttendanceRecord, 'id'>) => {
    const rec: AttendanceRecord = { ...recordInput, id: createSafeId('att') };
    if (!demoActive) await createAttendanceDoc(rec);
    setState((prev) => ({ ...prev, attendance: [rec, ...prev.attendance] }));
    notify('success', `Logged ${rec.status} attendance for ${rec.date}.`);
  };

  const handleBatchMarkAttendance = async (
    recordsInput: Array<Omit<AttendanceRecord, 'id' | 'markedBy'>>
  ) => {
    if (!currentUser || recordsInput.length === 0) return;
    const built: AttendanceRecord[] = recordsInput.map((item) => ({
      ...item,
      id: createSafeId('att'),
      markedBy: currentUser.name,
    }));
    if (!demoActive) await Promise.all(built.map((rec) => createAttendanceDoc(rec)));
    setState((prev) => ({ ...prev, attendance: [...built, ...prev.attendance] }));
    notify('success', `Recorded attendance for ${built.length} student(s).`);
  };

  const handleCreateAdminRecord = async (input: {
    adminUnit: AdminUnit;
    recordType: string;
    title: string;
    studentId?: string;
    studentName?: string;
    studentRollId?: string;
    department?: string;
    status: AdminRecordStatus;
    details: string;
    officeNotes?: string;
  }) => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    const record: AdminOfficeRecord = {
      id: createSafeId('adm'),
      adminUnit: input.adminUnit,
      recordType: input.recordType,
      title: input.title,
      studentId: input.studentId,
      studentName: input.studentName,
      studentRollId: input.studentRollId,
      department: input.department,
      referenceCode: `BMS-OPS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      status: input.status,
      details: input.details,
      officeNotes: input.officeNotes,
      assignedToName: currentUser.name,
      createdById: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
    };
    if (!demoActive) await createAdminOfficeRecordDoc(record);
    setState((prev) => ({
      ...prev,
      adminOfficeRecords: [record, ...prev.adminOfficeRecords],
    }));
    notify('success', `Logged ${record.adminUnit} office record (${record.referenceCode}).`);
  };

  const handleUpdateAdminRecord = async (
    recordId: string,
    status: AdminRecordStatus,
    officeNotes: string
  ) => {
    if (!currentUser) return;
    if (!demoActive) await updateAdminOfficeRecordDoc(recordId, status, officeNotes, currentUser.name);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      adminOfficeRecords: prev.adminOfficeRecords.map((r) =>
        r.id === recordId
          ? {
              ...r,
              status,
              officeNotes: officeNotes.trim() || r.officeNotes,
              assignedToName: currentUser.name,
              updatedAt: now,
            }
          : r
      ),
    }));
    notify('success', `Updated administrative record status to ${status}.`);
  };

  const handleCreateEvent = async (eventInput: Omit<CampusEvent, 'id' | 'registeredCount'>) => {
    const event: CampusEvent = {
      ...eventInput,
      id: createSafeId('evt'),
      registeredCount: 0,
    };
    if (!demoActive) await createEventDoc(event);
    setState((prev) => ({
      ...prev,
      events: [...prev.events, event].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    if (!demoActive) {
      setPublicEvents((prev) => [...prev, event].sort((a, b) => a.date.localeCompare(b.date)));
    }
    notify('success', `Published BMSCE event "${event.title}".`);
  };

  const handleRegisterEvent = async (eventId: string) => {
    if (!currentUser) return;
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;
    const registration: EventRegistration = {
      id: createSafeId('reg'),
      eventId,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentUsn: currentUser.rollOrStaffId,
      studentDepartment: currentUser.department,
      registeredAt: new Date().toISOString(),
      status: 'registered',
      awardedPoints: 0,
      compensatoryCourseIds: [],
    };
    const nextCount = ev.registeredCount + 1;
    if (!demoActive) await registerForEventDoc(registration, nextCount);
    setState((prev) => ({
      ...prev,
      registrations: [registration, ...prev.registrations],
      events: prev.events.map((e) => (e.id === eventId ? { ...e, registeredCount: nextCount } : e)),
    }));
    notify(
      'success',
      `Registered for "${ev.title}". Compensatory attendance & points activate upon organizer confirmation.`
    );
  };

  const handleConfirmRegistration = async (registrationId: string) => {
    if (!currentUser) return;
    const reg = state.registrations.find((r) => r.id === registrationId);
    if (!reg) return;
    const ev = state.events.find((e) => e.id === reg.eventId);
    if (!ev) return;

    const studentCourses = state.courses.filter((c) => c.department === reg.studentDepartment);
    const result = confirmEventParticipation({
      registration: reg,
      event: ev,
      enrolledCourses: studentCourses,
      existingAttendance: state.attendance,
      existingLedger: state.activityLedger,
      organizerName: currentUser.name,
      timestampIso: new Date().toISOString(),
    });

    if (!demoActive) {
      await confirmRegistrationDoc(
        result.updatedRegistration,
        result.newAttendanceRecords,
        result.newLedgerEntry
      );
    }

    setState((prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) =>
        r.id === registrationId ? result.updatedRegistration : r
      ),
      attendance: [...result.newAttendanceRecords, ...prev.attendance],
      activityLedger: result.newLedgerEntry
        ? [result.newLedgerEntry, ...prev.activityLedger]
        : prev.activityLedger,
    }));

    notify(
      'success',
      `Confirmed ${reg.studentName}: awarded +${ev.activityPoints} pts and ${result.newAttendanceRecords.length} compensatory attendance slot(s).`
    );
  };

  const handleCreateDocumentRequest = async (payload: {
    documentType: DocumentType;
    purpose: string;
    urgency: 'Standard' | 'Urgent';
  }) => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    const targetAdminUnit = routeDocumentToAdminUnit(payload.documentType);
    const req: DocumentRequest = {
      id: createSafeId('doc'),
      referenceNo: `BMS-DOC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentRollId: currentUser.rollOrStaffId,
      department: currentUser.department,
      majorGroup: currentUser.majorGroup,
      documentType: payload.documentType,
      targetAdminUnit,
      purpose: payload.purpose,
      urgency: payload.urgency,
      assignedProctorId: currentUser.assignedProctorId || 'unassigned',
      currentStage: 'proctor',
      createdAt: now,
      updatedAt: now,
      history: [
        {
          stage: 'proctor',
          actorName: currentUser.name,
          actorRole: 'student',
          decision: 'submitted',
          remarks: `Submitted for ${targetAdminUnit} Office issuance.`,
          timestamp: now,
        },
      ],
    };

    if (!demoActive) await createDocumentRequestDoc(req);
    setState((prev) => ({
      ...prev,
      documentRequests: [req, ...prev.documentRequests],
    }));
    notify('success', `Application ${req.referenceNo} submitted to Assigned Proctor.`);
  };

  const handleProcessDocumentRequest = async (
    requestId: string,
    decision: 'approve' | 'return',
    remarks: string
  ) => {
    if (!currentUser) return;
    const req = state.documentRequests.find((r) => r.id === requestId);
    if (!req) return;
    try {
      const updated = processDocumentDecision(
        req,
        currentUser,
        decision,
        remarks,
        new Date().toISOString()
      );
      if (!demoActive) await updateDocumentRequestDoc(updated);
      setState((prev) => ({
        ...prev,
        documentRequests: prev.documentRequests.map((r) => (r.id === requestId ? updated : r)),
      }));
      notify(
        'success',
        updated.currentStage === 'issued'
          ? `Issued official BMSCE document (${updated.issuedCertificateCode}).`
          : decision === 'return'
            ? `Returned ${updated.referenceNo} for revision.`
            : `Approved ${updated.referenceNo} and forwarded to next stage.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to process document.');
    }
  };

  const handleAddBook = async (bookInput: Omit<LibraryBook, 'id'>) => {
    const book: LibraryBook = { ...bookInput, id: createSafeId('book') };
    if (!demoActive) await createLibraryBookDoc(book);
    setState((prev) => ({ ...prev, libraryBooks: [book, ...prev.libraryBooks] }));
    notify('success', `Added "${book.title}" to BMSCE Central Library catalog.`);
  };

  const handleUpdateBook = async (book: LibraryBook) => {
    if (!demoActive) await updateLibraryBookDoc(book);
    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) => (b.id === book.id ? book : b)),
    }));
    notify('success', `Updated catalog record for "${book.title}".`);
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!demoActive) await deleteLibraryBookDoc(bookId);
    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.filter((b) => b.id !== bookId),
    }));
    notify('info', 'Removed book title from Central Library catalog.');
  };

  const handleSeedSampleLibraryResources = async (): Promise<{
    booksAdded: number;
    guidesAdded: number;
  }> => {
    if (!currentUser) return { booksAdded: 0, guidesAdded: 0 };
    const existingIsbns = new Set(
      state.libraryBooks.map((b) => b.isbn.trim().toLowerCase())
    );
    const existingGuideTitles = new Set(
      state.referenceNotes.map((n) => n.title.trim().toLowerCase())
    );

    const addedBooks: LibraryBook[] = [];
    for (const seed of SAMPLE_LIBRARY_BOOKS) {
      if (existingIsbns.has(seed.isbn.trim().toLowerCase())) continue;
      const book: LibraryBook = { ...seed, id: createSafeId('book') };
      if (!demoActive) await createLibraryBookDoc(book);
      addedBooks.push(book);
    }

    const addedGuides: ReferenceNote[] = [];
    const today = new Date().toISOString().slice(0, 10);
    for (const guideSeed of SAMPLE_LIBRARY_GUIDES) {
      if (existingGuideTitles.has(guideSeed.title.trim().toLowerCase())) continue;
      const guide: ReferenceNote = {
        ...guideSeed,
        id: createSafeId('note'),
        contributorId: currentUser.id,
        contributorName: currentUser.name,
        contributorRole: 'Faculty',
        contributorBatch: 'BMSCE Central Library',
        verifiedByFaculty: true,
        upvotes: 0,
        upvotedBy: [],
        bookmarkedBy: [],
        uploadedAt: today,
      };
      if (!demoActive) await createReferenceNoteDoc(guide);
      addedGuides.push(guide);
    }

    if (addedBooks.length > 0 || addedGuides.length > 0) {
      setState((prev) => ({
        ...prev,
        libraryBooks: [...addedBooks, ...prev.libraryBooks],
        referenceNotes: [...addedGuides, ...prev.referenceNotes],
      }));
    }

    notify(
      'success',
      addedBooks.length === 0 && addedGuides.length === 0
        ? 'All curated BMSCE Library sample books & digital guides are already loaded.'
        : `Loaded ${addedBooks.length} sample book(s) and ${addedGuides.length} research guide(s) into Central Library.`
    );
    return { booksAdded: addedBooks.length, guidesAdded: addedGuides.length };
  };

  const handleIssueLoanToMember = async (book: LibraryBook, member: CampusUser) => {
    if (book.availableCopies <= 0) {
      notify('error', `No copies currently available for "${book.title}".`);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const dueDate = addDaysIso(today, DEFAULT_LOAN_DAYS);
    const loan: LibraryLoan = {
      id: createSafeId('loan'),
      bookId: book.id,
      bookTitle: book.title,
      isbn: book.isbn,
      studentId: member.id,
      studentName: member.name,
      borrowedAt: today,
      dueDate,
      status: 'borrowed',
      renewalCount: 0,
    };
    const nextCopies = book.availableCopies - 1;
    if (!demoActive) await checkoutLibraryLoanDoc(loan, nextCopies);
    setState((prev) => ({
      ...prev,
      libraryLoans: [loan, ...prev.libraryLoans],
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === book.id ? { ...b, availableCopies: nextCopies } : b
      ),
    }));
    notify('success', `Issued "${book.title}" to ${member.name} (due ${dueDate}).`);
  };

  const handleCheckoutCart = async (bookIds: string[]) => {
    if (!currentUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const dueDate = addDaysIso(today, DEFAULT_LOAN_DAYS);
    const newLoans: LibraryLoan[] = [];
    const copyUpdates = new Map<string, number>();

    for (const bookId of bookIds) {
      const book = state.libraryBooks.find((b) => b.id === bookId);
      if (!book || book.availableCopies <= 0) continue;
      const loan: LibraryLoan = {
        id: createSafeId('loan'),
        bookId: book.id,
        bookTitle: book.title,
        isbn: book.isbn,
        studentId: currentUser.id,
        studentName: currentUser.name,
        borrowedAt: today,
        dueDate,
        status: 'borrowed',
        renewalCount: 0,
      };
      const nextCopies = book.availableCopies - 1;
      if (!demoActive) await checkoutLibraryLoanDoc(loan, nextCopies);
      newLoans.push(loan);
      copyUpdates.set(book.id, nextCopies);
    }

    setState((prev) => ({
      ...prev,
      libraryLoans: [...newLoans, ...prev.libraryLoans],
      libraryBooks: prev.libraryBooks.map((b) =>
        copyUpdates.has(b.id) ? { ...b, availableCopies: copyUpdates.get(b.id)! } : b
      ),
    }));
    notify('success', `Checked out ${newLoans.length} book(s) due on ${dueDate}.`);
  };

  const handleRenewLoan = async (loanId: string) => {
    const loan = state.libraryLoans.find((l) => l.id === loanId);
    if (!loan || loan.renewalCount >= MAX_RENEWALS) return;
    const nextDue = addDaysIso(loan.dueDate, 7);
    const nextCount = loan.renewalCount + 1;
    if (!demoActive) await renewLibraryLoanDoc(loanId, nextDue, nextCount);
    setState((prev) => ({
      ...prev,
      libraryLoans: prev.libraryLoans.map((l) =>
        l.id === loanId ? { ...l, dueDate: nextDue, renewalCount: nextCount } : l
      ),
    }));
    notify('success', `Renewed "${loan.bookTitle}" until ${nextDue}.`);
  };

  const handleReturnLoan = async (loanId: string) => {
    const loan = state.libraryLoans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'returned') return;
    const book = state.libraryBooks.find((b) => b.id === loan.bookId);
    const nextCopies = book ? Math.min(book.totalCopies, book.availableCopies + 1) : 1;
    const returnedAt = new Date().toISOString().slice(0, 10);
    if (!demoActive) await returnLibraryLoanDoc(loanId, loan.bookId, returnedAt, nextCopies);
    setState((prev) => ({
      ...prev,
      libraryLoans: prev.libraryLoans.map((l) =>
        l.id === loanId ? { ...l, status: 'returned', returnedAt } : l
      ),
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === loan.bookId ? { ...b, availableCopies: nextCopies } : b
      ),
    }));
    notify('success', `Returned "${loan.bookTitle}" to BMSCE Central Library.`);
  };

  const handleCreateNote = async (
    noteInput: Omit<
      ReferenceNote,
      | 'id'
      | 'contributorId'
      | 'contributorName'
      | 'verifiedByFaculty'
      | 'upvotes'
      | 'upvotedBy'
      | 'bookmarkedBy'
      | 'uploadedAt'
    >
  ) => {
    if (!currentUser) return;
    const note: ReferenceNote = {
      ...noteInput,
      id: createSafeId('note'),
      contributorId: currentUser.id,
      contributorName: currentUser.name,
      verifiedByFaculty: currentUser.role !== 'student',
      upvotes: 0,
      upvotedBy: [],
      bookmarkedBy: [],
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    if (!demoActive) await createReferenceNoteDoc(note);
    setState((prev) => ({ ...prev, referenceNotes: [note, ...prev.referenceNotes] }));
    notify('success', `Published "${note.title}" to the BMSCE Reference Hub.`);
  };

  const handleToggleNoteUpvote = async (noteId: string) => {
    if (!currentUser) return;
    const note = state.referenceNotes.find((n) => n.id === noteId);
    if (!note) return;
    const has = note.upvotedBy.includes(currentUser.id);
    const nextBy = has
      ? note.upvotedBy.filter((id) => id !== currentUser.id)
      : [...note.upvotedBy, currentUser.id];
    const nextCount = Math.max(0, note.upvotes + (has ? -1 : 1));
    if (!demoActive) await updateReferenceNoteUpvoteDoc(noteId, nextCount, nextBy);
    setState((prev) => ({
      ...prev,
      referenceNotes: prev.referenceNotes.map((n) =>
        n.id === noteId ? { ...n, upvotes: nextCount, upvotedBy: nextBy } : n
      ),
    }));
  };

  const handleToggleNoteBookmark = async (noteId: string) => {
    if (!currentUser) return;
    const note = state.referenceNotes.find((n) => n.id === noteId);
    if (!note) return;
    const has = note.bookmarkedBy.includes(currentUser.id);
    const nextBy = has
      ? note.bookmarkedBy.filter((id) => id !== currentUser.id)
      : [...note.bookmarkedBy, currentUser.id];
    if (!demoActive) await updateReferenceNoteBookmarkDoc(noteId, nextBy);
    setState((prev) => ({
      ...prev,
      referenceNotes: prev.referenceNotes.map((n) =>
        n.id === noteId ? { ...n, bookmarkedBy: nextBy } : n
      ),
    }));
  };

  const handleVerifyNote = async (noteId: string, verified: boolean) => {
    if (!demoActive) await verifyReferenceNoteDoc(noteId, verified);
    setState((prev) => ({
      ...prev,
      referenceNotes: prev.referenceNotes.map((n) =>
        n.id === noteId ? { ...n, verifiedByFaculty: verified } : n
      ),
    }));
    notify('success', verified ? 'Verified note with BMSCE Faculty endorsement.' : 'Verification removed.');
  };

  const handleCreateAnnouncement = async (
    noticeInput: Omit<Announcement, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>
  ) => {
    if (!currentUser) return;
    const notice: Announcement = {
      ...noticeInput,
      id: createSafeId('ntc'),
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      createdAt: new Date().toISOString(),
    };
    if (!demoActive) await createAnnouncementDoc(notice);
    setState((prev) => ({ ...prev, announcements: [notice, ...prev.announcements] }));
    if (!demoActive) {
      setPublicAnnouncements((prev) => [notice, ...prev]);
    }
    notify('success', `Broadcast official circular "${notice.title}".`);
  };

  const handleTogglePin = async (noticeId: string, pinned: boolean) => {
    if (!demoActive) await toggleAnnouncementPinDoc(noticeId, pinned);
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements
        .map((n) => (n.id === noticeId ? { ...n, pinned } : n))
        .sort((a, b) =>
          a.pinned === b.pinned ? b.createdAt.localeCompare(a.createdAt) : a.pinned ? -1 : 1
        ),
    }));
  };

  const handleCreatePlacementDrive = async (
    driveInput: Omit<PlacementDrive, 'id' | 'applicants' | 'shortlisted'>
  ) => {
    const drive: PlacementDrive = {
      ...driveInput,
      id: createSafeId('drv'),
      applicants: [],
      shortlisted: [],
    };
    if (!demoActive) await createPlacementDriveDoc(drive);
    setState((prev) => ({ ...prev, placementDrives: [drive, ...prev.placementDrives] }));
    notify('success', `Published placement drive for ${drive.company}.`);
  };

  const handleApplyPlacementDrive = async (driveId: string) => {
    if (!currentUser) return;
    const drive = state.placementDrives.find((d) => d.id === driveId);
    if (!drive || drive.applicants.includes(currentUser.id)) return;
    const nextApplicants = [...drive.applicants, currentUser.id];
    if (!demoActive) await applyToPlacementDriveDoc(driveId, nextApplicants);
    setState((prev) => ({
      ...prev,
      placementDrives: prev.placementDrives.map((d) =>
        d.id === driveId ? { ...d, applicants: nextApplicants } : d
      ),
    }));
    notify('success', `Applied to ${drive.company} (${drive.roleTitle}).`);
  };

  const handleToggleShortlist = async (driveId: string, studentId: string) => {
    const drive = state.placementDrives.find((d) => d.id === driveId);
    if (!drive) return;
    const has = drive.shortlisted.includes(studentId);
    const nextShort = has
      ? drive.shortlisted.filter((id) => id !== studentId)
      : [...drive.shortlisted, studentId];
    const nextStatus = nextShort.length > 0 ? 'Shortlisting' : 'Open';
    if (!demoActive) await updatePlacementShortlistDoc(driveId, nextShort, nextStatus);
    setState((prev) => ({
      ...prev,
      placementDrives: prev.placementDrives.map((d) =>
        d.id === driveId ? { ...d, shortlisted: nextShort, status: nextStatus } : d
      ),
    }));
  };

  const handleCreateIssue = async (payload: {
    category: IssueCategory;
    priority: 'Normal' | 'Urgent';
    subject: string;
    description: string;
  }) => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    const issue: CampusIssue = {
      id: createSafeId('iss'),
      ticketNo: `BMS-ISS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentUsn: currentUser.rollOrStaffId,
      department: currentUser.department,
      section: currentUser.section,
      category: payload.category,
      priority: payload.priority,
      subject: payload.subject.trim(),
      description: payload.description.trim(),
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    if (!demoActive) await createCampusIssueDoc(issue);
    setState((prev) => ({ ...prev, issues: [issue, ...prev.issues] }));
    notify('success', `Issue ticket ${issue.ticketNo} logged for BMSCE support.`);
  };

  const handleUpdateIssue = async (
    issueId: string,
    status: IssueStatus,
    staffResponse: string
  ) => {
    if (!currentUser) return;
    if (!demoActive) await updateCampusIssueDoc(issueId, status, staffResponse, currentUser.name);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      issues: prev.issues.map((i) =>
        i.id === issueId
          ? {
              ...i,
              status,
              staffResponse: staffResponse.trim() || i.staffResponse,
              resolvedBy: currentUser.name,
              updatedAt: now,
            }
          : i
      ),
    }));
    notify('success', `Updated issue status to ${status.replace('_', ' ')}.`);
  };

  const handleCreateSuggestion = async (payload: {
    category: SuggestionCategory;
    departmentScope: string;
    title: string;
    message: string;
  }) => {
    const cleanPayload = buildAnonymousSuggestionPayload(payload);
    const now = new Date().toISOString();
    const suggestion: AnonymousSuggestion = {
      id: createSafeId('sug'),
      category: cleanPayload.category as SuggestionCategory,
      departmentScope: cleanPayload.departmentScope,
      title: cleanPayload.title,
      message: cleanPayload.message,
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    };
    if (!demoActive) await createAnonymousSuggestionDoc(suggestion);
    setState((prev) => ({ ...prev, suggestions: [suggestion, ...prev.suggestions] }));
    notify('success', 'Submitted anonymously to the BMSCE Suggestion Box.');
  };

  const handleRespondSuggestion = async (
    suggestionId: string,
    status: AnonymousSuggestion['status'],
    staffResponse: string
  ) => {
    if (!currentUser) return;
    if (!demoActive) await respondToSuggestionDoc(suggestionId, status, staffResponse, currentUser.name);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      suggestions: prev.suggestions.map((s) =>
        s.id === suggestionId
          ? {
              ...s,
              status,
              staffResponse: staffResponse.trim() || s.staffResponse,
              respondedBy: currentUser.name,
              updatedAt: now,
            }
          : s
      ),
    }));
    notify('success', 'Published official response to anonymous suggestion.');
  };

  const navItems = useMemo(
    () => (currentUser ? getNavItemsForUser(currentUser) : []),
    [currentUser]
  );

  useEffect(() => {
    if (!currentUser) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      } else if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUser, mobileMenuOpen]);

  // Initial auth loading screen
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A1931] text-white">
        <div className="flex flex-col items-center gap-4">
          <BmsceCrest size={56} variant="gold-on-dark" />
          <div className="font-editorial text-lg font-semibold">
            B.M.S. College of Engineering, Basavanagudi
          </div>
          <div className="text-xs text-[#E4B64C]">Verifying BMSCE Portal Authorization...</div>
        </div>
      </div>
    );
  }

  // Unauthenticated Public BMSCE Website (shows sample events & notices when live feed is empty)
  if (!fbUser && !demoActive) {
    return (
      <>
        <BmscePublicPortal
          onSignIn={handleGoogleSignIn}
          onDemoSignIn={handleStartDemo}
          authBusy={authBusy}
          authError={authError}
          publicEvents={publicEvents.length > 0 ? publicEvents : PUBLIC_SAMPLE_EVENTS}
          publicAnnouncements={
            publicAnnouncements.length > 0 ? publicAnnouncements : PUBLIC_SAMPLE_ANNOUNCEMENTS
          }
          customDepartments={
            publicCustomDepartments.length > 0
              ? publicCustomDepartments
              : PUBLIC_SAMPLE_CUSTOM_DEPARTMENTS
          }
          feedLoading={publicFeedLoading}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  // Strict Database Allowlist Gate: Deny unlisted or revoked real Google accounts
  if ((!demoActive && (accessDeniedReason || !currentUser)) || !currentUser) {
    return (
      <>
        <AccessDeniedScreen
          email={fbUser?.email ?? ''}
          reason={accessDeniedReason ?? 'not_provisioned'}
          rechecking={recheckingAccess || stateLoading}
          onRecheck={handleRecheckAccess}
          onSignOut={handleSignOut}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const isWebsiteManager = canAccessWebsiteManager(currentUser.email, currentUser.role);
  const activeNavLabel = ALL_NAV_MAP[activeNav]?.label ?? 'Dashboard';

  return (
    <div className="flex min-h-screen bg-[#F7F5F0] text-[#0A1931]">
      {/* Fixed Royal Sapphire Navy Desktop Sidebar */}
      <aside className="bms-navy-panel hidden w-72 shrink-0 flex-col border-r border-white/10 text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <BmsceCrest size={38} variant="gold-on-dark" />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-editorial text-base font-semibold text-white">
              BMSCE Portal
            </div>
            <div className="truncate text-xs font-medium text-[#E4B64C]">
              {ROLE_META[currentUser.role].label} Workspace
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-4" aria-label="Portal sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-white/14 font-semibold text-white shadow-2xs ring-1 ring-[#E4B64C]/45'
                    : 'text-slate-200 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#E4B64C]' : 'text-slate-300'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Signed-in Member Identity Card */}
        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl border border-white/10 bg-white/6 p-3.5">
            <div className="truncate text-xs font-bold text-white">{currentUser.name}</div>
            <div className="mt-0.5 truncate text-xs font-medium text-[#E4B64C]">
              {currentUser.designation}
            </div>
            <div className="mt-0.5 truncate font-mono text-xs text-slate-300">
              {currentUser.rollOrStaffId} · {currentUser.department}
              {currentUser.adminUnit ? ` (${currentUser.adminUnit})` : ''}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/12 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Settings className="h-3.5 w-3.5 text-[#E4B64C]" />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-red-500/20 hover:text-white"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Top Workspace Header + Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E4DFD3] bg-white/95 px-4 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D5CEBE] text-[#0A1931] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate font-editorial font-semibold text-[#0A1931] sm:inline">
                {BMSCE_INSTITUTION.shortName}
              </span>
              <span className="hidden text-slate-400 sm:inline">/</span>
              <span className="truncate font-semibold text-[#0F274A]">{activeNavLabel}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQuickJumpOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#D5CEBE] bg-[#FAF9F5] px-3 py-1.5 text-xs font-semibold text-[#0A1931] transition hover:border-[#0F274A]"
            >
              <Search className="h-3.5 w-3.5 text-[#85580A]" />
              <span className="hidden sm:inline">Quick Jump</span>
              <kbd className="hidden rounded border border-[#D5CEBE] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 md:inline">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden min-h-[38px] items-center gap-2 rounded-xl border border-[#D5CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A1931] transition hover:border-[#0F274A] sm:inline-flex"
            >
              <span className="font-mono text-[#85580A]">{ROLE_META[currentUser.role].label}</span>
              <span className="text-slate-400">·</span>
              <span className="max-w-[160px] truncate">{currentUser.designation}</span>
            </button>
          </div>
        </header>

        {/* Interactive Demo Role Switcher Bar */}
        {demoActive && (
          <div className="no-print border-b border-[#E4DFD3] bg-[#0F274A] px-4 py-2.5 text-white lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Sparkles className="h-4 w-4 shrink-0 text-[#E4B64C]" />
                <span className="font-semibold text-[#E4B64C]">Demo Sandbox Mode</span>
                <span className="hidden text-slate-300 sm:inline">
                  · Sample campus records stay in-memory without modifying live Firebase data
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="demo-role-switcher"
                  className="text-xs font-medium text-slate-200"
                >
                  Switch Role:
                </label>
                <select
                  id="demo-role-switcher"
                  value={activeDemoPersonaId}
                  onChange={(e) => handleSwitchDemoPersona(e.target.value)}
                  className="min-h-[34px] rounded-lg border border-white/25 bg-[#0A1931] px-2.5 py-1 text-xs font-semibold text-white focus:border-[#E4B64C] focus:outline-none"
                >
                  {DEMO_PERSONAS.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {ROLE_META[persona.user.role].label} — {persona.user.name}
                      {persona.user.adminUnit ? ` (${persona.user.adminUnit})` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleResetDemoData}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#E4B64C]" />
                  <span>Reset Data</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E4B64C]/50 bg-[#E4B64C] px-2.5 py-1 text-xs font-semibold text-[#0A1931] transition hover:bg-[#f0c766]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Exit Demo</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {stateLoading ? (
            <WorkspaceSkeleton />
          ) : (
            <div key={`${currentUser.id}-${activeNav}`} className="bms-fade-in">
              {activeNav === 'access-manager' && isWebsiteManager && (
                <WebsiteManagerView
                  currentUser={currentUser}
                  accounts={state.authorizedAccounts}
                  customDepartments={state.customDepartments}
                  availableProctors={state.users.filter((u) => u.role === 'proctor')}
                  onSaveAccount={handleSaveAuthorizedAccount}
                  onToggleStatus={handleToggleAccountStatus}
                  onDeleteAccount={handleDeleteAuthorizedAccount}
                  onCreateDepartment={handleCreateDepartment}
                  onDeleteDepartment={handleDeleteDepartment}
                />
              )}
              {activeNav === 'overview' && (
                <OverviewDashboard
                  currentUser={currentUser}
                  state={state}
                  onNavigate={setActiveNav}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}
              {activeNav === 'library-faculty' && (
                <LibraryFacultyView
                  currentUser={currentUser}
                  books={state.libraryBooks}
                  loans={state.libraryLoans}
                  users={state.users}
                  referenceNotes={state.referenceNotes}
                  announcements={state.announcements}
                  adminRecords={state.adminOfficeRecords}
                  issues={state.issues}
                  customDepartments={state.customDepartments}
                  onSeedSampleLibrary={handleSeedSampleLibraryResources}
                  onAddBook={handleAddBook}
                  onUpdateBook={handleUpdateBook}
                  onDeleteBook={handleDeleteBook}
                  onIssueLoanToMember={handleIssueLoanToMember}
                  onRenewLoan={handleRenewLoan}
                  onReturnLoan={handleReturnLoan}
                  onCreateAnnouncement={handleCreateAnnouncement}
                  onVerifyNote={handleVerifyNote}
                  onCreateNoDuesRecord={handleCreateAdminRecord}
                  onOpenStudentLibraryView={() => setActiveNav('library')}
                />
              )}
              {activeNav === 'academic-gov' && (
                <AcademicGovernanceView
                  currentUser={currentUser}
                  courses={state.courses}
                  users={state.users}
                  customDepartments={state.customDepartments}
                  onCreateCourse={handleCreateCourse}
                  onUpdateCourse={handleUpdateCourse}
                  onDeleteCourse={handleDeleteCourse}
                  onUpdateStudentCourses={handleUpdateStudentCourses}
                />
              )}
              {activeNav === 'teaching' && (
                <TeacherWorkspaceView
                  currentUser={currentUser}
                  courses={state.courses}
                  users={state.users}
                  attendance={state.attendance}
                  grades={state.grades}
                  extraClasses={state.extraClasses}
                  testLogs={state.testLogs}
                  testScores={state.testScores}
                  referenceNotes={state.referenceNotes}
                  onCreateTestLog={handleCreateTestLog}
                  onSaveTestScore={handleSaveTestScore}
                  onUpsertGrade={handleSaveGrade}
                  onBatchMarkAttendance={handleBatchMarkAttendance}
                  onCreateExtraClass={handleCreateExtraClass}
                  onUpdateExtraClassStatus={handleUpdateExtraClassStatus}
                  onUploadCourseResource={async (noteInput) => {
                    await handleCreateNote({
                      ...noteInput,
                      contributorRole: 'Faculty',
                      contributorBatch: `${currentUser.department} Faculty`,
                    });
                  }}
                />
              )}
              {activeNav === 'hod-desk' && (
                <HodPortalView
                  currentUser={currentUser}
                  courses={state.courses}
                  users={state.users}
                  attendance={state.attendance}
                  documentRequests={state.documentRequests}
                  issues={state.issues}
                  customDepartments={state.customDepartments}
                  onProcessDocument={handleProcessDocumentRequest}
                  onUpdateIssue={handleUpdateIssue}
                  onNavigate={setActiveNav}
                />
              )}
              {activeNav === 'principal-desk' && (
                <PrincipalPortalView
                  currentUser={currentUser}
                  users={state.users}
                  courses={state.courses}
                  documentRequests={state.documentRequests}
                  adminRecords={state.adminOfficeRecords}
                  issues={state.issues}
                  suggestions={state.suggestions}
                  placementDrives={state.placementDrives}
                  customDepartments={state.customDepartments}
                  onProcessDocument={handleProcessDocumentRequest}
                  onPublishCircular={handleCreateAnnouncement}
                  onNavigate={setActiveNav}
                />
              )}
              {activeNav === 'admin-desk' && (
                <AdminDepartmentView
                  currentUser={currentUser}
                  users={state.users}
                  documentRequests={state.documentRequests}
                  adminRecords={state.adminOfficeRecords}
                  issues={state.issues}
                  customDepartments={state.customDepartments}
                  onProcessDocument={handleProcessDocumentRequest}
                  onCreateAdminRecord={handleCreateAdminRecord}
                  onUpdateAdminRecord={handleUpdateAdminRecord}
                  onUpdateIssue={handleUpdateIssue}
                  onNavigate={setActiveNav}
                />
              )}
              {activeNav === 'academics' && (
                <AcademicsView
                  currentUser={currentUser}
                  state={state}
                  onCreateCourse={handleCreateCourse}
                  onSaveGrade={handleSaveGrade}
                  onMarkAttendance={handleMarkAttendance}
                />
              )}
              {activeNav === 'timetable' && (
                <TimetableView currentUser={currentUser} state={state} />
              )}
              {activeNav === 'events' && (
                <EventsView
                  currentUser={currentUser}
                  state={state}
                  onCreateEvent={handleCreateEvent}
                  onRegisterEvent={handleRegisterEvent}
                  onConfirmRegistration={handleConfirmRegistration}
                />
              )}
              {activeNav === 'documents' && (
                <DocumentsView
                  currentUser={currentUser}
                  state={state}
                  onCreateRequest={handleCreateDocumentRequest}
                  onProcessRequest={handleProcessDocumentRequest}
                />
              )}
              {activeNav === 'library' && (
                <LibraryView
                  currentUser={currentUser}
                  state={state}
                  onAddBook={handleAddBook}
                  onCheckoutCart={handleCheckoutCart}
                  onRenewLoan={handleRenewLoan}
                  onReturnLoan={handleReturnLoan}
                  onOpenLibraryDesk={() => setActiveNav('library-faculty')}
                  onNotify={notify}
                />
              )}
              {activeNav === 'reference' && (
                <ReferenceHubView
                  currentUser={currentUser}
                  state={state}
                  onCreateNote={handleCreateNote}
                  onToggleUpvote={handleToggleNoteUpvote}
                  onToggleBookmark={handleToggleNoteBookmark}
                  onVerifyNote={handleVerifyNote}
                />
              )}
              {activeNav === 'calendar' && (
                <CalendarNoticesView
                  currentUser={currentUser}
                  state={state}
                  onCreateAnnouncement={handleCreateAnnouncement}
                  onTogglePin={handleTogglePin}
                />
              )}
              {activeNav === 'placement' && (
                <PlacementCellView
                  currentUser={currentUser}
                  state={state}
                  onCreateDrive={handleCreatePlacementDrive}
                  onApplyDrive={handleApplyPlacementDrive}
                  onToggleShortlist={handleToggleShortlist}
                />
              )}
              {activeNav === 'issues' && (
                <IssuesView
                  currentUser={currentUser}
                  state={state}
                  onCreateIssue={handleCreateIssue}
                  onUpdateIssue={handleUpdateIssue}
                />
              )}
              {activeNav === 'suggestions' && (
                <SuggestionBoxView
                  currentUser={currentUser}
                  state={state}
                  onSubmitSuggestion={handleCreateSuggestion}
                  onRespondSuggestion={handleRespondSuggestion}
                />
              )}
              {activeNav === 'directory' && (
                <DirectoryView
                  users={state.users}
                  currentUser={currentUser}
                  customDepartments={state.customDepartments}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0A1931]/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="bms-navy-panel relative flex w-72 max-w-[85vw] flex-col text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <BmsceCrest size={32} variant="gold-on-dark" />
                <div className="leading-tight">
                  <div className="font-editorial text-sm font-semibold">BMSCE Portal</div>
                  <div className="text-[10px] text-[#E4B64C]">
                    {ROLE_META[currentUser.role].label}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5 text-slate-300" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                      active ? 'bg-white/14 font-semibold text-white' : 'text-slate-300'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-[#E4B64C]' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="space-y-2 border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSettingsOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-xs font-semibold text-white"
              >
                <Settings className="h-4 w-4 text-[#E4B64C]" />
                <span>My Profile &amp; Preferences</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs font-semibold text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Workspace Jump Modal */}
      <QuickJumpModal
        open={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
        items={navItems}
        activeId={activeNav}
        onSelect={setActiveNav}
      />

      {/* Read-only Identity & Personal Preferences Modal */}
      {settingsOpen && (
        <ProfilePreferencesModal
          currentUser={currentUser}
          customDepartments={state.customDepartments}
          saving={profileSaving}
          onSavePreferences={handleSaveSkillPreferences}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default function App() {
  return (
    <CampusErrorBoundary>
      <PortalShell />
    </CampusErrorBoundary>
  );
}
