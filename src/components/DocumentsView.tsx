import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FilePlus2,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { BMSCE_INSTITUTION, getDepartmentName } from '../data/bmsceCatalog';
import officialLogoUrl from '../assets/images/bmsce_official_logo.jpg';
import {
  canActorProcessDocument,
  getStageLabel,
  routeDocumentToAdminUnit,
  STANDARD_DOCUMENTS_BY_DEPARTMENT,
} from '../lib/campusRules';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { PageBanner, SegmentedTabs } from './ui/Primitives';
import type {
  AdminUnit,
  CampusState,
  CampusUser,
  DocumentRequest,
  DocumentType,
} from '../types/campus';

interface DocumentsViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateRequest: (payload: {
    documentType: DocumentType;
    purpose: string;
    urgency: 'Standard' | 'Urgent';
  }) => Promise<void>;
  onProcessRequest: (
    requestId: string,
    decision: 'approve' | 'return',
    remarks: string
  ) => Promise<void>;
}

const PIPELINE_STEPS = [
  { key: 'proctor', label: '1. Assigned Proctor', desc: 'Ward verification' },
  { key: 'hod', label: '2. Dept. HOD', desc: 'Dept. clearance' },
  { key: 'principal', label: '3. Principal', desc: 'Institutional seal' },
  { key: 'admin', label: '4. Admin Office', desc: 'Office fulfillment' },
  { key: 'issued', label: '5. Issued', desc: 'Digital certificate' },
] as const;

