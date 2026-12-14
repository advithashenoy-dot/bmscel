import React, { useId, useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  FolderPlus,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ASSIGNABLE_ROLES,
  getDepartmentInfo,
  LIBRARY_DEPARTMENT_INFO,
  mergeAcademicDepartments,
  mergeAdminDepartments,
  ROLE_META,
  WEBSITE_MANAGER_EMAIL,
} from '../data/bmsceCatalog';
import {
  buildProvisionalMemberId,
  deriveSemesterFromPassingYear,
  isValidEmailAddress,
  isWebsiteManagerEmail,
  normalizeDepartmentCode,
  PENDING_GOOGLE_NAME,
} from '../lib/campusRules';
import type {
  AccountAccessStatus,
  AdminUnit,
  AssignableRole,
  AuthorizedAccount,
  CampusUser,
  CustomCampusDepartment,
  DepartmentCode,
  OrganizationUnitKind,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { FeedbackBanner, PageBanner, SegmentedTabs } from './ui/Primitives';

interface WebsiteManagerViewProps {
  currentUser: CampusUser;
  accounts: AuthorizedAccount[];
  customDepartments: CustomCampusDepartment[];
  availableProctors: CampusUser[];
  onSaveAccount: (
    input: Omit<AuthorizedAccount, 'id' | 'createdAt' | 'updatedAt' | 'linkedUid' | 'lastLoginAt'>,
    isEdit: boolean
  ) => Promise<void>;
  onToggleStatus: (accountKey: string, nextStatus: AccountAccessStatus) => Promise<void>;
  onDeleteAccount: (accountKey: string) => Promise<void>;
  onCreateDepartment: (
    input: Omit<CustomCampusDepartment, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => Promise<void>;
  onDeleteDepartment: (deptId: string) => Promise<void>;
}

const TEACHING_ROLES: AssignableRole[] = ['faculty', 'proctor', 'hod'];
const CURRENT_YEAR = new Date().getFullYear();
const PASSING_YEAR_OPTIONS = Array.from({ length: 8 }, (_, idx) => CURRENT_YEAR + idx);
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function WebsiteManagerView({
  currentUser,
  accounts,
  customDepartments,
  availableProctors,
  onSaveAccount,
  onToggleStatus,
  onDeleteAccount,
  onCreateDepartment,
  onDeleteDepartment,
}: WebsiteManagerViewProps) {
  const uid = useId();
  const [activeTab, setActiveTab] = useState<'accounts' | 'departments'>('accounts');

  const academicDepartments = useMemo(
    () => mergeAcademicDepartments(customDepartments),
    [customDepartments]
  );
  const adminDepartments = useMemo(
    () => mergeAdminDepartments(customDepartments),
    [customDepartments]
  );

  // Account filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<AssignableRole | 'ALL'>('ALL');
  const [deptFilter, setDeptFilter] = useState<DepartmentCode | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<AccountAccessStatus | 'ALL'>('ALL');

  // Provision / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AuthorizedAccount | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [rollOrStaffId, setRollOrStaffId] = useState('');
  const [role, setRole] = useState<AssignableRole>('student');
  const [designation, setDesignation] = useState(ROLE_META.student.defaultDesignation);
  const [department, setDepartment] = useState<DepartmentCode>('CSE');
  const [majorGroup, setMajorGroup] = useState(
    getDepartmentInfo('CSE', customDepartments).majorGroups[0]
  );
  const [passingYear, setPassingYear] = useState<number>(CURRENT_YEAR + 2);
  const [semester, setSemester] = useState<number>(deriveSemesterFromPassingYear(CURRENT_YEAR + 2));
  const [section, setSection] = useState<string>('A');
  const [adminUnit, setAdminUnit] = useState<AdminUnit>('Academic');
  const [assignedProctorId, setAssignedProctorId] = useState('');
  const [activityPointsTarget, setActivityPointsTarget] = useState<number>(100);
  const [status, setStatus] = useState<AccountAccessStatus>('active');

  // Create Branch / Department modal state
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptKind, setDeptKind] = useState<OrganizationUnitKind>('academic');
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDegree, setDeptDegree] = useState('B.E.');
  const [deptStream, setDeptStream] = useState('Computing & AI');
  const [deptBlock, setDeptBlock] = useState('');
  const [deptSpecializations, setDeptSpecializations] = useState('');
  const [deptSummary, setDeptSummary] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deptBusy, setDeptBusy] = useState(false);

  // Strict UI guard in addition to Firestore security rules
  if (!isWebsiteManagerEmail(currentUser.email) || currentUser.role !== 'website_manager') {
    return (
      <div className="bms-card rounded-2xl p-6">
        <EmptyState
          icon={<Ban className="h-6 w-6 text-red-700" />}
          title="Restricted to BMSCE Website Manager"
          description={`This interface is exclusively restricted to ${WEBSITE_MANAGER_EMAIL}.`}
        />
      </div>
    );
  }

  const isStudentForm = role === 'student';
  const isTeachingForm = TEACHING_ROLES.includes(role);
  const isLibraryForm = role === 'librarian';
  const isAdminStaffForm = role === 'admin';

  const openCreateModal = (initialRole: AssignableRole = 'student') => {
    const defaultDept =
      initialRole === 'librarian'
        ? LIBRARY_DEPARTMENT_INFO.code
        : (academicDepartments[0]?.code ?? 'CSE');
    const defaultMajor =
      initialRole === 'librarian'
        ? LIBRARY_DEPARTMENT_INFO.majorGroups[0]
        : getDepartmentInfo(defaultDept, customDepartments).majorGroups[0];
    const defaultYear = CURRENT_YEAR + 2;

    setEditingAccount(null);
    setFormError(null);
    setEmail('');
    setName('');
    setRollOrStaffId('');
    setRole(initialRole);
    setDesignation(ROLE_META[initialRole].defaultDesignation);
    setDepartment(defaultDept);
    setMajorGroup(defaultMajor);
    setPassingYear(defaultYear);
    setSemester(deriveSemesterFromPassingYear(defaultYear));
    setSection('A');
    setAdminUnit(adminDepartments[0] ?? 'Academic');
    setAssignedProctorId('');
    setActivityPointsTarget(100);
    setStatus('active');
    setModalOpen(true);
  };

  const openEditModal = (acc: AuthorizedAccount) => {
    setEditingAccount(acc);
    setFormError(null);
    setEmail(acc.email);
    setName(acc.name === PENDING_GOOGLE_NAME ? '' : acc.name);
    setRollOrStaffId(acc.rollOrStaffId);
    setRole(acc.role);
    setDesignation(acc.designation);
    setDepartment(acc.department);
    setMajorGroup(
      acc.majorGroup || getDepartmentInfo(acc.department, customDepartments).majorGroups[0]
    );
    const yr = acc.passingYear ?? CURRENT_YEAR + 2;
    setPassingYear(yr);
    setSemester(acc.semester ?? deriveSemesterFromPassingYear(yr));
    setSection(acc.section ?? 'A');
    setAdminUnit(acc.adminUnit ?? adminDepartments[0] ?? 'Academic');
    setAssignedProctorId(acc.assignedProctorId ?? '');
    setActivityPointsTarget(acc.activityPointsTarget ?? 100);
    setStatus(acc.status);
    setModalOpen(true);
  };

  const handleRoleSelect = (nextRole: AssignableRole) => {
    setRole(nextRole);
    if (!editingAccount || designation === ROLE_META[role].defaultDesignation) {
      setDesignation(ROLE_META[nextRole].defaultDesignation);
    }
    if (nextRole === 'librarian') {
      setDepartment(LIBRARY_DEPARTMENT_INFO.code);
      setMajorGroup(LIBRARY_DEPARTMENT_INFO.majorGroups[0]);
    } else if (department === LIBRARY_DEPARTMENT_INFO.code) {
      const fallbackDept = academicDepartments[0]?.code ?? 'CSE';
      setDepartment(fallbackDept);
      setMajorGroup(getDepartmentInfo(fallbackDept, customDepartments).majorGroups[0]);
    }
  };

  const handleDeptChange = (nextDept: DepartmentCode) => {
    setDepartment(nextDept);
    setMajorGroup(getDepartmentInfo(nextDept, customDepartments).majorGroups[0]);
  };

  const handlePassingYearChange = (yr: number) => {
    setPassingYear(yr);
    setSemester(deriveSemesterFromPassingYear(yr));
  };

  const handleSubmitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isValidEmailAddress(email)) {
      setFormError('Please enter a valid Google email address.');
      return;
    }
    if (isWebsiteManagerEmail(email)) {
      setFormError(
        `${WEBSITE_MANAGER_EMAIL} is permanently reserved as the exclusive Website Manager.`
      );
      return;
    }
    if ((isTeachingForm || isLibraryForm) && name.trim().length < 2) {
      setFormError(
        isLibraryForm
          ? 'Please enter the Library Faculty member’s full name.'
          : 'Please enter the teaching faculty member’s full name.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const resolvedName = isStudentForm
      ? name.trim() || PENDING_GOOGLE_NAME
      : name.trim() || PENDING_GOOGLE_NAME;
    const autoSyncFromGoogle = isStudentForm || name.trim().length < 2;

    const resolvedRollOrStaffId =
      rollOrStaffId.trim().length >= 3
        ? rollOrStaffId.trim().toUpperCase()
        : buildProvisionalMemberId({
            role,
            department,
            passingYear: isStudentForm ? passingYear : undefined,
            section: isStudentForm ? section : undefined,
            email: cleanEmail,
          });

    const resolvedDesignation =
      designation.trim().length >= 2
        ? designation.trim()
        : isAdminStaffForm
          ? `${adminUnit} Officer`
          : isStudentForm
            ? `${getDepartmentInfo(department, customDepartments).degree} ${department} · Batch of ${passingYear}`
            : ROLE_META[role].defaultDesignation;

    const resolvedMajorGroup = isAdminStaffForm
      ? `${adminUnit} Office`
      : majorGroup || getDepartmentInfo(department, customDepartments).majorGroups[0];

    setBusy(true);
    try {
      await onSaveAccount(
        {
          email: cleanEmail,
          name: resolvedName,
          nameAutoSyncFromGoogle: autoSyncFromGoogle,
          dateOfBirth: editingAccount?.dateOfBirth,
          photoUrl: editingAccount?.photoUrl,
          rollOrStaffId: resolvedRollOrStaffId,
          role,
          designation: resolvedDesignation,
          department,
          majorGroup: resolvedMajorGroup,
          passingYear: isStudentForm ? passingYear : undefined,
          semester: isStudentForm ? semester : undefined,
          section: isStudentForm ? section : undefined,
          adminUnit: isAdminStaffForm ? adminUnit : undefined,
          assignedProctorId: isStudentForm ? assignedProctorId || 'unassigned' : undefined,
          activityPointsTarget: isStudentForm ? activityPointsTarget : 0,
          status,
          grantedBy: WEBSITE_MANAGER_EMAIL,
        },
        Boolean(editingAccount)
      );
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const openCreateDepartmentModal = (kind: OrganizationUnitKind = 'academic') => {
    setDeptKind(kind);
    setDeptCode('');
    setDeptName('');
    setDeptDegree('B.E.');
    setDeptStream('Computing & AI');
    setDeptBlock('');
    setDeptSpecializations('');
    setDeptSummary('');
    setDeptError(null);
    setDeptModalOpen(true);
  };

  const handleSubmitDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeptError(null);

    const normalizedCode = normalizeDepartmentCode(
      deptCode || deptName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)
    );

    if (deptName.trim().length < 2) {
      setDeptError('Please enter a valid Branch or Department name.');
      return;
    }
    if (normalizedCode.length < 2) {
      setDeptError('Please enter a short code (2–16 uppercase letters/numbers, e.g. AIML or EXAM).');
      return;
    }
    if (
      deptKind === 'academic' &&
      academicDepartments.some((d) => d.code.toUpperCase() === normalizedCode)
    ) {
      setDeptError(`Academic branch code "${normalizedCode}" already exists.`);
      return;
    }
    if (
      deptKind === 'administrative' &&
      adminDepartments.some((u) => u.toLowerCase() === deptName.trim().toLowerCase())
    ) {
      setDeptError(`Administrative department "${deptName.trim()}" already exists.`);
      return;
    }

    const majorGroups = deptSpecializations
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setDeptBusy(true);
    try {
      await onCreateDepartment({
        kind: deptKind,
        code: normalizedCode,
        name: deptName.trim(),
        degree: deptKind === 'academic' ? deptDegree.trim() || 'B.E.' : undefined,
        stream: deptKind === 'academic' ? deptStream : undefined,
        blockLocation: deptBlock.trim() || undefined,
        majorGroups:
          deptKind === 'academic'
            ? majorGroups.length > 0
              ? majorGroups
              : [`${deptName.trim()} Core`]
            : undefined,
        summary: deptSummary.trim() || undefined,
      });
      setDeptModalOpen(false);
    } catch (err) {
      setDeptError(err instanceof Error ? err.message : 'Unable to create branch/department.');
    } finally {
      setDeptBusy(false);
    }
  };

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'ALL' && acc.role !== roleFilter) return false;
      if (deptFilter !== 'ALL' && acc.department !== deptFilter) return false;
      if (statusFilter !== 'ALL' && acc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.rollOrStaffId.toLowerCase().includes(q) ||
        acc.designation.toLowerCase().includes(q) ||
        (acc.adminUnit ?? '').toLowerCase().includes(q) ||
        String(acc.passingYear ?? '').includes(q)
      );
    });
  }, [accounts, roleFilter, deptFilter, statusFilter, search]);

  const activeCount = accounts.filter((a) => a.status === 'active').length;
  const revokedCount = accounts.filter((a) => a.status === 'revoked').length;
  const syncedCount = accounts.filter((a) => Boolean(a.linkedUid)).length;

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of ASSIGNABLE_ROLES) counts[r] = 0;
    for (const acc of accounts) {
      if (acc.status === 'active') counts[acc.role] = (counts[acc.role] ?? 0) + 1;
    }
    return counts;
  }, [accounts]);

  const customAdminDepartments = customDepartments.filter((d) => d.kind === 'administrative');

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow={`Exclusive Governance Console · ${WEBSITE_MANAGER_EMAIL}`}
        title="Website Manager — Accounts, Branches & Departments"
        description="Register students (Branch, Year of Passing, Section — personal details sync automatically from Google), teaching faculty (Department & Name), and administrative staff (Administrative Department), or create new BMSCE branches and departments."
        showCampusBackdrop
        actions={
          <>
            <button
              type="button"
              onClick={() => openCreateDepartmentModal('academic')}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <FolderPlus className="h-4 w-4 text-[#E4B64C]" />
              <span>New Branch / Dept</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('student')}
              className="bms-btn-gold shrink-0 whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              <span>Grant User Access</span>
            </button>
          </>
        }
      />

      {/* Live Access Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Provisioned Accounts
            </span>
            <Users className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {accounts.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {activeCount} active · {revokedCount} revoked
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Google-Synced Members
            </span>
            <UserCheck className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {syncedCount}
          </div>
          <div className="mt-1 text-xs text-slate-600">Name &amp; photo synced via Google Sign-In</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Academic Branches
            </span>
            <Building2 className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {academicDepartments.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            14 core + {customDepartments.filter((d) => d.kind === 'academic').length} newly created
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-600">
              Admin Departments
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-800" />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold text-emerald-800 tabular-nums">
            {adminDepartments.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            5 core offices + {customAdminDepartments.length} newly created
          </div>
        </div>
      </section>

      {/* Console Sub-Tabs & Quick Registration */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          ariaLabel="Website Manager workspace sections"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            {
              id: 'accounts',
              label: 'Authorized Accounts',
              count: accounts.length,
              icon: <Users className="h-3.5 w-3.5" />,
            },
            {
              id: 'departments',
              label: 'Branches & Departments',
              count: academicDepartments.length + adminDepartments.length,
              icon: <Building2 className="h-3.5 w-3.5" />,
            },
          ]}
        />

        {activeTab === 'accounts' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openCreateModal('student')}
              className="bms-btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              + Register Student
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('faculty')}
              className="bms-btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              + Register Faculty
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('librarian')}
              className="bms-btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              + Register Library Faculty
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('admin')}
              className="bms-btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              + Register Admin Staff
            </button>
          </div>
        )}
      </div>

      {activeTab === 'accounts' ? (
        <>
          {/* Role Allocation Breakdown Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
            {ASSIGNABLE_ROLES.map((r) => {
              const selected = roleFilter === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setRoleFilter(selected ? 'ALL' : r)}
                  className={`min-h-[58px] rounded-xl border px-3.5 py-2.5 text-left transition ${
                    selected
                      ? 'border-[#0F274A] bg-[#0F274A] text-white shadow-xs'
                      : 'border-[#E4DFD3] bg-white text-[#0A1931] hover:border-[#85580A]'
                  }`}
                >
                  <div
                    className={`font-mono text-lg font-bold tabular-nums ${
                      selected ? 'text-[#E4B64C]' : 'text-[#0F274A]'
                    }`}
                  >
                    {roleCounts[r] ?? 0}
                  </div>
                  <div className="truncate text-xs font-semibold">{ROLE_META[r].label}</div>
                </button>
              );
            })}
          </div>

          {/* Filter Bar */}
          <div className="bms-card grid gap-3 rounded-2xl p-4 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <label htmlFor={`${uid}-acct-search`} className="sr-only">
                Search authorized BMSCE accounts
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id={`${uid}-acct-search`}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Google email, name, branch, year of passing, or office..."
                className="bms-input pl-10"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor={`${uid}-acct-role`} className="sr-only">
                Filter by assigned role
              </label>
              <select
                id={`${uid}-acct-role`}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as AssignableRole | 'ALL')}
                className="bms-input text-xs font-semibold"
              >
                <option value="ALL">All Assigned Roles</option>
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor={`${uid}-acct-dept`} className="sr-only">
                Filter by department
              </label>
              <select
                id={`${uid}-acct-dept`}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as DepartmentCode | 'ALL')}
                className="bms-input text-xs font-semibold"
              >
                <option value="ALL">All Departments</option>
                <option value={LIBRARY_DEPARTMENT_INFO.code}>LIB — Central Library</option>
                {academicDepartments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor={`${uid}-acct-status`} className="sr-only">
                Filter by account status
              </label>
              <select
                id={`${uid}-acct-status`}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AccountAccessStatus | 'ALL')}
                className="bms-input text-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="revoked">Revoked Only</option>
              </select>
            </div>
          </div>

          {/* Authorized Accounts Table */}
          <section className="bms-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE3] px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#85580A]" />
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Authorized BMSCE Accounts ({filteredAccounts.length})
                </h2>
              </div>
              <span className="text-xs text-slate-600">
                Unlisted Google accounts are automatically denied at login
              </span>
            </div>

            {filteredAccounts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<UserPlus className="h-6 w-6" />}
                  title={
                    accounts.length === 0
                      ? 'No external accounts provisioned yet'
                      : 'No accounts match the active filters'
                  }
                  description={
                    accounts.length === 0
                      ? 'Register students (Branch, Year of Passing, Section), teaching faculty (Department & Name), and administrative staff (Admin Department) by Google email.'
                      : 'Clear or adjust the search and role filters to view other provisioned accounts.'
                  }
                  action={
                    accounts.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => openCreateModal('student')}
                        className="bms-btn-primary"
                      >
                        <UserPlus className="h-4 w-4 text-[#E4B64C]" />
                        <span>Register First BMSCE Account</span>
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF9F5] text-xs font-semibold tracking-wide text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Member &amp; Google Email</th>
                      <th className="px-5 py-3">Role &amp; Designation</th>
                      <th className="px-5 py-3">Branch / Batch / Dept</th>
                      <th className="px-5 py-3">Access Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE3]">
                    {filteredAccounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-[#FAF9F5]">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            {acc.photoUrl ? (
                              <img
                                src={acc.photoUrl}
                                alt={acc.name}
                                className="h-8 w-8 rounded-full border border-[#E4DFD3] object-cover"
                              />
                            ) : null}
                            <div>
                              <div className="font-semibold text-[#0A1931]">
                                {acc.name === PENDING_GOOGLE_NAME ? (
                                  <span className="italic text-slate-600">
                                    Auto-fills from Google on sign-in
                                  </span>
                                ) : (
                                  acc.name
                                )}
                              </div>
                              <div className="font-mono text-xs text-slate-700">{acc.email}</div>
                              <div className="mt-0.5 font-mono text-xs text-slate-600">
                                {acc.rollOrStaffId}
                                {acc.linkedUid ? ' · Google Synced' : ' · Pending first login'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="text-xs font-bold uppercase tracking-wide text-[#0F274A]">
                            {ROLE_META[acc.role].label}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600">{acc.designation}</div>
                        </td>

                        <td className="px-5 py-4">
                          {acc.role === 'student' ? (
                            <>
                              <div className="font-mono text-xs font-semibold text-[#0A1931]">
                                {acc.department}
                                {acc.section ? ` · Sec ${acc.section}` : ''}
                                {acc.passingYear ? ` · Class of ${acc.passingYear}` : ''}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-600">
                                {acc.semester ? `Sem ${acc.semester}` : ''}
                                {acc.dateOfBirth ? ` · DOB ${acc.dateOfBirth}` : ''}
                              </div>
                            </>
                          ) : acc.role === 'admin' ? (
                            <>
                              <div className="font-mono text-xs font-semibold text-[#0A1931]">
                                {acc.adminUnit ?? 'Administrative'} Department
                              </div>
                              <div className="mt-0.5 text-xs text-slate-600">
                                Administration Staff
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="font-mono text-xs font-semibold text-[#0A1931]">
                                {acc.department} —{' '}
                                {getDepartmentInfo(acc.department, customDepartments).shortName}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-600">{acc.majorGroup}</div>
                            </>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${
                              acc.status === 'active'
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-red-50 text-red-800'
                            }`}
                          >
                            {acc.status === 'active' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Ban className="h-3.5 w-3.5" />
                            )}
                            <span className="capitalize">{acc.status}</span>
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(acc)}
                              aria-label={`Edit account ${acc.email}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D5CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F274A] transition hover:border-[#0F274A]"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onToggleStatus(
                                  acc.id,
                                  acc.status === 'active' ? 'revoked' : 'active'
                                )
                              }
                              aria-label={
                                acc.status === 'active'
                                  ? `Revoke access for ${acc.email}`
                                  : `Restore access for ${acc.email}`
                              }
                              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                acc.status === 'active'
                                  ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
                              }`}
                            >
                              {acc.status === 'active' ? 'Revoke' : 'Restore'}
                            </button>

                            {confirmDeleteKey === acc.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteAccount(acc.id);
                                    setConfirmDeleteKey(null);
                                  }}
                                  className="min-h-[36px] rounded-lg bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="min-h-[36px] rounded-lg border border-[#D5CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0F274A]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(acc.id)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-red-50 hover:text-red-700"
                                aria-label={`Remove ${acc.email}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        /* Tab 2: Dynamic Branches & Departments Directory */
        <div className="space-y-6">
          {/* Academic Branches & Teaching Departments */}
          <section className="bms-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-6 py-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Academic Branches &amp; Teaching Departments ({academicDepartments.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Used as student Branches and teaching faculty Departments across the BMSCE portal
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateDepartmentModal('academic')}
                className="bms-btn-primary text-xs"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[#E4B64C]" />
                <span>Create Academic Branch</span>
              </button>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {academicDepartments.map((dept) => (
                <div
                  key={dept.code}
                  className="flex flex-col justify-between rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#85580A]">
                        {dept.code} · {dept.degree}
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {dept.isCustom ? 'Manager Added' : `Est. ${dept.established}`}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#0A1931]">{dept.name}</h3>
                    <p className="mt-1 text-xs text-slate-600">{dept.blockLocation}</p>
                  </div>

                  {dept.isCustom && dept.customId && (
                    <div className="mt-3 flex justify-end border-t border-[#EFECE3] pt-2.5">
                      <button
                        type="button"
                        onClick={() => onDeleteDepartment(dept.customId!)}
                        className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove Custom Branch</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Central Library & Information Department Card */}
          <section className="bms-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-6 py-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Central Library &amp; Information Department ({LIBRARY_DEPARTMENT_INFO.code})
                </h2>
                <p className="text-xs text-slate-600">
                  Dedicated heritage department supporting all BMSCE branches, e-journals &amp;
                  circulation counters
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal('librarian')}
                className="bms-btn-primary whitespace-nowrap text-xs"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#E4B64C]" />
                <span>Register Library Faculty</span>
              </button>
            </div>
            <div className="p-5">
              <div className="rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#85580A]">
                    {LIBRARY_DEPARTMENT_INFO.code} · Est. {LIBRARY_DEPARTMENT_INFO.established}
                  </span>
                  <span className="text-xs font-medium text-slate-600">
                    {LIBRARY_DEPARTMENT_INFO.blockLocation}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#0A1931]">
                  {LIBRARY_DEPARTMENT_INFO.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {LIBRARY_DEPARTMENT_INFO.summary}
                </p>
              </div>
            </div>
          </section>

          {/* Administrative Departments */}
          <section className="bms-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] px-6 py-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Administrative Staff Departments ({adminDepartments.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Offices assigned to Administration Staff during account registration
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateDepartmentModal('administrative')}
                className="bms-btn-primary text-xs"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[#E4B64C]" />
                <span>Create Admin Department</span>
              </button>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {adminDepartments.map((unitName) => {
                const customRecord = customAdminDepartments.find(
                  (c) => c.name.toLowerCase() === unitName.toLowerCase()
                );
                return (
                  <div
                    key={unitName}
                    className="flex flex-col justify-between rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#85580A]">
                          {customRecord ? customRecord.code : 'ADMIN OFFICE'}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {customRecord ? 'Manager Added' : 'Core Office'}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-[#0A1931]">
                        {unitName} Department
                      </h3>
                      <p className="mt-1 text-xs text-slate-600">
                        {customRecord?.blockLocation || 'Main Heritage Block, BMSCE'}
                      </p>
                    </div>

                    {customRecord && (
                      <div className="mt-3 flex justify-end border-t border-[#EFECE3] pt-2.5">
                        <button
                          type="button"
                          onClick={() => onDeleteDepartment(customRecord.id)}
                          className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove Custom Department</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Grant / Edit User Access Modal — Tailored per Role */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="BMSCE Identity & Access Provisioning"
        title={
          editingAccount
            ? `Update Account · ${editingAccount.email}`
            : 'Register & Authorize BMSCE Member'
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmitAccount} className="space-y-4 p-6">
          {formError && <FeedbackBanner tone="error" message={formError} />}

          {/* Role Picker */}
          <div>
            <span className="bms-label">
              Member Category &amp; Portal Role (Determines Landing UI)
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ASSIGNABLE_ROLES.map((r) => {
                const selected = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleRoleSelect(r)}
                    className={`min-h-[40px] rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                      selected
                        ? 'border-[#0F274A] bg-[#0F274A] text-white'
                        : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#85580A]'
                    }`}
                  >
                    {ROLE_META[r].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Google Email Address (always required for login gate) */}
          <div>
            <label htmlFor={`${uid}-acct-email`} className="bms-label">
              Verified Google Email Address *
            </label>
            <input
              id={`${uid}-acct-email`}
              type="email"
              required
              disabled={Boolean(editingAccount)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                isStudentForm
                  ? 'student.usn@bmsce.ac.in or student@gmail.com'
                  : isTeachingForm
                    ? 'faculty.name@bmsce.ac.in'
                    : 'office.staff@bmsce.ac.in'
              }
              className="bms-input font-mono"
            />
          </div>

          {/* STUDENT REGISTRATION FIELDS: Branch, Year of Passing, Section + Auto Google Sync Notice */}
          {isStudentForm && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D5C397] bg-[#FCF6E8] px-4 py-3 text-xs leading-relaxed text-[#0A1931]">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#85580A]" />
                <div>
                  <span className="font-bold">Google Account Auto-Fill Enabled:</span> Only Branch,
                  Year of Passing, and Section are required here. Basic personal details (Full
                  Name, Date of Birth, Profile Photo) are taken automatically from the
                  student&apos;s Google account upon sign-in.
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor={`${uid}-stu-branch`} className="bms-label">
                    Branch *
                  </label>
                  <select
                    id={`${uid}-stu-branch`}
                    value={department}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="bms-input"
                  >
                    {academicDepartments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`${uid}-stu-passyear`} className="bms-label">
                    Year of Passing *
                  </label>
                  <select
                    id={`${uid}-stu-passyear`}
                    value={passingYear}
                    onChange={(e) => handlePassingYearChange(Number(e.target.value))}
                    className="bms-input font-mono"
                  >
                    {PASSING_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} (Sem {deriveSemesterFromPassingYear(yr)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`${uid}-stu-section`} className="bms-label">
                    Section *
                  </label>
                  <select
                    id={`${uid}-stu-section`}
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="bms-input"
                  >
                    {SECTION_OPTIONS.map((sec) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Student Overrides */}
              <div className="grid gap-4 rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4 sm:grid-cols-3">
                <div>
                  <label htmlFor={`${uid}-stu-usn`} className="bms-label">
                    USN (Optional — Auto-generated)
                  </label>
                  <input
                    id={`${uid}-stu-usn`}
                    type="text"
                    value={rollOrStaffId}
                    onChange={(e) => setRollOrStaffId(e.target.value)}
                    placeholder="1BM23CS042"
                    className="bms-input font-mono text-xs uppercase"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-stu-sem`} className="bms-label">
                    Current Semester
                  </label>
                  <select
                    id={`${uid}-stu-sem`}
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="bms-input text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${uid}-stu-proctor`} className="bms-label">
                    Assigned Proctor (Optional)
                  </label>
                  <select
                    id={`${uid}-stu-proctor`}
                    value={assignedProctorId}
                    onChange={(e) => setAssignedProctorId(e.target.value)}
                    className="bms-input text-xs"
                  >
                    <option value="">Department Proctor Pool</option>
                    {availableProctors.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TEACHING FACULTY REGISTRATION FIELDS: Department from list + Name */}
          {isTeachingForm && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-fac-name`} className="bms-label">
                    Faculty Full Name *
                  </label>
                  <input
                    id={`${uid}-fac-name`}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Kavitha Rao"
                    className="bms-input"
                  />
                </div>

                <div>
                  <label htmlFor={`${uid}-fac-dept`} className="bms-label">
                    Teaching Department *
                  </label>
                  <select
                    id={`${uid}-fac-dept`}
                    value={department}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="bms-input"
                  >
                    {academicDepartments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-fac-desig`} className="bms-label">
                    Official Designation
                  </label>
                  <input
                    id={`${uid}-fac-desig`}
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Professor / Associate Professor / Assistant Professor"
                    className="bms-input text-xs"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-fac-id`} className="bms-label">
                    Staff ID (Optional — Auto-generated)
                  </label>
                  <input
                    id={`${uid}-fac-id`}
                    type="text"
                    value={rollOrStaffId}
                    onChange={(e) => setRollOrStaffId(e.target.value)}
                    placeholder="BMS-FAC-204"
                    className="bms-input font-mono text-xs uppercase"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ADMINISTRATION STAFF REGISTRATION FIELDS: Department from Admin list */}
          {isAdminStaffForm && (
            <div className="space-y-4">
              <div>
                <label htmlFor={`${uid}-adm-unit`} className="bms-label">
                  Administrative Department *
                </label>
                <select
                  id={`${uid}-adm-unit`}
                  value={adminUnit}
                  onChange={(e) => setAdminUnit(e.target.value)}
                  className="bms-input"
                >
                  {adminDepartments.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit} Department
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-adm-name`} className="bms-label">
                    Staff Name (Optional — Auto-syncs from Google)
                  </label>
                  <input
                    id={`${uid}-adm-name`}
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Leave blank to sync from Google"
                    className="bms-input text-xs"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-adm-desig`} className="bms-label">
                    Official Designation
                  </label>
                  <input
                    id={`${uid}-adm-desig`}
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Administrative Section Officer"
                    className="bms-input text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* LIBRARY DEPARTMENT FACULTY REGISTRATION FIELDS */}
          {isLibraryForm && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-lib-name`} className="bms-label">
                    Library Faculty Full Name *
                  </label>
                  <input
                    id={`${uid}-lib-name`}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Ashwini Kulkarni"
                    className="bms-input"
                  />
                </div>

                <div>
                  <label htmlFor={`${uid}-lib-dept`} className="bms-label">
                    Library Department / Liaison Branch *
                  </label>
                  <select
                    id={`${uid}-lib-dept`}
                    value={department}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="bms-input"
                  >
                    <option value={LIBRARY_DEPARTMENT_INFO.code}>
                      {LIBRARY_DEPARTMENT_INFO.code} — {LIBRARY_DEPARTMENT_INFO.name}
                    </option>
                    {academicDepartments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} — {d.name} (Liaison)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 rounded-xl border border-[#EFECE3] bg-[#FAF9F5] p-4 sm:grid-cols-3">
                <div>
                  <label htmlFor={`${uid}-lib-div`} className="bms-label">
                    Library Division / Section
                  </label>
                  <select
                    id={`${uid}-lib-div`}
                    value={majorGroup}
                    onChange={(e) => setMajorGroup(e.target.value)}
                    className="bms-input text-xs"
                  >
                    {LIBRARY_DEPARTMENT_INFO.majorGroups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${uid}-lib-desig`} className="bms-label">
                    Official Designation
                  </label>
                  <input
                    id={`${uid}-lib-desig`}
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Chief Librarian / Assistant Librarian"
                    className="bms-input text-xs"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-lib-id`} className="bms-label">
                    Staff ID (Optional)
                  </label>
                  <input
                    id={`${uid}-lib-id`}
                    type="text"
                    value={rollOrStaffId}
                    onChange={(e) => setRollOrStaffId(e.target.value)}
                    placeholder="BMS-LIB-101"
                    className="bms-input font-mono text-xs uppercase"
                  />
                </div>
              </div>
            </div>
          )}

          {/* PRINCIPAL / PLACEMENT OFFICER REGISTRATION FIELDS */}
          {!isStudentForm && !isTeachingForm && !isLibraryForm && !isAdminStaffForm && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-exec-name`} className="bms-label">
                  Full Name (Optional — Auto-syncs from Google)
                </label>
                <input
                  id={`${uid}-exec-name`}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    role === 'principal' ? 'Dr. Bheemsha Arya' : 'Training & Placement Officer'
                  }
                  className="bms-input"
                />
              </div>
              <div>
                <label htmlFor={`${uid}-exec-desig`} className="bms-label">
                  Official Designation
                </label>
                <input
                  id={`${uid}-exec-desig`}
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="bms-input"
                />
              </div>
            </div>
          )}

          <div>
            <span className="bms-label">Account Access Status</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['active', 'revoked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={status === st}
                  onClick={() => setStatus(st)}
                  className={`min-h-[40px] rounded-xl border py-2 text-xs font-semibold capitalize transition ${
                    status === st
                      ? st === 'active'
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-red-700 bg-red-700 text-white'
                      : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                  }`}
                >
                  {st === 'active' ? 'Active (Allow Login)' : 'Revoked (Deny Login)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy
                ? 'Saving to Database...'
                : editingAccount
                  ? 'Save Access Changes'
                  : 'Authorize & Grant Access'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create New Branch / Department Modal */}
      <Modal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        eyebrow="BMSCE Institutional Structure"
        title="Create New Branch or Department"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitDepartment} className="space-y-4 p-6">
          {deptError && <FeedbackBanner tone="error" message={deptError} />}

          <div>
            <span className="bms-label">Department Category</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={deptKind === 'academic'}
                onClick={() => setDeptKind('academic')}
                className={`min-h-[42px] rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                  deptKind === 'academic'
                    ? 'border-[#0F274A] bg-[#0F274A] text-white'
                    : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                }`}
              >
                Academic Branch / Teaching Dept
              </button>
              <button
                type="button"
                aria-pressed={deptKind === 'administrative'}
                onClick={() => setDeptKind('administrative')}
                className={`min-h-[42px] rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                  deptKind === 'administrative'
                    ? 'border-[#0F274A] bg-[#0F274A] text-white'
                    : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                }`}
              >
                Administrative Staff Department
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={`${uid}-dept-code`} className="bms-label">
                Short Code *
              </label>
              <input
                id={`${uid}-dept-code`}
                type="text"
                required
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
                placeholder={deptKind === 'academic' ? 'AIML' : 'EXAM'}
                className="bms-input font-mono uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${uid}-dept-name`} className="bms-label">
                {deptKind === 'academic'
                  ? 'Full Branch / Department Name *'
                  : 'Administrative Department Name *'}
              </label>
              <input
                id={`${uid}-dept-name`}
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder={
                  deptKind === 'academic'
                    ? 'Artificial Intelligence & Machine Learning'
                    : 'Examination & Evaluation Cell'
                }
                className="bms-input"
              />
            </div>
          </div>

          {deptKind === 'academic' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-dept-degree`} className="bms-label">
                    Degree Program
                  </label>
                  <input
                    id={`${uid}-dept-degree`}
                    type="text"
                    value={deptDegree}
                    onChange={(e) => setDeptDegree(e.target.value)}
                    placeholder="B.E. / M.Tech. / M.Sc."
                    className="bms-input"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-dept-stream`} className="bms-label">
                    Academic Stream
                  </label>
                  <select
                    id={`${uid}-dept-stream`}
                    value={deptStream}
                    onChange={(e) => setDeptStream(e.target.value)}
                    className="bms-input"
                  >
                    <option value="Computing & AI">Computing &amp; AI</option>
                    <option value="Core & Circuits">Core &amp; Circuits</option>
                    <option value="Bio, Chemical & PG">Bio, Chemical &amp; PG</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-dept-specs`} className="bms-label">
                  Major Groups / Specializations (comma-separated, optional)
                </label>
                <input
                  id={`${uid}-dept-specs`}
                  type="text"
                  value={deptSpecializations}
                  onChange={(e) => setDeptSpecializations(e.target.value)}
                  placeholder="Deep Learning, Computer Vision, MLOps"
                  className="bms-input"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor={`${uid}-dept-block`} className="bms-label">
              Campus Block / Location (optional)
            </label>
            <input
              id={`${uid}-dept-block`}
              type="text"
              value={deptBlock}
              onChange={(e) => setDeptBlock(e.target.value)}
              placeholder="Platinum Jubilee Block · 4th Floor"
              className="bms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-dept-summary`} className="bms-label">
              Short Description (optional)
            </label>
            <textarea
              id={`${uid}-dept-summary`}
              rows={2}
              value={deptSummary}
              onChange={(e) => setDeptSummary(e.target.value)}
              placeholder="Key responsibilities or academic focus areas..."
              className="bms-input min-h-[76px]"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
            <button
              type="button"
              onClick={() => setDeptModalOpen(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={deptBusy} className="bms-btn-primary">
              {deptBusy ? 'Creating...' : 'Create Branch / Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
