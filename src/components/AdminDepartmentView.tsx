import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Plus,
} from 'lucide-react';
import { getAdminUnitProfile, mergeAdminDepartments } from '../data/bmsceCatalog';
import { filterAdminRecordsByUnit } from '../lib/campusRules';
import type {
  AdminOfficeRecord,
  AdminRecordStatus,
  AdminUnit,
  CampusIssue,
  CampusUser,
  CustomCampusDepartment,
  DocumentRequest,
  IssueStatus,
} from '../types/campus';
import { FeedbackBanner, PageBanner } from './ui/Primitives';

interface AdminDepartmentViewProps {
  currentUser: CampusUser;
  users: CampusUser[];
  documentRequests: DocumentRequest[];
  adminRecords: AdminOfficeRecord[];
  issues: CampusIssue[];
  customDepartments: CustomCampusDepartment[];
  onProcessDocument: (requestId: string, decision: 'approve' | 'return', remarks: string) => Promise<void>;
  onCreateAdminRecord: (input: {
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
  }) => Promise<void>;
  onUpdateAdminRecord: (
    recordId: string,
    status: AdminRecordStatus,
    officeNotes: string
  ) => Promise<void>;
  onUpdateIssue: (issueId: string, status: IssueStatus, response: string) => Promise<void>;
  onNavigate: (nav: 'academic-gov' | 'library' | 'documents' | 'issues') => void;
}

