import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import eventSymposiumImg from '../assets/images/event_tech_symposium_1797184007153.jpg';
import {
  EVENT_CATEGORIES,
  isStaffRole,
  mergeAcademicDepartments,
} from '../data/bmsceCatalog';
import { findOverlappingClasses, scoreEventForStudent } from '../lib/campusRules';
import type {
  AiEventRecommendation,
  CampusEvent,
  CampusState,
  CampusUser,
  DepartmentCode,
  EventCategory,
} from '../types/campus';
import { EmptyState, RadialGauge } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { FeedbackBanner, PageBanner, SegmentedTabs } from './ui/Primitives';

interface EventsViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateEvent: (event: Omit<CampusEvent, 'id' | 'registeredCount'>) => Promise<void>;
  onRegisterEvent: (eventId: string) => Promise<void>;
  onConfirmRegistration: (registrationId: string) => Promise<void>;
}

export function EventsView({
  currentUser,
  state,
  onCreateEvent,
  onRegisterEvent,
  onConfirmRegistration,
}: EventsViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [aiPicks, setAiPicks] = useState<AiEventRecommendation[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Create Event form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('Phase Shift (Tech Fest)');
  const [department, setDepartment] = useState<DepartmentCode | 'All Departments'>('All Departments');
  const [date, setDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [day, setDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>('Thu');
  const [startHour, setStartHour] = useState(10);
  const [endHour, setEndHour] = useState(13);
  const [venue, setVenue] = useState('BMSCE Auditorium, Bull Temple Road');
  const [activityPoints, setActivityPoints] = useState(15);
  const [capacity, setCapacity] = useState(150);
  const [skillsStr, setSkillsStr] = useState('Python, AI, System Design');
  const [interestsStr, setInterestsStr] = useState('Phase Shift, Hackathons');
  const [description, setDescription] = useState('');

  const myPoints = state.activityLedger
    .filter((a) => a.studentId === currentUser.id)
    .reduce((sum, a) => sum + a.points, 0);

  const myPastCategories = state.activityLedger
    .filter((a) => a.studentId === currentUser.id)
    .map((a) => a.category);

  const myCourses = state.courses.filter((c) => c.department === currentUser.department);

  const scoredEvents = useMemo(() => {
    return state.events
      .map((ev) => scoreEventForStudent(ev, currentUser, myPastCategories, myPoints))
      .sort((a, b) => b.score - a.score);
  }, [state.events, currentUser, myPastCategories, myPoints]);

  const filteredEvents =
    categoryFilter === 'ALL'
      ? scoredEvents
      : scoredEvents.filter((item) => item.event.category === categoryFilter);

  const pendingRegistrations = state.registrations.filter((r) => r.status === 'registered');

  const categoryTabs = useMemo(
    () => [
      { id: 'ALL', label: 'All Events & Fests', count: scoredEvents.length },
      ...EVENT_CATEGORIES.map((cat) => ({
        id: cat,
        label: cat,
        count: scoredEvents.filter((item) => item.event.category === cat).length,
      })),
    ],
    [scoredEvents]
  );

  const handleFetchAiRecommendations = async () => {
    if (state.events.length === 0) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const pastEventTitles = state.activityLedger
        .filter((a) => a.studentId === currentUser.id)
        .map((a) => a.eventTitle);
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: currentUser,
          events: state.events,
          pastEventTitles,
          currentActivityPoints: myPoints,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to fetch AI recommendations.');
      }
      setAiPicks(data.recommendations ?? []);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 10) return;
    setBusyId('create');
    try {
      await onCreateEvent({
        title: title.trim(),
        category,
        department,
        date,
        day,
        startHour,
        endHour: Math.max(startHour + 1, endHour),
        venue: venue.trim(),
        organizerId: currentUser.id,
        organizerName: currentUser.name,
        activityPoints,
        capacity,
        skillTags: skillsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        interestTags: interestsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        description: description.trim(),
        featuredImage: eventSymposiumImg,
      });
      setTitle('');
      setDescription('');
      setShowCreateModal(false);
    } finally {
      setBusyId(null);
    }
  };

  const pointsTarget = Math.max(1, currentUser.activityPointsTarget);
  const pointsPct = Math.min(100, Math.round((myPoints / pointsTarget) * 100));

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="Phase Shift · Utsav · AICTE 100-Point Activity System"
        title="Campus Events, Smart Suggestions & Activity Points"
        description="Register for BMSCE fests and workshops. Organizer confirmation awards activity points and automatic compensatory attendance for overlapping scheduled classes."
        actions={
          <>
            {!isStaff && state.events.length > 0 && (
              <button
                type="button"
                onClick={handleFetchAiRecommendations}
                disabled={aiLoading}
                className="bms-btn-gold"
              >
                <Sparkles className="h-4 w-4" />
                <span>{aiLoading ? 'Analyzing Profile...' : 'Refresh Gemini AI Picks'}</span>
              </button>
            )}
            {isStaff && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="bms-btn-primary"
              >
                <Plus className="h-4 w-4 text-[#E4B64C]" />
                <span>Publish Event / Fest</span>
              </button>
            )}
          </>
        }
      />

      {/* Student Activity Points Tracker & Smart Suggestions */}
      {!isStaff && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bms-navy-panel rounded-2xl p-6 text-white lg:col-span-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E4B64C]">
                  AICTE / VTU Activity Points
                </div>
                <div className="mt-3 flex items-baseline gap-2 font-mono">
                  <span className="text-4xl font-bold tabular-nums">{myPoints}</span>
                  <span className="text-sm text-slate-300 tabular-nums">
                    / {currentUser.activityPointsTarget} pts target
                  </span>
                </div>
              </div>
              <RadialGauge
                value={pointsPct}
                max={100}
                size={68}
                strokeWidth={6}
                label={`${pointsPct}%`}
                sublabel="AICTE"
                tone="bronze"
              />
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#E4B64C] transition-all duration-500"
                style={{ width: `${pointsPct}%` }}
              />
            </div>

            <p className="mt-3.5 text-xs leading-relaxed text-slate-200">
              Skills matched:{' '}
              {currentUser.skills.length > 0
                ? currentUser.skills.join(', ')
                : 'Add skills in Profile Settings for sharper recommendations'}
            </p>
          </div>

          <div className="bms-card rounded-2xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#85580A]" />
                <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                  Smart Personalized Recommendations
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-600">
                {aiPicks.length > 0 ? 'Powered by Gemini AI' : 'Instant Skill & Interest Match'}
              </span>
            </div>

            {aiError && (
              <div className="mt-3">
                <FeedbackBanner
                  tone="info"
                  message={`${aiError} Showing local skill-matched rankings below.`}
                />
              </div>
            )}

            {state.events.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Once BMSCE faculty or clubs publish upcoming events, tailored picks based on your
                department, skills, and remaining activity points will appear here.
              </p>
            ) : aiPicks.length > 0 ? (
              <div className="mt-3 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
                {aiPicks.map((pick) => {
                  const ev = state.events.find((e) => e.id === pick.eventId);
                  if (!ev) return null;
                  return (
                    <div key={pick.eventId} className="py-3.5 first:pt-3 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0A1931]">{ev.title}</span>
                        <span className="font-mono font-bold text-[#85580A] tabular-nums">
                          {pick.matchScore}% match · +{ev.activityPoints} pts
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{pick.rationale}</p>
                      <div className="mt-1 text-[11px] font-semibold text-[#0F274A]">
                        Skill benefit: {pick.skillBenefit}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
                {scoredEvents.slice(0, 2).map((match) => (
                  <div key={match.event.id} className="py-3.5 first:pt-3 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0A1931]">{match.event.title}</span>
                      <span className="font-mono font-bold text-[#85580A] tabular-nums">
                        {match.score}% fit · +{match.event.activityPoints} pts
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {match.reasons.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Organizer Confirmation Desk (Staff Only) */}
      {isStaff && (
        <section className="bms-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Organizer Attendance Confirmation Desk ({pendingRegistrations.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Confirming a student&apos;s participation automatically credits AICTE activity
                points and compensatory attendance for overlapping scheduled classes.
              </p>
            </div>
            <Award className="h-5 w-5 text-[#85580A]" />
          </div>

          {pendingRegistrations.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No unconfirmed event registrations pending"
                description="Student event registrations awaiting organizer attendance sign-off will appear here."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#EFECE3] border-t border-[#EFECE3]">
              {pendingRegistrations.map((reg) => {
                const ev = state.events.find((e) => e.id === reg.eventId);
                return (
                  <div
                    key={reg.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#0A1931]">
                        {reg.studentName}{' '}
                        <span className="font-mono text-xs font-normal text-slate-600">
                          ({reg.studentUsn} · {reg.studentDepartment})
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        Event: <strong className="text-[#0A1931]">{ev?.title ?? reg.eventId}</strong>{' '}
                        · Awards +{ev?.activityPoints ?? 0} pts &amp; compensatory attendance
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === reg.id}
                      onClick={async () => {
                        setBusyId(reg.id);
                        try {
                          await onConfirmRegistration(reg.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {busyId === reg.id ? 'Confirming...' : 'Confirm Attendance & Award'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Category Tabs */}
      <SegmentedTabs
        items={categoryTabs}
        value={categoryFilter}
        onChange={setCategoryFilter}
        ariaLabel="Filter events by category"
      />

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No BMSCE events listed in this category"
          description={
            isStaff
              ? 'Publish upcoming Phase Shift, Utsav, department symposiums, or technical workshops using the button above.'
              : 'Check back soon as BMSCE clubs and departments publish upcoming fests and workshops.'
          }
          action={
            isStaff ? (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="bms-btn-primary"
              >
                <Plus className="h-4 w-4 text-[#E4B64C]" />
                <span>Publish Event / Fest</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredEvents.map(({ event, score, reasons }) => {
            const myReg = state.registrations.find(
              (r) => r.eventId === event.id && r.studentId === currentUser.id
            );
            const overlaps = !isStaff ? findOverlappingClasses(event, myCourses) : [];

            return (
              <article
                key={event.id}
                className="bms-card-interactive flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#85580A]">{event.category}</span>
                    <span className="font-mono font-semibold text-[#0F274A] tabular-nums">
                      +{event.activityPoints} Activity Pts {!isStaff ? `· ${score}% Fit` : ''}
                    </span>
                  </div>

                  <h3 className="mt-2 font-editorial text-xl font-semibold text-[#0A1931]">
                    {event.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {event.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2 font-mono">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#85580A]" />
                      <span>
                        {event.date} ({event.day}) · {String(event.startHour).padStart(2, '0')}:00–
                        {String(event.endHour).padStart(2, '0')}:00
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#85580A]" />
                      <span>
                        {event.venue} · Host: {event.organizerName} ({event.department})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[#85580A]" />
                      <span className="tabular-nums">
                        {event.registeredCount} / {event.capacity} registered
                      </span>
                    </div>
                  </div>

                  {!isStaff && overlaps.length > 0 && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
                      <strong>Compensatory Attendance Eligible:</strong> Overlaps with{' '}
                      {overlaps.map((o) => o.course.code).join(', ')} — auto-credited upon
                      organizer confirmation.
                    </div>
                  )}

                  {!isStaff && reasons[0] && (
                    <div className="mt-2.5 text-xs text-slate-600">Match note: {reasons[0]}</div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE3] pt-4">
                  <div className="text-[11px] font-medium text-slate-600">
                    {event.skillTags.slice(0, 3).join(' · ')}
                  </div>

                  {!isStaff && (
                    <div>
                      {myReg?.status === 'confirmed' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Confirmed (+{myReg.awardedPoints} pts)</span>
                        </span>
                      ) : myReg ? (
                        <span className="text-xs font-semibold text-[#85580A]">
                          Registered · Awaiting Confirmation
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === event.id || event.registeredCount >= event.capacity}
                          onClick={async () => {
                            setBusyId(event.id);
                            try {
                              await onRegisterEvent(event.id);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="bms-btn-primary"
                        >
                          {busyId === event.id
                            ? 'Registering...'
                            : event.registeredCount >= event.capacity
                              ? 'Full'
                              : 'Register Now'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Publish Event */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        eyebrow="Phase Shift · Utsav · Department Cell"
        title="Publish BMSCE Campus Event / Fest"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="ev-title" className="bms-label">
              Event Title
            </label>
            <input
              id="ev-title"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Phase Shift 2026: National AI & Robotics Challenge"
              className="bms-input mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-category" className="bms-label">
                Category
              </label>
              <select
                id="ev-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="bms-input mt-1"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-dept" className="bms-label">
                Hosting Department
              </label>
              <select
                id="ev-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentCode | 'All Departments')}
                className="bms-input mt-1"
              >
                <option value="All Departments">All BMSCE Departments</option>
                {mergeAcademicDepartments(state.customDepartments).map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="ev-date" className="bms-label">
                Date
              </label>
              <input
                id="ev-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bms-input mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="ev-day" className="bms-label">
                Day
              </label>
              <select
                id="ev-day"
                value={day}
                onChange={(e) => setDay(e.target.value as 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat')}
                className="bms-input mt-1"
              >
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-start" className="bms-label">
                Start Hr
              </label>
              <input
                id="ev-start"
                type="number"
                min={7}
                max={20}
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="ev-end" className="bms-label">
                End Hr
              </label>
              <input
                id="ev-end"
                type="number"
                min={8}
                max={22}
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ev-pts" className="bms-label">
                Activity Points
              </label>
              <input
                id="ev-pts"
                type="number"
                min={1}
                max={50}
                value={activityPoints}
                onChange={(e) => setActivityPoints(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="ev-cap" className="bms-label">
                Capacity
              </label>
              <input
                id="ev-cap"
                type="number"
                min={5}
                max={5000}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="bms-input mt-1 font-mono"
              />
            </div>
            <div>
              <label htmlFor="ev-venue" className="bms-label">
                Venue
              </label>
              <input
                id="ev-venue"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-skills" className="bms-label">
                Skill Tags (comma-separated)
              </label>
              <input
                id="ev-skills"
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="ev-interests" className="bms-label">
                Interest Tags (comma-separated)
              </label>
              <input
                id="ev-interests"
                value={interestsStr}
                onChange={(e) => setInterestsStr(e.target.value)}
                className="bms-input mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="bms-label">
              Event Description
            </label>
            <textarea
              id="ev-desc"
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe rounds, eligibility, speakers, and key takeaways..."
              className="bms-input mt-1"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={busyId === 'create'} className="bms-btn-primary">
              {busyId === 'create' ? 'Publishing...' : 'Publish to Campus'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
