import { useMemo, useState } from 'react';
import { Building2, Search, Users } from 'lucide-react';
import { mergeAcademicDepartments, ROLE_META } from '../data/bmsceCatalog';
import type {
  CampusUser,
  CustomCampusDepartment,
  DepartmentCode,
  UserRole,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { PageBanner } from './ui/Primitives';

interface DirectoryViewProps {
  users: CampusUser[];
  currentUser: CampusUser;
  customDepartments?: CustomCampusDepartment[];
}

export function DirectoryView({
  users,
  currentUser,
  customDepartments = [],
}: DirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<DepartmentCode | 'ALL'>('ALL');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');

  const academicDepartments = useMemo(
    () => mergeAcademicDepartments(customDepartments),
    [customDepartments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (deptFilter !== 'ALL' && u.department !== deptFilter) return false;
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.rollOrStaffId.toLowerCase().includes(q) ||
        u.designation.toLowerCase().includes(q) ||
        u.majorGroup.toLowerCase().includes(q)
      );
    });
  }, [users, deptFilter, roleFilter, search]);

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="Department & Major Subgroup Registry"
        title="BMSCE Campus Member Directory"
        description={`Website Manager-authorized BMSCE students, faculty, proctors, HODs, Principal, Placement officers, and administrative personnel across all ${academicDepartments.length} departments.`}
      />

      <div className="bms-card grid gap-3 rounded-2xl p-4 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <label htmlFor="dir-search" className="sr-only">
            Search directory members
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            id="dir-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, designation, USN / Staff ID, or specialization..."
            className="bms-input pl-10"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="dir-dept" className="sr-only">
            Filter by department
          </label>
          <select
            id="dir-dept"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as DepartmentCode | 'ALL')}
            className="bms-input text-xs font-semibold"
          >
            <option value="ALL">All {academicDepartments.length} Departments</option>
            {academicDepartments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.shortName}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="dir-role" className="sr-only">
            Filter by role
          </label>
          <select
            id="dir-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | 'ALL')}
            className="bms-input text-xs font-semibold"
          >
            <option value="ALL">All Institutional Roles</option>
            {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_META[r].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No directory members match this filter"
          description="Authorized BMSCE members appear here once provisioned by the Website Manager and signed in with their Google account."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => {
            const isSelf = member.id === currentUser.id;
            return (
              <article key={member.id} className="bms-card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0F274A]">
                    {member.department} · {ROLE_META[member.role].label}
                  </span>
                  {isSelf && (
                    <span className="font-mono text-[11px] font-bold text-[#85580A]">YOU</span>
                  )}
                </div>

                <h3 className="mt-2 font-editorial text-lg font-semibold text-[#0A1931]">
                  {member.name}
                </h3>
                <div className="mt-0.5 text-xs font-medium text-[#0F274A]">
                  {member.designation}
                </div>
                <div className="mt-1 font-mono text-xs text-slate-600">
                  {member.rollOrStaffId}
                  {member.role === 'student' && member.passingYear
                    ? ` · Batch ${member.passingYear}`
                    : ''}
                  {member.role === 'student' && member.semester
                    ? ` · Sem ${member.semester}${member.section ? ` (${member.section})` : ''}`
                    : ''}
                  {member.adminUnit ? ` · ${member.adminUnit} Dept` : ''}
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#85580A]" />
                  <span>{member.majorGroup}</span>
                </div>

                {member.skills.length > 0 && (
                  <div className="mt-3 border-t border-[#EFECE3] pt-2.5 text-[11px] text-slate-600">
                    Skills: {member.skills.slice(0, 4).join(' · ')}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
