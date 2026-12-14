import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LifeBuoy,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { isStaffRole } from '../data/bmsceCatalog';
import { EmptyState } from './ui/CampusVisuals';
import { Modal } from './ui/Modal';
import { PageBanner, SegmentedTabs } from './ui/Primitives';
import type {
  CampusIssue,
  CampusState,
  CampusUser,
  IssueCategory,
  IssueStatus,
} from '../types/campus';

const ISSUE_CATEGORIES: IssueCategory[] = [
  'Academic & Timetable',
  'Attendance / Marks Discrepancy',
  'Campus Infrastructure & Labs',
  'Library & Resources',
  'Hostel & Facilities',
  'IT & Portal Support',
  'Administrative / Fee Desk',
];

interface IssuesViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onCreateIssue: (payload: {
    category: IssueCategory;
    priority: 'Normal' | 'Urgent';
    subject: string;
    description: string;
  }) => Promise<void>;
  onUpdateIssue: (
    issueId: string,
    status: IssueStatus,
    staffResponse: string
  ) => Promise<void>;
}

export function IssuesView({
  currentUser,
  state,
  onCreateIssue,
  onUpdateIssue,
}: IssuesViewProps) {
  const isStaff = isStaffRole(currentUser.role);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all');

  const [category, setCategory] = useState<IssueCategory>('Academic & Timetable');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [responseMap, setResponseMap] = useState<Record<string, string>>({});

  const visibleIssues: CampusIssue[] = useMemo(() => {
    const base = isStaff
      ? state.issues
      : state.issues.filter((i) => i.studentId === currentUser.id);
    if (statusFilter === 'all') return base;
    return base.filter((i) => i.status === statusFilter);
  }, [state.issues, isStaff, currentUser.id, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || description.trim().length < 10) return;
    setBusyId('create');
    try {
      await onCreateIssue({
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setPriority('Normal');
      setShowModal(false);
    } finally {
      setBusyId(null);
    }
  };

  const handleStaffUpdate = async (issueId: string, nextStatus: IssueStatus) => {
    setBusyId(issueId);
    try {
      await onUpdateIssue(issueId, nextStatus, responseMap[issueId] ?? '');
      setResponseMap((prev) => ({ ...prev, [issueId]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="BMSCE Student Support & Grievance Desk"
        title={isStaff ? 'Student Raised Issues Queue' : 'Raise an Issue'}
        description={
          isStaff
            ? 'Review student-reported academic, attendance, lab, library, hostel, or IT issues and post official resolutions.'
            : 'Report an academic, attendance, lab, library, hostel, or IT concern directly to BMSCE staff with live ticket tracking.'
        }
        actions={
          !isStaff ? (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="bms-btn-primary"
            >
              <MessageSquarePlus className="h-4 w-4 text-[#E4B64C]" />
              <span>Raise New Issue</span>
            </button>
          ) : undefined
        }
      />

      <SegmentedTabs<IssueStatus | 'all'>
        ariaLabel="Filter issues by status"
        value={statusFilter}
        onChange={setStatusFilter}
        items={[
          { id: 'all', label: 'All Tickets' },
          { id: 'open', label: 'Open' },
          { id: 'in_review', label: 'In Review' },
          { id: 'resolved', label: 'Resolved' },
        ]}
      />

      {visibleIssues.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="h-6 w-6" />}
          title="No issues found in this view"
          description={
            isStaff
              ? 'Student support tickets submitted across BMSCE will appear here for staff action.'
              : 'Need help with attendance discrepancies, lab facilities, library records, or campus services? Click "Raise New Issue" to open a tracked ticket.'
          }
          action={
            !isStaff ? (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="bms-btn-primary"
              >
                <MessageSquarePlus className="h-4 w-4 text-[#E4B64C]" />
                <span>Raise Your First Issue</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="divide-y divide-[#EFECE3] overflow-hidden rounded-2xl border border-[#E4DFD3] bg-white">
          {visibleIssues.map((issue) => (
            <div key={issue.id} className="p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-[#0F274A]">{issue.ticketNo}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-[#85580A]">{issue.category}</span>
                    {issue.priority === 'Urgent' && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="font-bold text-red-700">URGENT</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0A1931]">
                    {issue.subject}
                  </h3>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Raised by <strong className="text-[#0A1931]">{issue.studentName}</strong> (
                    <span className="font-mono">{issue.studentUsn}</span> · {issue.department}
                    {issue.section ? ` Sec ${issue.section}` : ''}) ·{' '}
                    {issue.createdAt.slice(0, 10)}
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-bold capitalize ${
                    issue.status === 'resolved'
                      ? 'text-emerald-800'
                      : issue.status === 'in_review'
                        ? 'text-[#85580A]'
                        : 'text-red-700'
                  }`}
                >
                  {issue.status === 'resolved' ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : issue.status === 'in_review' ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  <span>{issue.status.replace('_', ' ')}</span>
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-700">{issue.description}</p>

              {issue.staffResponse && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs">
                  <div className="font-bold text-emerald-900">
                    Official Staff Response {issue.resolvedBy ? `· ${issue.resolvedBy}` : ''}
                  </div>
                  <p className="mt-1 text-sm text-[#0A1931]">{issue.staffResponse}</p>
                </div>
              )}

              {isStaff && issue.status !== 'resolved' && (
                <div className="mt-4 flex flex-col gap-2.5 border-t border-[#EFECE3] pt-4 sm:flex-row">
                  <input
                    type="text"
                    value={responseMap[issue.id] ?? ''}
                    onChange={(e) =>
                      setResponseMap((prev) => ({ ...prev, [issue.id]: e.target.value }))
                    }
                    placeholder="Write official action taken or resolution response..."
                    className="bms-input flex-1 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    {issue.status === 'open' && (
                      <button
                        type="button"
                        disabled={busyId === issue.id}
                        onClick={() => handleStaffUpdate(issue.id, 'in_review')}
                        className="bms-btn-secondary whitespace-nowrap"
                      >
                        Mark In Review
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === issue.id}
                      onClick={() => handleStaffUpdate(issue.id, 'resolved')}
                      className="bms-btn-primary whitespace-nowrap"
                    >
                      Resolve Ticket
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        eyebrow="BMSCE Help & Grievance Ticket"
        title="Raise an Issue"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="issue-category" className="bms-label">
                Concerned Category
              </label>
              <select
                id="issue-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IssueCategory)}
                className="bms-input"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="bms-label">Priority</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Normal', 'Urgent'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`min-h-[40px] rounded-xl border py-2 text-xs font-semibold transition ${
                      priority === p
                        ? p === 'Urgent'
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-[#0F274A] bg-[#0F274A] text-white'
                        : 'border-[#D5CEBE] bg-white text-slate-700 hover:border-[#0F274A]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="issue-subject" className="bms-label">
              Issue Subject
            </label>
            <input
              id="issue-subject"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Lab workstation network outage in PJB-404 / Attendance entry correction"
              className="bms-input"
            />
          </div>

          <div>
            <label htmlFor="issue-description" className="bms-label">
              Detailed Description
            </label>
            <textarea
              id="issue-description"
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include dates, course code, room number, or exact details so BMSCE staff can resolve this swiftly..."
              className="bms-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="bms-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="bms-btn-primary"
            >
              <Send className="h-3.5 w-3.5 text-[#E4B64C]" />
              <span>{busyId === 'create' ? 'Submitting...' : 'Submit Ticket'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
