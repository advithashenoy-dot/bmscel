import React, { useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { isStaffRole, mergeAcademicDepartments } from '../data/bmsceCatalog';
import { calculateCgpa, checkPlacementEligibility } from '../lib/campusRules';
import type {
  Announcement,
  CampusState,
  CampusUser,
  DepartmentCode,
  PlacementDrive,
} from '../types/campus';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { FeedbackBanner, PageBanner } from './ui/Primitives';

interface CalendarNoticesViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateAnnouncement: (
    notice: Omit<Announcement, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>
  ) => Promise<void>;
  onTogglePin: (noticeId: string, pinned: boolean) => Promise<void>;
}

export function CalendarNoticesView({
  currentUser,
  state,
  onCreateAnnouncement,
  onTogglePin,
}: CalendarNoticesViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Academic');
  const [scopeDepartment, setScopeDepartment] = useState<DepartmentCode | 'All Departments'>(
    'All Departments'
  );
  const [priority, setPriority] = useState<Announcement['priority']>('Important');
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  const timelineItems = [
    ...state.events.map((e) => ({
      id: `ev-${e.id}`,
      date: e.date,
      kind: 'Event' as const,
      title: e.title,
      meta: `${e.category} · ${e.venue} · +${e.activityPoints} pts`,
    })),
    ...state.placementDrives.map((d) => ({
      id: `pl-${d.id}`,
      date: d.driveDate,
      kind: 'Placement' as const,
      title: `${d.company} — ${d.roleTitle}`,
      meta: `${d.packageLabel} · ${d.location}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().length < 5) return;
    setBusy(true);
    try {
      await onCreateAnnouncement({
        title: title.trim(),
        body: body.trim(),
        category,
        scopeDepartment,
        priority,
        pinned,
      });
      setTitle('');
      setBody('');
      setPinned(false);
      setShowModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="Integrated Institutional Schedule & Circulars"
        title="BMSCE Event Calendar & Official Notice Board"
        description="Chronological schedule of campus events, placement drives, and official circulars scoped by department."
        actions={
          isStaff ? (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="bms-btn-primary"
            >
              <Plus className="h-4 w-4 text-[#E4B64C]" />
              <span>Publish Official Notice</span>
            </button>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Notices Column */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#85580A]" />
            <h2 className="font-editorial text-xl font-semibold text-[#0A1931]">
              Official Circulars ({state.announcements.length})
            </h2>
          </div>

          {state.announcements.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="No campus notices published yet"
              description="Authorized BMSCE staff can broadcast circulars to all or specific departments."
            />
          ) : (
            state.announcements.map((notice) => (
              <article key={notice.id} className="bms-card rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {notice.pinned && <Pin className="h-3.5 w-3.5 text-[#85580A]" />}
                    <span className="font-bold text-[#0F274A]">{notice.category}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">{notice.scopeDepartment}</span>
                    {notice.priority === 'Urgent' && (
                      <span className="font-bold text-red-700">· URGENT</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-600">
                      {notice.createdAt.slice(0, 10)}
                    </span>
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => onTogglePin(notice.id, !notice.pinned)}
                        className="text-xs font-semibold text-[#0F274A] hover:text-[#85580A]"
                      >
                        {notice.pinned ? 'Unpin' : 'Pin'}
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="mt-2 font-editorial text-lg font-semibold text-[#0A1931]">
                  {notice.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {notice.body}
                </p>
                <div className="mt-3 border-t border-[#EFECE3] pt-2.5 text-xs text-slate-600">
                  Issued by {notice.authorName} ({notice.authorRole.toUpperCase()})
                </div>
              </article>
            ))
          )}
        </div>

        {/* Integrated Calendar Timeline */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-[#85580A]" />
            <h2 className="font-editorial text-xl font-semibold text-[#0A1931]">
              Upcoming Campus Calendar
            </h2>
          </div>

          <div className="bms-card rounded-2xl p-5">
            {timelineItems.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="Calendar is clear"
                description="Published BMSCE events, fests, and placement drives automatically populate this chronological schedule."
              />
            ) : (
              <div className="divide-y divide-[#EFECE3]">
                {timelineItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="shrink-0 rounded-lg bg-[#0F274A] px-2.5 py-1.5 text-center font-mono text-xs font-bold text-white">
                      <div>
                        {item.date.slice(5, 7)}/{item.date.slice(8, 10)}
                      </div>
                      <div className="text-[10px] text-[#E4B64C]">{item.date.slice(0, 4)}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#85580A]">
                        {item.kind}
                      </div>
                      <div className="text-sm font-semibold text-[#0A1931]">{item.title}</div>
                      <div className="mt-0.5 text-xs text-slate-600">{item.meta}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Publish Notice */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        eyebrow="Campus Notice Board"
        title="Publish Official BMSCE Notice"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="notice-title" className="bms-label">
              Headline
            </label>
            <input
              id="notice-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="CIE-II Timetable & Hall Ticket Verification Notice"
              className="bms-input mt-1"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="notice-category" className="bms-label">
                Category
              </label>
              <select
                id="notice-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Announcement['category'])}
                className="bms-input mt-1 text-xs"
              >
                {['Academic', 'Events', 'Placement', 'Administration', 'Library'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="notice-scope" className="bms-label">
                Audience
              </label>
              <select
                id="notice-scope"
                value={scopeDepartment}
                onChange={(e) =>
                  setScopeDepartment(e.target.value as DepartmentCode | 'All Departments')
                }
                className="bms-input mt-1 text-xs"
              >
                <option value="All Departments">All Departments</option>
                {mergeAcademicDepartments(state.customDepartments).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="notice-priority" className="bms-label">
                Priority
              </label>
              <select
                id="notice-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Announcement['priority'])}
                className="bms-input mt-1 text-xs"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="notice-body" className="bms-label">
              Circular Body
            </label>
            <textarea
              id="notice-body"
              required
              minLength={5}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="bms-input mt-1"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            <span>Pin this circular to the top of the BMSCE Notice Board</span>
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy ? 'Broadcasting...' : 'Broadcast Circular'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

interface PlacementCellViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateDrive: (drive: Omit<PlacementDrive, 'id' | 'applicants' | 'shortlisted'>) => Promise<void>;
  onApplyDrive: (driveId: string) => Promise<void>;
  onToggleShortlist: (driveId: string, studentId: string) => Promise<void>;
}

export function PlacementCellView({
  currentUser,
  state,
  onCreateDrive,
  onApplyDrive,
  onToggleShortlist,
}: PlacementCellViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [showModal, setShowModal] = useState(false);
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [packageLabel, setPackageLabel] = useState('18 LPA');
  const [driveDate, setDriveDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [location, setLocation] = useState('BMSCE Placement Auditorium, Basavanagudi');
  const [eligibleDepts, setEligibleDepts] = useState<DepartmentCode[]>(['CSE', 'ISE', 'ECE']);
  const [minCgpa, setMinCgpa] = useState(7.5);
  const [minActivityPoints, setMinActivityPoints] = useState(40);
  const [skillsStr, setSkillsStr] = useState('Data Structures, System Design, SQL');
  const [busy, setBusy] = useState(false);

  const myCgpa = calculateCgpa(
    state.grades.filter((g) => g.studentId === currentUser.id),
    state.courses
  );
  const myPoints = state.activityLedger
    .filter((a) => a.studentId === currentUser.id)
    .reduce((sum, a) => sum + a.points, 0);

  const toggleDept = (code: DepartmentCode) => {
    setEligibleDepts((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (company.trim().length < 2 || roleTitle.trim().length < 2) return;
    setBusy(true);
    try {
      await onCreateDrive({
        company: company.trim(),
        roleTitle: roleTitle.trim(),
        packageLabel: packageLabel.trim(),
        driveDate,
        location: location.trim(),
        eligibleDepartments: eligibleDepts,
        minCgpa,
        minActivityPoints,
        skillsPreferred: skillsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        status: 'Open',
      });
      setCompany('');
      setRoleTitle('');
      setShowModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="BMSCE Department of Placement & Training"
        title="Campus Placement Drives & Eligibility Desk"
        description="Explore active campus recruitment drives, automatic CGPA/branch eligibility checks, and applicant shortlisting."
        actions={
          isStaff ? (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="bms-btn-primary"
            >
              <Plus className="h-4 w-4 text-[#E4B64C]" />
              <span>Create Placement Drive</span>
            </button>
          ) : undefined
        }
      />

      {state.placementDrives.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No active placement drives scheduled yet"
          description={
            isStaff
              ? 'Publish campus recruitment drives with department, CGPA, and activity-point criteria to open applications.'
              : 'Upcoming recruiting companies from the BMSCE Placement Cell will appear here with automatic eligibility verification.'
          }
        />
      ) : (
        <div className="space-y-5">
          {state.placementDrives.map((drive) => {
            const elig = !isStaff
              ? checkPlacementEligibility(drive, currentUser, myCgpa, myPoints)
              : null;
            const applied = drive.applicants.includes(currentUser.id);
            const shortlisted = drive.shortlisted.includes(currentUser.id);

            return (
              <article key={drive.id} className="bms-card rounded-2xl p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#85580A]">
                      {drive.packageLabel} · Drive Date: {drive.driveDate} · {drive.status}
                    </div>
                    <h3 className="mt-1 font-editorial text-xl font-semibold text-[#0A1931]">
                      {drive.company} — {drive.roleTitle}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#85580A]" />
                      <span>{drive.location}</span>
                    </div>
                  </div>

                  {!isStaff && (
                    <div>
                      {shortlisted ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Shortlisted for Interviews</span>
                        </span>
                      ) : applied ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FCF6E8] px-3 py-1.5 text-xs font-bold text-[#85580A]">
                          <UserCheck className="h-4 w-4" />
                          <span>Application Submitted</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!elig?.eligible}
                          onClick={() => onApplyDrive(drive.id)}
                          className="bms-btn-primary"
                        >
                          {elig?.eligible ? 'Apply for Drive' : 'Criteria Not Met'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-4 border-t border-[#EFECE3] pt-3.5 text-xs text-slate-600">
                  <div>
                    <strong className="text-[#0A1931]">Eligible Depts:</strong>{' '}
                    {drive.eligibleDepartments.join(', ')}
                  </div>
                  <div className="font-mono tabular-nums">
                    <strong className="text-[#0A1931]">Min CGPA:</strong> {drive.minCgpa.toFixed(1)}
                  </div>
                  <div className="font-mono tabular-nums">
                    <strong className="text-[#0A1931]">Min Activity Pts:</strong>{' '}
                    {drive.minActivityPoints}
                  </div>
                  <div className="font-mono tabular-nums">
                    <strong className="text-[#0A1931]">Applicants:</strong>{' '}
                    {drive.applicants.length} ({drive.shortlisted.length} shortlisted)
                  </div>
                </div>

                {!isStaff && elig && !elig.eligible && (
                  <div className="mt-3">
                    <FeedbackBanner tone="info" message={elig.reasons.join(' · ')} />
                  </div>
                )}

                {isStaff && drive.applicants.length > 0 && (
                  <div className="mt-4 border-t border-[#EFECE3] pt-3.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Applicant Roster &amp; Shortlisting
                    </div>
                    <div className="mt-2 divide-y divide-[#EFECE3]">
                      {drive.applicants.map((stuId) => {
                        const stu = state.users.find((u) => u.id === stuId);
                        const isShort = drive.shortlisted.includes(stuId);
                        return (
                          <div
                            key={stuId}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#0A1931]">
                                {stu?.name ?? stuId}
                              </span>{' '}
                              {stu && (
                                <span className="font-mono text-slate-600">
                                  ({stu.rollOrStaffId} · {stu.department})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleShortlist(drive.id, stuId)}
                              className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold transition ${
                                isShort
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : 'border border-[#D5CEBE] bg-white text-[#0F274A] hover:border-[#0F274A]'
                              }`}
                            >
                              {isShort ? 'Shortlisted' : 'Shortlist'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Drive Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        eyebrow="Placement & Training Cell"
        title="Create BMSCE Placement Drive"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pl-company" className="bms-label">
                Company Name
              </label>
              <input
                id="pl-company"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Texas Instruments India"
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="pl-role" className="bms-label">
                Role Title
              </label>
              <input
                id="pl-role"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Embedded Systems Engineer"
                className="bms-input mt-1"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="pl-ctc" className="bms-label">
                CTC / Package
              </label>
              <input
                id="pl-ctc"
                required
                value={packageLabel}
                onChange={(e) => setPackageLabel(e.target.value)}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="pl-date" className="bms-label">
                Drive Date
              </label>
              <input
                id="pl-date"
                type="date"
                required
                value={driveDate}
                onChange={(e) => setDriveDate(e.target.value)}
                className="bms-input mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="pl-cgpa" className="bms-label">
                Min CGPA
              </label>
              <input
                id="pl-cgpa"
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={minCgpa}
                onChange={(e) => setMinCgpa(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pl-pts" className="bms-label">
                Min Activity Points
              </label>
              <input
                id="pl-pts"
                type="number"
                min={0}
                max={150}
                value={minActivityPoints}
                onChange={(e) => setMinActivityPoints(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="pl-loc" className="bms-label">
                Venue / Mode
              </label>
              <input
                id="pl-loc"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
          </div>
          <div>
            <div className="bms-label">Eligible BMSCE Departments</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {mergeAcademicDepartments(state.customDepartments).map((d) => {
                const active = eligibleDepts.includes(d.code);
                return (
                  <button
                    key={d.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDept(d.code)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                      active
                        ? 'bg-[#0F274A] text-white'
                        : 'border border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                    }`}
                  >
                    {d.code}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="pl-skills" className="bms-label">
              Preferred Skills (comma-separated)
            </label>
            <input
              id="pl-skills"
              value={skillsStr}
              onChange={(e) => setSkillsStr(e.target.value)}
              className="bms-input mt-1"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bms-btn-primary">
              {busy ? 'Publishing...' : 'Publish Placement Drive'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
