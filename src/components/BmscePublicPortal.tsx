import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Landmark,
  Library,
  LogIn,
  MapPin,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BmsceCrest } from './BmsceCrest';
import { HeritageDivider } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { SegmentedTabs } from './ui/Primitives';
import {
  BMSCE_INSTITUTION,
  mergeAcademicDepartments,
  ROLE_META,
  type BmsceDepartmentInfo,
} from '../data/bmsceCatalog';
import { DEMO_PERSONAS, type DemoPersona } from '../data/bmsceSampleData';
import officialLogoUrl from '../assets/images/bmsce_official_logo.jpg';
import heroCampusImg from '../assets/images/bmsce_official_building1.png';
import heritageCampusImg from '../assets/images/bmsce_official_building.png';
import centralLibraryImg from '../assets/images/bmsce_official_library.jpg';
import phaseShiftImg from '../assets/images/bmsce_phaseshift_fest_1797185190531.jpg';
import symposiumImg from '../assets/images/event_tech_symposium_1797184007153.jpg';
import type { Announcement, CampusEvent, CustomCampusDepartment } from '../types/campus';

interface BmscePublicPortalProps {
  onSignIn: () => void;
  onDemoSignIn?: (persona: DemoPersona) => void;
  authBusy: boolean;
  authError: string | null;
  publicEvents: CampusEvent[];
  publicAnnouncements: Announcement[];
  customDepartments?: CustomCampusDepartment[];
  feedLoading: boolean;
}

type StreamFilter = 'All' | 'Computing & AI' | 'Core & Circuits' | 'Bio, Chemical & PG';
type RolePreviewKey = 'student' | 'faculty_hod' | 'library' | 'admin_principal';

const ROLE_WORKFLOW_TABS: Array<{
  id: RolePreviewKey;
  label: string;
  headline: string;
  summary: string;
  capabilities: Array<{ title: string; detail: string; icon: typeof GraduationCap }>;
}> = [
  {
    id: 'student',
    label: 'Students',
    headline: 'Read-Only Academic Ledger, Timetable, Library & Official Document Applications',
    summary:
      'Authorized students land in a dedicated view showing registered courses, attendance records by date and slot, CIE/SEE test marks with faculty remarks, section schedules, and four-stage document requests.',
    capabilities: [
      {
        title: 'Registered Course Ledger',
        detail:
          'View exact class-by-class attendance percentages, dates, slots, CIE/AAT/SEE scores, and course resources.',
        icon: GraduationCap,
      },
      {
        title: 'Smart Events & Compensatory Duty',
        detail:
          'Gemini-assisted event suggestions for Phase Shift & Utsav with automatic overlapping-class duty credits.',
        icon: Sparkles,
      },
      {
        title: 'Apply For Standard Documents',
        detail:
          'Browse official Academic, Admin, Finance, IT Cell, and Admissions certificates organized by department.',
        icon: FileCheck2,
      },
      {
        title: 'Raise Issues & Anonymous Voice',
        detail:
          'Submit tracked department support tickets or strictly anonymous campus suggestions.',
        icon: Megaphone,
      },
    ],
  },
  {
    id: 'faculty_hod',
    label: 'Faculty & HOD',
    headline: 'Teaching Desk, Test Logs, Extra-Class Clash Finder & Department Governance',
    summary:
      'Assigned teaching faculty create test logs, record marks, schedule compensatory classes into verified empty section slots, mark attendance, and upload course resources, while HODs oversee department approvals.',
    capabilities: [
      {
        title: 'Course Assessments & Marks',
        detail:
          'Create CIE, Quiz, and Lab Internal logs, enter individual marks/remarks, and sync final VTU grade sheets.',
        icon: ClipboardCheck,
      },
      {
        title: 'Empty-Slot Extra Class Scheduler',
        detail:
          'Automatically scans regular timetables and faculty calendars to surface clash-free room & hour slots.',
        icon: CalendarDays,
      },
      {
        title: 'HOD Department Governance',
        detail:
          'Review Stage-2 student document requests, monitor attendance shortages, and resolve escalated student tickets.',
        icon: ShieldCheck,
      },
      {
        title: 'Course-Wise Resource Uploads',
        detail:
          'Publish verified lecture slides, VTU past papers, and handwritten notes scoped directly to section students.',
        icon: BookMarked,
      },
    ],
  },
  {
    id: 'library',
    label: 'Central Library',
    headline: 'BMSCE Central Library Catalog, Circulation Desk & Research Portals',
    summary:
      'Every member enjoys full access to book search, 14-day borrowing cart checkout, and loan renewals, while Library Department faculty manage catalog inventory, overdue clearances, and IEEE/VTU research guides.',
    capabilities: [
      {
        title: 'Unified Campus Catalog & Cart',
        detail:
          'Search textbooks, reference volumes, and IEEE journals by ISBN, branch, or Dewey call number.',
        icon: BookOpen,
      },
      {
        title: 'Circulation & Renewal Desk',
        detail:
          'Library staff issue books directly to student USNs or staff IDs, track due dates, and inspect overdue clearances.',
        icon: Library,
      },
      {
        title: 'No-Dues Library Verification',
        detail:
          'Automated check confirms zero pending book returns before issuing graduation or fee clearance certificates.',
        icon: CheckCircle2,
      },
      {
        title: 'Sample & Digital Resource Hub',
        detail:
          'Instant curated access to VTU question paper archives, IEEE digital portals, and thesis formatting guides.',
        icon: Award,
      },
    ],
  },
  {
    id: 'admin_principal',
    label: 'Admin & Principal',
    headline: 'Executive Institution Oversight, Academic Timetabling & Multi-Office Processing',
    summary:
      'Academic Administration assigns section timetables, faculty allocations, and student courses; Administrative units handle office desks; and the Principal exercises institution-wide Stage-3 approval authority.',
    capabilities: [
      {
        title: 'Academic Section Allocation',
        detail:
          'Assign weekly section timetables with clash detection, map teaching faculty, and update student electives.',
        icon: Building2,
      },
      {
        title: 'Department Admin Offices',
        detail:
          'Dedicated queues for Academic, Administrative, Finance, Data Center, and Admissions offices.',
        icon: Briefcase,
      },
      {
        title: 'Principal Command Center',
        detail:
          'Institution-wide visibility across departments, Stage-3 endorsement queue, circulars, and placement metrics.',
        icon: Landmark,
      },
      {
        title: 'Strict Website Manager Gate',
        detail:
          'Exclusive access governance ensures only authorized BMSCE accounts enter their assigned workspace.',
        icon: Users,
      },
    ],
  },
];