export function AdminDepartmentView({
  currentUser,
  users,
  documentRequests,
  adminRecords,
  issues,
  customDepartments,
  onProcessDocument,
  onCreateAdminRecord,
  onUpdateAdminRecord,
  onUpdateIssue,
  onNavigate,
}: AdminDepartmentViewProps) {
  const canSwitchUnits =
    currentUser.role === 'principal' ||
    currentUser.role === 'website_manager' ||
    !currentUser.adminUnit;

  const allUnits = useMemo(
    () => mergeAdminDepartments(customDepartments),
    [customDepartments]
  );

  const [selectedUnit, setSelectedUnit] = useState<AdminUnit>(
    currentUser.adminUnit || 'Academic'
  );

  const activeUnit = canSwitchUnits ? selectedUnit : (currentUser.adminUnit ?? 'Academic');
  const unitProfile = useMemo(() => getAdminUnitProfile(activeUnit), [activeUnit]);

  const [recordType, setRecordType] = useState(unitProfile.recordTypes[0]);
  const [title, setTitle] = useState('');
  const [studentId, setStudentId] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const stage4Queue = useMemo(
    () =>
      documentRequests.filter(
        (r) =>
          r.currentStage === 'admin' &&
          r.targetAdminUnit.toLowerCase() === activeUnit.toLowerCase()
      ),
    [documentRequests, activeUnit]
  );

  const unitRecords = useMemo(
    () => filterAdminRecordsByUnit(adminRecords, activeUnit),
    [adminRecords, activeUnit]
  );

  const unitIssues = useMemo(
    () =>
      issues.filter(
        (i) =>
          i.status !== 'resolved' &&
          unitProfile.issueCategories.includes(i.category)
      ),
    [issues, unitProfile]
  );

  const students = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  const handleLogTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    setBusy(true);
    setFeedback(null);
    try {
      await onCreateAdminRecord({
        adminUnit: activeUnit,
        recordType: recordType || unitProfile.recordTypes[0],
        title: title.trim(),
        studentId: stu?.id,
        studentName: stu?.name,
        studentRollId: stu?.rollOrStaffId,
        department: stu?.department,
        status: 'in_progress',
        details: details.trim(),
      });
      setTitle('');
      setDetails('');
      setFeedback(`Logged ${activeUnit} office task successfully.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="navy"
        eyebrow={`${activeUnit} Department · ${unitProfile.location}`}
        title={unitProfile.officeTitle}
        description={unitProfile.mandate}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {canSwitchUnits && (
              <div>
                <label htmlFor="adm-unit-select" className="sr-only">
                  Select administrative office
                </label>
                <select
                  id="adm-unit-select"
                  value={activeUnit}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedUnit(next);
                    setRecordType(getAdminUnitProfile(next).recordTypes[0]);
                  }}
                  className="min-h-[40px] rounded-xl border border-white/25 bg-[#0A1931] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {allUnits.map((u) => (
                    <option key={u} value={u}>
                      {u} Office
                    </option>
                  ))}
                </select>
              </div>
            )}
            {activeUnit === 'Academic' && (
              <button
                type="button"
                onClick={() => onNavigate('academic-gov')}
                className="bms-btn-gold"
              >
                <CalendarClock className="h-4 w-4" />
                <span>Timetables &amp; Course Allocation</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <BookOpen className="h-4 w-4" />
              <span>Central Library</span>
            </button>
          </div>
        }
      />

      {feedback && <FeedbackBanner tone="success" message={feedback} />}

      {/* Office KPIs */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Stage 4 Issuances</span>
            <FileCheck2 className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {stage4Queue.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Ready for {activeUnit} final seal</div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Office Ledger Entries</span>
            <ClipboardList className="h-4 w-4 text-[#0F274A]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {unitRecords.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {unitRecords.filter((r) => r.status !== 'completed').length} active task(s)
          </div>
        </div>

        <div className="bms-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Routed Student Tickets</span>
            <AlertTriangle className="h-4 w-4 text-[#85580A]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0A1931] tabular-nums">
            {unitIssues.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {unitProfile.issueCategories.join(' · ')}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Stage 4 Issuance Queue + Operations Ledger */}
        <div className="space-y-6 lg:col-span-7">
          <section className="bms-card rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#EFECE3] pb-4">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                Stage 4 Document Issuance Queue ({stage4Queue.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('documents')}
                className="text-xs font-semibold text-[#0F274A] hover:underline"
              >
                Full Document Desk
              </button>
            </div>
            <div className="mt-4 divide-y divide-[#EFECE3]">
              {stage4Queue.length === 0 ? (
                <p className="py-5 text-sm text-slate-600">
                  No Stage 4 documents currently pending for {activeUnit}.
                </p>
              ) : (
                stage4Queue.map((req) => (
                  <div key={req.id} className="space-y-2.5 py-4">
                    <div>
                      <div className="font-mono text-xs font-bold text-[#85580A]">
                        {req.referenceNo} · {req.department} · {req.urgency}
                      </div>
                      <h3 className="font-semibold text-[#0A1931]">{req.documentType}</h3>
                      <p className="text-xs text-slate-600">
                        {req.studentName} ({req.studentRollId}) — {req.purpose}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        aria-label={`Verification remarks for ${req.referenceNo}`}
                        type="text"
                        value={remarksMap[req.id] ?? ''}
                        onChange={(e) =>
                          setRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder={`${activeUnit} counter seal / verification remarks...`}
                        className="bms-input min-w-[200px] flex-1 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onProcessDocument(
                            req.id,
                            'approve',
                            remarksMap[req.id]?.trim() ||
                              `Verified and officially issued by BMSCE ${activeUnit} Office.`
                          );
                          setFeedback(`Issued ${req.referenceNo}.`);
                        }}
                        className="bms-btn-primary py-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#E4B64C]" />
                        <span>Verify &amp; Issue Certificate</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bms-card rounded-2xl p-6">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              {activeUnit} Operations Ledger ({unitRecords.length})
            </h2>
            <div className="mt-4 divide-y divide-[#EFECE3]">
              {unitRecords.length === 0 ? (
                <p className="py-4 text-sm text-slate-600">
                  No office task records logged yet for {activeUnit}. Use the form on the right.
                </p>
              ) : (
                unitRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="font-mono text-[11px] font-bold text-[#85580A]">
                        {rec.referenceCode} · {rec.recordType}
                      </div>
                      <div className="font-semibold text-[#0A1931]">{rec.title}</div>
                      <div className="text-xs text-slate-600">{rec.details}</div>
                      {rec.studentName && (
                        <div className="font-mono text-[11px] text-slate-600">
                          Student: {rec.studentName} ({rec.studentRollId})
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {rec.status !== 'completed' ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAdminRecord(
                              rec.id,
                              'completed',
                              `Completed by ${currentUser.name}`
                            )
                          }
                          className="min-h-[36px] whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                        >
                          Mark Completed
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-emerald-700">Completed</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Log New Office Task + Unit Tickets */}
        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={handleLogTask} className="bms-card space-y-4 rounded-2xl p-6">
            <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
              Log {activeUnit} Task / Clearance
            </h2>
            <div>
              <label htmlFor="adm-rec-type" className="bms-label">
                Task Category *
              </label>
              <select
                id="adm-rec-type"
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                className="bms-input mt-1 text-xs"
              >
                {unitProfile.recordTypes.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adm-rec-title" className="bms-label">
                Task Title *
              </label>
              <input
                id="adm-rec-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`${unitProfile.recordTypes[0]} — Batch Audit`}
                className="bms-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="adm-rec-stu" className="bms-label">
                Student (Optional)
              </label>
              <select
                id="adm-rec-stu"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="bms-input mt-1 text-xs"
              >
                <option value="">General Office / Cohort Task</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.rollOrStaffId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adm-rec-details" className="bms-label">
                Verification Details *
              </label>
              <textarea
                id="adm-rec-details"
                rows={3}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Document reference IDs, fee receipts, or infrastructure notes..."
                className="bms-input mt-1"
              />
            </div>
            <button type="submit" disabled={busy} className="bms-btn-primary w-full">
              <Plus className="h-4 w-4 text-[#E4B64C]" />
              <span>Record {activeUnit} Task</span>
            </button>
          </form>

          <section className="bms-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#0A1931]">
                {activeUnit} Student Tickets ({unitIssues.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('issues')}
                className="text-xs font-semibold text-[#0F274A] hover:underline"
              >
                Helpdesk
              </button>
            </div>
            <div className="mt-3 divide-y divide-[#EFECE3]">
              {unitIssues.length === 0 ? (
                <p className="py-3 text-xs text-slate-600">
                  No pending student tickets routed to {activeUnit}.
                </p>
              ) : (
                unitIssues.map((iss) => (
                  <div key={iss.id} className="py-3 text-xs">
                    <div className="font-semibold text-[#0A1931]">{iss.subject}</div>
                    <div className="mt-0.5 text-slate-600">
                      {iss.studentName} ({iss.studentUsn}) · {iss.category}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIssue(
                          iss.id,
                          'resolved',
                          `Processed and resolved by BMSCE ${activeUnit} Office.`
                        )
                      }
                      className="mt-1.5 font-semibold text-emerald-700 hover:underline"
                    >
                      Resolve Ticket
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
