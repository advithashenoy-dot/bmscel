import { useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, Printer, Sparkles, UserCheck } from 'lucide-react';
import {
  getDepartmentInfo,
  getDepartmentName,
  isStaffRole,
  mergeAcademicDepartments,
} from '../data/bmsceCatalog';
import { getRegisteredCoursesForStudent } from '../lib/campusRules';
import { EmptyState } from './ui/CampusVisuals';
import { PageBanner } from './ui/Primitives';
import type { CampusState, CampusUser, Course, DepartmentCode } from '../types/campus';

interface TimetableViewProps {
  currentUser: CampusUser;
  state: CampusState;
}

const DAYS: Array<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'> = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];

export function TimetableView({ currentUser, state }: TimetableViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [selectedDept, setSelectedDept] = useState<DepartmentCode>(currentUser.department);
  const [selectedSem, setSelectedSem] = useState<number>(currentUser.semester ?? 5);
  const [selectedSection, setSelectedSection] = useState<string>(currentUser.section ?? 'A');

  const sectionCourses: Course[] = useMemo(() => {
    if (!isStaff) {
      return getRegisteredCoursesForStudent(state.courses, currentUser);
    }
    return state.courses.filter((c) => {
      if (c.department !== selectedDept) return false;
      if (c.semester !== selectedSem) return false;
      if (c.section && c.section.toUpperCase() !== 'ALL' && c.section.toUpperCase() !== selectedSection) {
        return false;
      }
      return true;
    });
  }, [isStaff, state.courses, currentUser, selectedDept, selectedSem, selectedSection]);

  const myRegisteredEvents = useMemo(() => {
    if (isStaff) return [];
    const regIds = new Set(
      state.registrations
        .filter((r) => r.studentId === currentUser.id)
        .map((r) => r.eventId)
    );
    return state.events.filter((ev) => regIds.has(ev.id));
  }, [isStaff, state.registrations, state.events, currentUser.id]);

  const scheduleEntries = useMemo(() => {
    const entries: Array<{
      key: string;
      code: string;
      title: string;
      facultyName: string;
      day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
      startHour: number;
      endHour: number;
      room: string;
      isExtra?: boolean;
      extraDate?: string;
      topic?: string;
    }> = [];
    for (const course of sectionCourses) {
      for (const slot of course.schedule) {
        entries.push({
          key: `${course.id}-${slot.day}-${slot.startHour}`,
          code: course.code,
          title: course.title,
          facultyName: course.facultyName,
          day: slot.day,
          startHour: slot.startHour,
          endHour: slot.endHour,
          room: slot.room,
        });
      }
    }

    const activeCourseIds = new Set(sectionCourses.map((c) => c.id));
    for (const ex of state.extraClasses) {
      if (ex.status === 'cancelled') continue;
      const matchesCohort = isStaff
        ? ex.department === selectedDept &&
          ex.semester === selectedSem &&
          (ex.section.toUpperCase() === 'ALL' || ex.section.toUpperCase() === selectedSection)
        : activeCourseIds.has(ex.courseId);
      if (!matchesCohort) continue;
      entries.push({
        key: `extra-${ex.id}`,
        code: ex.courseCode,
        title: ex.topic || ex.courseTitle,
        facultyName: ex.facultyName,
        day: ex.day,
        startHour: ex.startHour,
        endHour: ex.endHour,
        room: ex.room,
        isExtra: true,
        extraDate: ex.date,
        topic: ex.topic,
      });
    }

    return entries.sort((a, b) => a.startHour - b.startHour);
  }, [sectionCourses, state.extraClasses, isStaff, selectedDept, selectedSem, selectedSection]);

  const activeDept = isStaff ? selectedDept : currentUser.department;
  const activeSem = isStaff ? selectedSem : currentUser.semester ?? 5;
  const activeSec = isStaff ? selectedSection : currentUser.section ?? 'A';

  const academicDepartments = useMemo(
    () => mergeAcademicDepartments(state.customDepartments),
    [state.customDepartments]
  );
  const activeDeptInfo = getDepartmentInfo(activeDept, state.customDepartments);

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="Weekly Section Class Schedule"
        title={`Section ${activeSec} Timetable — ${activeDept} (Sem ${activeSem})`}
        description={`${getDepartmentName(activeDept, state.customDepartments)} · ${activeDeptInfo.blockLocation} · Official weekly lecture & laboratory timetable.`}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {isStaff && (
              <>
                <select
                  aria-label="Select Department"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value as DepartmentCode)}
                  className="bms-input w-auto min-w-[96px] py-2 font-semibold"
                >
                  {academicDepartments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select Semester"
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(Number(e.target.value))}
                  className="bms-input w-auto min-w-[96px] py-2 font-semibold"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Sem {s}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select Section"
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="bms-input w-auto min-w-[92px] py-2 font-semibold"
                >
                  {['A', 'B', 'C', 'D'].map((sec) => (
                    <option key={sec} value={sec}>
                      Sec {sec}
                    </option>
                  ))}
                </select>
              </>
            )}
            {scheduleEntries.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="bms-btn-secondary"
              >
                <Printer className="h-4 w-4 text-[#85580A]" />
                <span>Print Schedule</span>
              </button>
            )}
          </div>
        }
      />

      {scheduleEntries.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title={`No timetable slots scheduled for ${activeDept} Sem ${activeSem} · Section ${activeSec}`}
          description="Weekly class sessions populate automatically as soon as courses and room timings are assigned to this cohort."
        />
      ) : (
        <>
          {/* Desktop Weekly Grid */}
          <div className="bms-card hidden overflow-hidden rounded-2xl lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#0A1931] text-white">
                    <th className="w-28 border-r border-white/10 px-4 py-3 font-mono text-xs uppercase text-[#E4B64C]">
                      Time
                    </th>
                    {DAYS.map((day) => (
                      <th
                        key={day}
                        className="border-r border-white/10 px-3 py-3 text-center font-semibold uppercase tracking-wider last:border-r-0"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE3]">
                  {HOURS.map((hour) => (
                    <tr key={hour}>
                      <td className="border-r border-[#EFECE3] bg-[#FAF9F5] px-4 py-3 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        {String(hour).padStart(2, '0')}:00–{String(hour + 1).padStart(2, '0')}:00
                      </td>
                      {DAYS.map((day) => {
                        const slotMatches = scheduleEntries.filter(
                          (e) => e.day === day && e.startHour <= hour && e.endHour > hour
                        );
                        const clashingEvent = myRegisteredEvents.find(
                          (ev) => ev.day === day && ev.startHour <= hour && ev.endHour > hour
                        );

                        return (
                          <td
                            key={day}
                            className="border-r border-[#EFECE3] p-1.5 align-top last:border-r-0"
                          >
                            {slotMatches.map((entry) => (
                              <div
                                key={entry.key}
                                className={`mb-1 rounded-xl border p-2.5 last:mb-0 ${
                                  entry.isExtra
                                    ? 'border-[#D5C397] bg-[#FCF6E8]'
                                    : 'border-[#0F274A]/15 bg-[#F4F7FC]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 font-mono text-xs font-bold text-[#0F274A]">
                                  <span>{entry.code}</span>
                                  {entry.isExtra && (
                                    <span className="font-mono text-[10px] font-bold text-[#85580A]">
                                      Extra {entry.extraDate}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-xs font-semibold leading-snug text-[#0A1931]">
                                  {entry.title}
                                </div>
                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                                  <span className="truncate">{entry.facultyName}</span>
                                  <span className="font-mono font-semibold text-[#85580A]">
                                    {entry.room}
                                  </span>
                                </div>
                                {clashingEvent && (
                                  <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#85580A]">
                                    <Sparkles className="h-3 w-3" />
                                    <span className="truncate">Event Duty</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Day-by-Day Agenda */}
          <div className="space-y-4 lg:hidden">
            {DAYS.map((day) => {
              const dayItems = scheduleEntries.filter((e) => e.day === day);
              if (dayItems.length === 0) return null;
              return (
                <div key={day} className="bms-card overflow-hidden rounded-2xl">
                  <div className="border-b border-[#EFECE3] bg-[#FAF9F5] px-5 py-3 font-editorial text-base font-semibold text-[#0A1931]">
                    {day}
                  </div>
                  <div className="divide-y divide-[#EFECE3]">
                    {dayItems.map((entry) => (
                      <div
                        key={entry.key}
                        className={`p-4 ${entry.isExtra ? 'bg-[#FCF6E8]/60' : 'bg-white'}`}
                      >
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="font-bold text-[#0F274A]">
                            {entry.code}
                            {entry.isExtra ? ` · Extra (${entry.extraDate})` : ''}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#85580A]">
                            <Clock className="h-3.5 w-3.5" />
                            {String(entry.startHour).padStart(2, '0')}:00–
                            {String(entry.endHour).padStart(2, '0')}:00
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-[#0A1931]">
                          {entry.title}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                            {entry.facultyName}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-medium">
                            <MapPin className="h-3.5 w-3.5 text-[#85580A]" />
                            {entry.room}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