export function DocumentsView({
  currentUser,
  state,
  onCreateRequest,
  onProcessRequest,
}: DocumentsViewProps) {
  const isStudent = currentUser.role === 'student';
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedDeptUnit, setSelectedDeptUnit] = useState<AdminUnit | 'ALL'>('ALL');
  const [docType, setDocType] = useState<DocumentType>('Official VTU Grade Transcript');
  const [purpose, setPurpose] = useState('');
  const [urgency, setUrgency] = useState<'Standard' | 'Urgent'>('Standard');
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [certificatePreview, setCertificatePreview] = useState<DocumentRequest | null>(null);

  const openApplyForDocument = (type: DocumentType) => {
    setDocType(type);
    setPurpose('');
    setUrgency('Standard');
    setShowNewModal(true);
  };

  const visibleRequests = isStudent
    ? state.documentRequests.filter((r) => r.studentId === currentUser.id)
    : state.documentRequests;

  const actionableCount = visibleRequests.filter((r) =>
    canActorProcessDocument(r, currentUser)
  ).length;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purpose.trim().length < 5) return;
    setBusyId('create');
    try {
      await onCreateRequest({ documentType: docType, purpose: purpose.trim(), urgency });
      setPurpose('');
      setShowNewModal(false);
    } finally {
      setBusyId(null);
    }
  };

  const handleDecision = async (reqId: string, decision: 'approve' | 'return') => {
    setBusyId(reqId);
    try {
      await onProcessRequest(reqId, decision, remarksMap[reqId] ?? '');
      setRemarksMap((prev) => ({ ...prev, [reqId]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  const getStepIndex = (stage: DocumentRequest['currentStage']): number => {
    const idx = PIPELINE_STEPS.findIndex((s) => s.key === stage);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow={
          isStudent
            ? 'Apply For · Organized by Concerned Department'
            : 'Sequential 4-Stage Institutional Clearance'
        }
        title={
          isStudent
            ? 'Apply for Official BMSCE Documents'
            : 'Academic Document Request Pipeline'
        }
        description="Student Application → Assigned Proctor → Department HOD → Principal, BMSCE → Concerned Administrative Section (Academic, Administrative, Finance, Data Center, Admissions)."
        actions={
          isStudent ? (
            <button
              type="button"
              onClick={() => openApplyForDocument('Official VTU Grade Transcript')}
              className="bms-btn-primary"
            >
              <FilePlus2 className="h-4 w-4 text-[#E4B64C]" />
              <span>New Document Application</span>
            </button>
          ) : (
            <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-4 py-2.5 text-xs font-semibold text-[#0A1931]">
              Actionable at your desk:{' '}
              <span className="font-mono text-sm font-bold text-[#85580A] tabular-nums">
                {actionableCount}
              </span>
            </div>
          )
        }
      />

      {/* Pipeline Legend */}
      <div className="bms-navy-panel grid grid-cols-2 gap-3 rounded-2xl p-5 text-white sm:grid-cols-5">
        {PIPELINE_STEPS.map((step) => (
          <div key={step.key} className="rounded-xl border border-white/10 bg-white/6 px-3.5 py-2.5">
            <div className="text-xs font-bold text-[#E4B64C]">{step.label}</div>
            <div className="mt-0.5 text-xs text-slate-300">{step.desc}</div>
          </div>
        ))}
      </div>

      {/* Standard Documents Ordered by Concerned Administrative Department */}
      {isStudent && (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#0A1931]">
                Standard Documents by Concerned Department
              </h2>
              <p className="text-xs text-slate-600">
                Select any official BMSCE certificate or clearance below to submit directly into the
                4-stage approval chain.
              </p>
            </div>
            <SegmentedTabs<AdminUnit | 'ALL'>
              ariaLabel="Filter standard documents by office"
              value={selectedDeptUnit}
              onChange={setSelectedDeptUnit}
              items={[
                { id: 'ALL', label: 'All Offices' },
                ...STANDARD_DOCUMENTS_BY_DEPARTMENT.map((g) => ({
                  id: g.unit,
                  label: g.unit,
                })),
              ]}
            />
          </div>

          <div className="space-y-4">
            {STANDARD_DOCUMENTS_BY_DEPARTMENT.filter(
              (group) => selectedDeptUnit === 'ALL' || group.unit === selectedDeptUnit
            ).map((group, idx) => (
              <div key={group.unit} className="bms-card overflow-hidden rounded-2xl">
                <div className="flex flex-col justify-between gap-2 border-b border-[#EFECE3] bg-[#FAF9F5] px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F274A] font-mono text-xs font-bold text-[#E4B64C]">
                      0{idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#85580A]" />
                        <h3 className="font-editorial text-base font-semibold text-[#0A1931]">
                          {group.unitTitle}
                        </h3>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {group.officeLocation} · {group.description}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0F274A]">
                    {group.documents.length} standard documents
                  </span>
                </div>

                <div className="divide-y divide-[#EFECE3]">
                  {group.documents.map((docItem) => (
                    <div
                      key={docItem.type}
                      className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-[#FAF9F5] sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0A1931]">{docItem.type}</div>
                        <div className="mt-0.5 text-xs text-slate-600">{docItem.summary}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-xs text-slate-600">
                          {docItem.processingDays}
                        </span>
                        <button
                          type="button"
                          onClick={() => openApplyForDocument(docItem.type)}
                          className="bms-btn-primary min-h-[36px] px-4 py-1.5 text-xs"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {isStudent && (
        <div className="pt-2">
          <h2 className="font-editorial text-xl font-semibold text-[#0A1931]">
            My Submitted Document Applications ({visibleRequests.length})
          </h2>
        </div>
      )}

      {visibleRequests.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-6 w-6" />}
          title="No document applications in queue"
          description={
            isStudent
              ? 'Apply for official VTU grade transcripts, bonafide certificates, fee clearance letters, NOCs, or BMSCE Smart ID resets.'
              : 'Submitted student document applications routed through the 4-stage BMSCE pipeline will appear here.'
          }
          action={
            isStudent ? (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="bms-btn-primary"
              >
                <FilePlus2 className="h-4 w-4 text-[#E4B64C]" />
                <span>Submit First Document Request</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleRequests.map((req) => {
            const canProcess = canActorProcessDocument(req, currentUser);
            const activeIdx = getStepIndex(req.currentStage);

            return (
              <div key={req.id} className="bms-card rounded-2xl p-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[#EFECE3] pb-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-[#0F274A]">{req.referenceNo}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-[#85580A]">
                        Target: {req.targetAdminUnit} Office
                      </span>
                      {req.urgency === 'Urgent' && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="font-bold text-red-700">URGENT</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-editorial text-xl font-semibold text-[#0A1931]">
                      {req.documentType}
                    </h3>
                    <div className="mt-1 text-xs text-slate-600">
                      Applicant: <strong className="text-[#0A1931]">{req.studentName}</strong> (
                      <span className="font-mono">{req.studentRollId}</span> ·{' '}
                      {getDepartmentName(req.department, state.customDepartments)})
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        req.currentStage === 'issued'
                          ? 'text-emerald-800'
                          : req.currentStage === 'returned'
                            ? 'text-red-700'
                            : 'text-[#85580A]'
                      }`}
                    >
                      {req.currentStage === 'issued' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                      <span>{getStageLabel(req.currentStage, req.targetAdminUnit)}</span>
                    </span>

                    {req.currentStage === 'issued' && (
                      <button
                        type="button"
                        onClick={() => setCertificatePreview(req)}
                        className="bms-btn-primary min-h-[36px] px-3.5 py-1.5 text-xs"
                      >
                        <Printer className="h-3.5 w-3.5 text-[#E4B64C]" />
                        <span>Certificate</span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-700">
                  <span className="font-semibold text-[#0A1931]">Purpose: </span>
                  {req.purpose}
                </p>

                {/* Visual 5-Node Stepper */}
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {PIPELINE_STEPS.map((step, i) => {
                    const completed =
                      req.currentStage === 'issued' ||
                      (req.currentStage !== 'returned' && i < activeIdx);
                    const current = req.currentStage === step.key;
                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full ${
                            completed
                              ? 'bg-emerald-700'
                              : current
                                ? 'bg-[#D9A436]'
                                : 'bg-[#E4DFD3]'
                          }`}
                        />
                        <div
                          className={`text-xs font-semibold ${
                            completed
                              ? 'text-emerald-800'
                              : current
                                ? 'text-[#0A1931]'
                                : 'text-slate-600'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Role-Gated Action Bar */}
                {canProcess && (
                  <div className="mt-5 rounded-xl border border-[#D5C397] bg-[#FCF6E8] p-4">
                    <div className="text-xs font-bold text-[#85580A]">
                      Authorized Action Required · {currentUser.titleLabel}
                    </div>
                    <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
                      <input
                        type="text"
                        value={remarksMap[req.id] ?? ''}
                        onChange={(e) =>
                          setRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Add official verification remarks (required if returning)..."
                        className="bms-input flex-1 text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleDecision(req.id, 'approve')}
                          className="bms-btn-primary whitespace-nowrap"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#E4B64C]" />
                          <span>
                            {req.currentStage === 'admin'
                              ? 'Issue Official Document'
                              : 'Approve & Forward'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleDecision(req.id, 'return')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Return</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Audit Trail */}
                {req.history.length > 0 && (
                  <div className="mt-4 border-t border-[#EFECE3] pt-3.5">
                    <div className="text-xs font-bold text-slate-600">Approval Audit Trail</div>
                    <div className="mt-2 space-y-1.5">
                      {req.history.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-600"
                        >
                          <div>
                            <span className="font-semibold text-[#0A1931]">{item.actorName}</span>{' '}
                            <span className="font-mono text-xs uppercase text-[#85580A]">
                              ({item.actorRole}
                              {item.actorUnit ? ` · ${item.actorUnit}` : ''})
                            </span>{' '}
                            — <span className="font-medium capitalize">{item.decision}</span>:{' '}
                            {item.remarks}
                          </div>
                          <span className="font-mono text-xs text-slate-600">
                            {item.timestamp.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: New Student Request */}
      <Modal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        eyebrow="BMSCE 4-Stage Official Document Request"
        title="Apply for BMSCE Academic Document"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="doc-type-select" className="bms-label">
              Document Type
            </label>
            <select
              id="doc-type-select"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              className="bms-input"
            >
              {STANDARD_DOCUMENTS_BY_DEPARTMENT.map((group) => (
                <optgroup key={group.unit} label={`${group.unit} — ${group.unitTitle}`}>
                  {group.documents.map((docItem) => (
                    <option key={docItem.type} value={docItem.type}>
                      {docItem.type}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-600">
              Routing path: Assigned Proctor &rarr; {currentUser.department} HOD &rarr; Principal
              &rarr;{' '}
              <strong className="text-[#0F274A]">
                {routeDocumentToAdminUnit(docType)} Office
              </strong>
            </p>
          </div>

          <div>
            <span className="bms-label">Urgency</span>
            <div className="grid grid-cols-2 gap-2">
              {(['Standard', 'Urgent'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUrgency(u)}
                  className={`min-h-[40px] rounded-xl border py-2 text-xs font-semibold transition ${
                    urgency === u
                      ? 'border-[#0F274A] bg-[#0F274A] text-white'
                      : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                  }`}
                >
                  {u} Processing
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="doc-purpose" className="bms-label">
              Purpose &amp; Supporting Details
            </label>
            <textarea
              id="doc-purpose"
              required
              minLength={5}
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Specify scholarship agency, internship organization, university admission, or official requirement..."
              className="bms-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="bms-btn-primary"
            >
              {busyId === 'create' ? 'Submitting...' : 'Submit to Proctor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Official BMSCE Digital Certificate Modal */}
      <Modal
        open={Boolean(certificatePreview)}
        onClose={() => setCertificatePreview(null)}
        eyebrow="Verified Institutional Issuance"
        title={certificatePreview?.documentType ?? 'BMSCE Certificate'}
        maxWidthClass="max-w-2xl"
        headerVariant="light"
      >
        {certificatePreview && (
          <div className="border-4 border-double border-[#85580A]/60 bg-[#FFFDF8] p-6 sm:p-8">
            <div className="space-y-1.5">
              <img
                src={officialLogoUrl}
                alt="B.M.S. College of Engineering Official Crest"
                className="h-14 w-auto max-w-[300px] object-contain"
              />
              <div className="text-xs font-semibold text-[#85580A]">
                {BMSCE_INSTITUTION.addressLine}
              </div>
              <div className="text-xs text-slate-600">{BMSCE_INSTITUTION.affiliation}</div>
            </div>

            <div className="my-6 border-y border-[#E4DFD3] py-5 text-center">
              <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#85580A]">
                Official Digital Institutional Issuance
              </div>
              <h2 className="mt-1.5 font-editorial text-2xl font-bold text-[#0A1931]">
                {certificatePreview.documentType}
              </h2>
              <div className="mt-1 font-mono text-xs text-slate-600">
                Verification Code:{' '}
                <strong className="text-[#0A1931]">
                  {certificatePreview.issuedCertificateCode}
                </strong>{' '}
                · Ref: {certificatePreview.referenceNo}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-800">
              This is to certify that <strong>{certificatePreview.studentName}</strong>, bearing
              University Seat Number{' '}
              <strong className="font-mono">{certificatePreview.studentRollId}</strong>, enrolled in
              the Department of{' '}
              <strong>
                {getDepartmentName(certificatePreview.department, state.customDepartments)}
              </strong>{' '}
              ({certificatePreview.majorGroup}) at B.M.S. College of Engineering, Basavanagudi,
              Bengaluru, has received formal clearance through the Assigned Proctor, Head of
              Department, Principal, and the{' '}
              <strong>{certificatePreview.targetAdminUnit} Office</strong> for the purpose stated:{' '}
              <em>&ldquo;{certificatePreview.purpose}&rdquo;</em>.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E4DFD3] pt-4 text-center text-xs">
              <div>
                <div className="font-semibold text-[#0A1931]">Department HOD</div>
                <div className="font-medium text-emerald-800">Digitally Endorsed</div>
              </div>
              <div>
                <div className="font-semibold text-[#0A1931]">Principal, BMSCE</div>
                <div className="font-medium text-emerald-800">Digitally Authorized</div>
              </div>
              <div>
                <div className="font-semibold text-[#0A1931]">
                  {certificatePreview.targetAdminUnit} Office
                </div>
                <div className="font-medium text-emerald-800">Sealed &amp; Issued</div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="bms-btn-primary"
              >
                <Printer className="h-4 w-4 text-[#E4B64C]" />
                <span>Print Official Copy</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