export function BmscePublicPortal({
  onSignIn,
  onDemoSignIn,
  authBusy,
  authError,
  publicEvents,
  publicAnnouncements,
  customDepartments = [],
  feedLoading,
}: BmscePublicPortalProps) {
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('All');
  const [selectedDept, setSelectedDept] = useState<BmsceDepartmentInfo | null>(null);
  const [activeRoleTab, setActiveRoleTab] = useState<RolePreviewKey>('student');

  const allDepartments = mergeAcademicDepartments(customDepartments);
  const visibleDepartments =
    streamFilter === 'All'
      ? allDepartments
      : allDepartments.filter((d) => d.stream === streamFilter);

  const activeWorkflow =
    ROLE_WORKFLOW_TABS.find((t) => t.id === activeRoleTab) ?? ROLE_WORKFLOW_TABS[0];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F5F0] text-[#0A1931]">
      {/* Strict 3-Zone Single-Line Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A1931]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            <BmsceCrest size={34} variant="gold-on-dark" />
            <span className="truncate font-editorial text-sm font-semibold tracking-tight text-white sm:text-base">
              {BMSCE_INSTITUTION.fullName}
            </span>
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            <a
              href="#departments"
              className="whitespace-nowrap text-sm font-medium text-slate-200 transition hover:text-[#E4B64C]"
            >
              Departments
            </a>
            <a
              href="#campus-life"
              className="whitespace-nowrap text-sm font-medium text-slate-200 transition hover:text-[#E4B64C]"
            >
              Campus Life
            </a>
            <a
              href="#role-portals"
              className="whitespace-nowrap text-sm font-medium text-slate-200 transition hover:text-[#E4B64C]"
            >
              Role Portals
            </a>
            {onDemoSignIn && (
              <a
                href="#demo-login"
                className="whitespace-nowrap text-sm font-semibold text-[#E4B64C] transition hover:text-white"
              >
                Role Demos
              </a>
            )}
            <a
              href="#notices"
              className="whitespace-nowrap text-sm font-medium text-slate-200 transition hover:text-[#E4B64C]"
            >
              Notices
            </a>
          </nav>

          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="bms-btn-gold shrink-0 whitespace-nowrap px-4 py-2 text-xs sm:text-sm"
          >
            <LogIn className="h-4 w-4" />
            <span>{authBusy ? 'Signing In...' : 'Portal Sign In'}</span>
          </button>
        </div>
      </header>

      {/* Architectural Split Hero */}
      <section id="top" className="relative overflow-hidden bg-[#0A1931] text-white">
        <img
          src={heroCampusImg}
          alt="B.M.S. College of Engineering Heritage Campus, Basavanagudi"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0A1931]/90 to-[#0A1931]/70" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="bms-fade-in lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-3 rounded-xl border border-[#E4B64C]/60 bg-white px-3.5 py-2 shadow-md">
                <img
                  src={officialLogoUrl}
                  alt="B.M.S. College of Engineering Official Crest"
                  className="h-10 w-auto max-w-[260px] object-contain sm:h-11"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E4B64C]">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>Bull Temple Road, Basavanagudi, Bengaluru · Est. 1946</span>
              </div>

              <h1 className="mt-3 font-editorial text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                B.M.S. College of Engineering Digital Campus
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                Karnataka&apos;s pioneering autonomous engineering institution since 1946. Sign in
                with your Website Manager-authorized Google account to enter your dedicated workspace
                for Students, Teaching Faculty, HODs, Central Library, Administration, or the
                Principal&apos;s Desk.
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mt-5 max-w-xl rounded-xl border border-red-400/50 bg-red-950/80 px-4 py-3 text-sm text-red-100"
                >
                  {authError}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="bms-btn-gold px-6 py-3.5 text-sm shadow-lg shadow-black/25"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {authBusy ? 'Authenticating...' : 'Sign In with Google to Enter Portal'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {onDemoSignIn && (
                  <a
                    href="#demo-login"
                    className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#E4B64C]/55 bg-[#0F274A]/85 px-5 py-3 text-sm font-semibold text-[#E4B64C] transition hover:bg-[#173664] hover:text-white"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>Launch Role Demos ({DEMO_PERSONAS.length})</span>
                  </a>
                )}

                <a
                  href="#departments"
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <Building2 className="h-4 w-4 text-[#E4B64C]" />
                  <span>Explore {allDepartments.length} Departments</span>
                </a>
              </div>
            </div>

            {/* Framed Architectural Campus Card on Desktop */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0F274A] shadow-2xl">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={heroCampusImg}
                    alt="Main Academic Block at B.M.S. College of Engineering, Basavanagudi"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="border-t border-white/10 bg-[#0A1931]/90 px-5 py-4">
                  <div className="text-xs font-semibold text-[#E4B64C]">
                    Basavanagudi Campus · Autonomous under VTU
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Role-governed academic records, VTU grading, four-stage approvals, and Central
                    Library operations in one unified system.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Institutional Proof Strip */}
          <dl className="mt-14 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-slate-300">Founded in Basavanagudi</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#E4B64C] tabular-nums">
                1946
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-300">NAAC Institutional Grade</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                A++ · 3.83
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-300">Academic Autonomy</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-white">
                VTU · NBA Tier-I
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-300">Active Academic Units</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#E4B64C] tabular-nums">
                {allDepartments.length} Depts
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Interactive Department Academic Explorer */}
      <section id="departments" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-bold tracking-wider text-[#85580A]">
              Academic Programs &amp; Specializations
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#0A1931] sm:text-4xl">
              {allDepartments.length} Accredited BMSCE Departments
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Select any department below to inspect its campus block, specialization tracks, and
              degree program structure.
            </p>
          </div>

          <SegmentedTabs<StreamFilter>
            ariaLabel="Filter departments by academic stream"
            value={streamFilter}
            onChange={setStreamFilter}
            items={[
              { id: 'All', label: 'All', count: allDepartments.length },
              {
                id: 'Computing & AI',
                label: 'Computing & AI',
                count: allDepartments.filter((d) => d.stream === 'Computing & AI').length,
              },
              {
                id: 'Core & Circuits',
                label: 'Core & Circuits',
                count: allDepartments.filter((d) => d.stream === 'Core & Circuits').length,
              },
              {
                id: 'Bio, Chemical & PG',
                label: 'Bio, Chemical & PG',
                count: allDepartments.filter((d) => d.stream === 'Bio, Chemical & PG').length,
              },
            ]}
          />
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleDepartments.map((dept) => (
            <button
              key={dept.code}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className="bms-card-interactive group flex flex-col justify-between rounded-2xl p-6 text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold tracking-wider text-[#85580A]">
                    {dept.code} · {dept.degree}
                  </span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    Est. {dept.established}
                  </span>
                </div>

                <h3 className="mt-3 font-editorial text-lg font-semibold text-[#0A1931] group-hover:text-[#0F274A]">
                  {dept.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{dept.summary}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EFECE3] pt-4 text-xs">
                <span className="truncate font-medium text-slate-700">{dept.blockLocation}</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0F274A] group-hover:text-[#85580A]">
                  <span>Inspect Tracks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Authentic Campus Architecture & Life Showcase */}
      <section id="campus-life" className="scroll-mt-20 border-y border-[#E4DFD3] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#85580A]">
              Bull Temple Road Campus
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#0A1931]">
              Heritage Architecture, Central Library &amp; Signature Fests
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              From founding 1946 academic blocks and the multi-tier Central Library to Phase Shift
              and Utsav, campus spaces connect seamlessly to your portal workflow.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-[#E4DFD3] bg-[#FAF9F5] md:col-span-6">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src={heritageCampusImg}
                  alt="B.M.S. College of Engineering Founders Campus Building"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="font-mono text-xs font-semibold text-[#85580A]">
                  Founders Campus · Basavanagudi
                </div>
                <h3 className="mt-1 font-editorial text-xl font-semibold text-[#0A1931]">
                  Autonomous Engineering Heritage Since 1946
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Home to undergraduate, postgraduate, and VTU research centers across Bull Temple
                  Road.
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:col-span-6 sm:grid-cols-2 md:grid-cols-1">
              <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD3] bg-[#FAF9F5] sm:flex-row">
                <div className="aspect-[4/3] shrink-0 overflow-hidden sm:w-52">
                  <img
                    src={centralLibraryImg}
                    alt="BMSCE Central Library reading and reference hall"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center p-5">
                  <div className="font-mono text-xs font-semibold text-[#85580A]">
                    Central Library &amp; Digital Portal
                  </div>
                  <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                    Catalog Search, Loan Cart &amp; IEEE Portals
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Real-time book stock, 14-day borrowing cart, renewals, and faculty-verified VTU
                    study guides accessible to every campus role.
                  </p>
                </div>
              </div>

              <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD3] bg-[#FAF9F5] sm:flex-row">
                <div className="aspect-[4/3] shrink-0 overflow-hidden sm:w-52">
                  <img
                    src={phaseShiftImg}
                    alt="BMSCE Phase Shift technical fest and student innovation"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center p-5">
                  <div className="font-mono text-xs font-semibold text-[#85580A]">
                    Phase Shift &amp; Utsav · Compensatory Duty
                  </div>
                  <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                    Event Recommendations &amp; Activity Ledger
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Personalized fest matching credits overlapping scheduled classes automatically
                    and updates 100-point AICTE/VTU activity records upon organizer confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12">
            <HeritageDivider label="Live Upcoming Events" />
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E4DFD3] bg-[#0A1931] text-white">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={symposiumImg}
                    alt="BMSCE technical symposium and workshop session"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#E4B64C]">
                    <span>Organizer-Confirmed Duty Sync</span>
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    When faculty or student organizers mark attendance at Phase Shift or workshops,
                    overlapping VTU slots receive verified compensatory event-duty attendance.
                  </p>
                </div>
              </div>
            </div>

            <div id="events" className="scroll-mt-20 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-semibold text-[#0A1931]">
                  Published Campus Schedule
                </h3>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {feedLoading ? 'Loading...' : `${publicEvents.length} published`}
                </span>
              </div>

              {feedLoading ? (
                <div className="mt-4 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-xl border border-[#E4DFD3] bg-[#F7F5F0]"
                    />
                  ))}
                </div>
              ) : publicEvents.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-[#D5CEBE] bg-[#FAF9F5] p-8 text-center">
                  <CalendarDays className="mx-auto h-9 w-9 text-[#85580A]" />
                  <h4 className="mt-3 font-editorial text-lg font-semibold text-[#0A1931]">
                    No upcoming events published yet
                  </h4>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                    Authorized BMSCE Faculty, HODs, Principal, and Staff can publish Phase Shift,
                    Utsav, and department symposium schedules inside the portal.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="bms-btn-primary mt-5"
                  >
                    <span>Sign In to Publish Events</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#EFECE3] rounded-2xl border border-[#E4DFD3] bg-white">
                  {publicEvents.slice(0, 4).map((ev) => (
                    <div key={ev.id} className="p-5 transition hover:bg-[#FAF9F5]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#85580A]">{ev.category}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {ev.date} · {String(ev.startHour).padStart(2, '0')}:00–
                          {String(ev.endHour).padStart(2, '0')}:00 · +{ev.activityPoints} pts
                        </span>
                      </div>
                      <h4 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                        {ev.title}
                      </h4>
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2">{ev.description}</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>
                          {ev.venue} · {ev.department}
                        </span>
                        <button
                          type="button"
                          onClick={onSignIn}
                          className="font-semibold text-[#0F274A] hover:text-[#85580A]"
                        >
                          Sign in to register &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Role-Workspace Explorer & Live Notice Board */}
      <section id="role-portals" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="text-xs font-bold tracking-wider text-[#85580A]">
              Manager-Governed Role Workspaces
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#0A1931]">
              Built for Every BMSCE Role &amp; Administrative Office
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Preview how each role experiences the portal upon Google authentication.
            </p>

            <div className="mt-6">
              <SegmentedTabs<RolePreviewKey>
                ariaLabel="Inspect capabilities by campus role"
                value={activeRoleTab}
                onChange={setActiveRoleTab}
                items={ROLE_WORKFLOW_TABS.map((t) => ({ id: t.id, label: t.label }))}
              />
            </div>

            <div className="bms-card mt-5 rounded-2xl p-6">
              <h3 className="font-editorial text-xl font-semibold text-[#0A1931]">
                {activeWorkflow.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {activeWorkflow.summary}
              </p>

              <div className="mt-6 grid gap-5 border-t border-[#EFECE3] pt-5 sm:grid-cols-2">
                {activeWorkflow.capabilities.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <div key={cap.title} className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F274A] text-[#E4B64C]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#0A1931]">{cap.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{cap.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Public Notices */}
          <div id="notices" className="scroll-mt-20 lg:col-span-5">
            <div className="bms-navy-panel rounded-2xl p-6 text-white shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E4B64C]">
                  <Megaphone className="h-4 w-4" />
                  <span>Official Notice Board</span>
                </div>
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  {publicAnnouncements.length} live
                </span>
              </div>

              <h3 className="mt-2 font-editorial text-2xl font-semibold text-white">
                Circulars &amp; Campus Announcements
              </h3>

              {feedLoading ? (
                <div className="mt-5 space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-20 animate-pulse rounded-xl bg-white/10" />
                  ))}
                </div>
              ) : publicAnnouncements.length === 0 ? (
                <div className="mt-5 rounded-xl border border-white/15 bg-white/5 p-6 text-center">
                  <p className="text-sm text-slate-200">
                    No official circulars have been published to the notice board yet.
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Authorized BMSCE faculty, HODs, Principal, Placement, and Administrative staff
                    can publish pinned circulars once signed in.
                  </p>
                </div>
              ) : (
                <div className="mt-5 divide-y divide-white/10 rounded-xl border border-white/12 bg-white/6">
                  {publicAnnouncements.slice(0, 4).map((notice) => (
                    <div key={notice.id} className="p-4">
                      <div className="flex items-center justify-between text-xs text-[#E4B64C]">
                        <span className="font-semibold">
                          {notice.category} · {notice.scopeDepartment}
                        </span>
                        <span className="font-mono text-slate-300">
                          {notice.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-white">{notice.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200 line-clamp-2">
                        {notice.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 overflow-hidden rounded-xl border border-white/15">
                <div className="aspect-[16/8] w-full overflow-hidden">
                  <img
                    src={centralLibraryImg}
                    alt="BMSCE Central Library reading hall"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 bg-[#081326] px-4 py-3">
                  <div>
                    <div className="text-xs font-semibold text-white">BMSCE Central Library</div>
                    <div className="text-xs text-slate-300">
                      Universal access for Students, Faculty &amp; Staff
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="bms-btn-gold min-h-[36px] px-3.5 py-1.5 text-xs"
                  >
                    Access
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Instant Role-Category Demo Logins (Interactive Sample Sandbox) */}
      {onDemoSignIn && (
        <section
          id="demo-login"
          className="scroll-mt-20 border-t border-[#E4DFD3] bg-white py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-3xl">
                <div className="text-xs font-bold tracking-wider text-[#85580A]">
                  Interactive Campus Sandbox · Preloaded with Sample Data
                </div>
                <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#0A1931] sm:text-4xl">
                  Demo Login by Role Category
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Test every BMSCE role workspace immediately with interconnected courses, test
                  logs, attendance records, library circulation, placement drives, and multi-stage
                  approvals—or switch roles anytime inside Demo Mode without altering live Firebase
                  production records.
                </p>
              </div>
              <div className="shrink-0 font-mono text-xs font-semibold text-[#0F274A]">
                {DEMO_PERSONAS.length} Role Workspaces Ready
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {DEMO_PERSONAS.map((persona) => {
                const roleLabel = ROLE_META[persona.user.role].label;
                return (
                  <div
                    key={persona.id}
                    className="bms-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#85580A] hover:shadow-md"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <span className="whitespace-nowrap font-mono text-[11px] font-bold tracking-wide text-[#85580A]">
                          {roleLabel}
                        </span>
                        <span className="whitespace-nowrap font-mono text-[11px] text-slate-600">
                          {persona.user.rollOrStaffId}
                        </span>
                      </div>
                      <h3 className="mt-2 font-editorial text-base font-semibold text-[#0A1931]">
                        {persona.user.name}
                      </h3>
                      <div className="mt-0.5 text-xs font-medium text-[#0F274A]">
                        {persona.badge}
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                        {persona.previewHighlights}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDemoSignIn(persona)}
                      aria-label={`Enter ${roleLabel} Demo as ${persona.user.name}`}
                      className="bms-btn-primary mt-4 w-full justify-between whitespace-nowrap px-3.5 py-2 text-xs"
                    >
                      <span>Launch {roleLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Institutional Footer */}
      <footer className="border-t border-[#E4DFD3] bg-[#0A1931] text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="inline-flex rounded-lg border border-[#E4B64C]/60 bg-white px-2.5 py-1.5 shadow-2xs">
              <img
                src={officialLogoUrl}
                alt="BMSCE Official Logo"
                className="h-10 w-auto max-w-[240px] object-contain"
              />
            </div>
            <div className="mt-3 text-xs font-semibold text-[#E4B64C]">
              {BMSCE_INSTITUTION.fullName} · {BMSCE_INSTITUTION.locationShort}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {BMSCE_INSTITUTION.addressLine}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-semibold tracking-wider text-white">
              Accreditations &amp; Governance
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Award className="h-4 w-4 shrink-0 text-[#E4B64C]" />
              <span>{BMSCE_INSTITUTION.accreditation}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E4B64C]" />
              <span>{BMSCE_INSTITUTION.affiliation}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Users className="h-4 w-4 shrink-0 text-[#E4B64C]" />
              <span>
                Offices: Academic · Data Center · Administrative · Finance · Admissions · Library
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between md:items-end">
            <div className="text-xs md:text-right">
              <div className="font-semibold tracking-wider text-white">Campus Contact</div>
              <div className="mt-1.5 font-mono text-slate-200">{BMSCE_INSTITUTION.phone}</div>
              <div className="mt-0.5 text-slate-300">{BMSCE_INSTITUTION.email}</div>
            </div>
            <div className="mt-6 text-xs text-slate-400">
              &copy; {new Date().getFullYear()} B.M.S. College of Engineering, Basavanagudi,
              Bengaluru.
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Department Detail Modal */}
      <Modal
        open={Boolean(selectedDept)}
        onClose={() => setSelectedDept(null)}
        eyebrow={selectedDept ? `${selectedDept.code} · ${selectedDept.degree} · ${selectedDept.stream}` : undefined}
        title={selectedDept?.name ?? 'Department Details'}
        subtitle={selectedDept ? `${selectedDept.blockLocation} · Established ${selectedDept.established}` : undefined}
      >
        {selectedDept && (
          <div className="space-y-5 p-6">
            <p className="text-sm leading-relaxed text-slate-700">{selectedDept.summary}</p>

            <div className="border-t border-[#EFECE3] pt-4">
              <div className="text-xs font-bold tracking-wide text-[#85580A]">
                Academic Tracks &amp; Major Groups
              </div>
              <ul className="mt-3 divide-y divide-[#EFECE3] rounded-xl border border-[#E4DFD3] bg-[#FAF9F5]">
                {selectedDept.majorGroups.map((group, idx) => (
                  <li key={group} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="font-medium text-[#0A1931]">{group}</span>
                    <span className="font-mono text-xs text-slate-600">
                      Track 0{idx + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
              <button
                type="button"
                onClick={() => setSelectedDept(null)}
                className="bms-btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDept(null);
                  onSignIn();
                }}
                className="bms-btn-gold"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In to Enter {selectedDept.code} Portal</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
