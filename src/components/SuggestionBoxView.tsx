import React, { useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Lightbulb,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { isStaffRole, mergeAcademicDepartments } from '../data/bmsceCatalog';
import { EmptyState } from './ui/CampusVisuals';
import { PageBanner } from './ui/Primitives';
import type {
  AnonymousSuggestion,
  CampusState,
  CampusUser,
  DepartmentCode,
  SuggestionCategory,
} from '../types/campus';

const SUGGESTION_CATEGORIES: SuggestionCategory[] = [
  'Academics & Curriculum',
  'Campus Facilities & Labs',
  'Library & Study Spaces',
  'Events, Clubs & Fests',
  'Student Welfare & Cafeteria',
  'Digital Portal & IT',
];

interface SuggestionBoxViewProps {
  currentUser: CampusUser;
  state: CampusState;
  onSubmitSuggestion: (payload: {
    category: SuggestionCategory;
    departmentScope: DepartmentCode | 'All Departments';
    title: string;
    message: string;
  }) => Promise<void>;
  onRespondSuggestion: (
    suggestionId: string,
    status: AnonymousSuggestion['status'],
    staffResponse: string
  ) => Promise<void>;
}

export function SuggestionBoxView({
  currentUser,
  state,
  onSubmitSuggestion,
  onRespondSuggestion,
}: SuggestionBoxViewProps) {
  const isStaff = isStaffRole(currentUser.role);

  const [category, setCategory] = useState<SuggestionCategory>('Academics & Curriculum');
  const [departmentScope, setDepartmentScope] = useState<DepartmentCode | 'All Departments'>(
    'All Departments'
  );
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [responseMap, setResponseMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || message.trim().length < 10) return;
    setSubmitting(true);
    try {
      await onSubmitSuggestion({
        category,
        departmentScope,
        title: title.trim(),
        message: message.trim(),
      });
      setTitle('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (
    suggestionId: string,
    nextStatus: AnonymousSuggestion['status']
  ) => {
    setBusyId(suggestionId);
    try {
      await onRespondSuggestion(suggestionId, nextStatus, responseMap[suggestionId] ?? '');
      setResponseMap((prev) => ({ ...prev, [suggestionId]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        variant="paper"
        eyebrow="100% Anonymous Campus Feedback"
        title="BMSCE Anonymous Suggestion Box"
        description="Share constructive ideas to improve academics, labs, library, fests, or campus life. Zero name, USN, email, or account identifier is stored with your entry."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="bms-card overflow-hidden rounded-2xl">
            <div className="bms-navy-panel px-6 py-5 text-white">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E4B64C]">
                <Lock className="h-4 w-4" />
                <span>Identity-Free Database Schema</span>
              </div>
              <h2 className="mt-1.5 font-editorial text-lg font-semibold text-white">
                Drop an Anonymous Suggestion
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                Firestore security rules actively block storing any student name, USN, email, or
                user ID on suggestion documents.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div>
                <label htmlFor="sug-cat" className="bms-label">
                  Category
                </label>
                <select
                  id="sug-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SuggestionCategory)}
                  className="bms-input"
                >
                  {SUGGESTION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sug-scope" className="bms-label">
                  Target Scope
                </label>
                <select
                  id="sug-scope"
                  value={departmentScope}
                  onChange={(e) =>
                    setDepartmentScope(e.target.value as DepartmentCode | 'All Departments')
                  }
                  className="bms-input"
                >
                  <option value="All Departments">All BMSCE Campus</option>
                  {mergeAcademicDepartments(state.customDepartments).map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sug-title" className="bms-label">
                  Suggestion Title
                </label>
                <input
                  id="sug-title"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Extended Central Library study hours during CIE exams"
                  className="bms-input"
                />
              </div>

              <div>
                <label htmlFor="sug-msg" className="bms-label">
                  Your Suggestion (Anonymous)
                </label>
                <textarea
                  id="sug-msg"
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your suggestion and how it would benefit BMSCE students or campus operations..."
                  className="bms-input"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bms-btn-primary w-full"
              >
                <Send className="h-4 w-4 text-[#E4B64C]" />
                <span>{submitting ? 'Submitting Anonymously...' : 'Submit Anonymously'}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[#0A1931]">
              Anonymous Entries ({state.suggestions.length})
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              <span>Sender Identities Never Recorded</span>
            </span>
          </div>

          {state.suggestions.length === 0 ? (
            <EmptyState
              icon={<Lightbulb className="h-6 w-6" />}
              title="No anonymous suggestions submitted yet"
              description="Be the first to share an anonymous idea for BMSCE academics, labs, library, or student welfare."
            />
          ) : (
            <div className="divide-y divide-[#EFECE3] overflow-hidden rounded-2xl border border-[#E4DFD3] bg-white">
              {state.suggestions.map((sug) => (
                <div key={sug.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#85580A]">{sug.category}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-600">{sug.departmentScope}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-bold capitalize ${
                        sug.status === 'implemented'
                          ? 'text-emerald-800'
                          : sug.status === 'reviewed'
                            ? 'text-[#85580A]'
                            : 'text-slate-700'
                      }`}
                    >
                      {sug.status === 'implemented' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {sug.status}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#0A1931]">
                    {sug.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{sug.message}</p>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <EyeOff className="h-3.5 w-3.5" />
                      Submitted Anonymously
                    </span>
                    <span className="font-mono">{sug.createdAt.slice(0, 10)}</span>
                  </div>

                  {sug.staffResponse && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs">
                      <div className="font-bold text-emerald-900">
                        BMSCE Official Response {sug.respondedBy ? `· ${sug.respondedBy}` : ''}
                      </div>
                      <p className="mt-1 text-sm text-[#0A1931]">{sug.staffResponse}</p>
                    </div>
                  )}

                  {isStaff && (
                    <div className="mt-4 flex flex-col gap-2 border-t border-[#EFECE3] pt-3 sm:flex-row">
                      <input
                        type="text"
                        value={responseMap[sug.id] ?? ''}
                        onChange={(e) =>
                          setResponseMap((prev) => ({ ...prev, [sug.id]: e.target.value }))
                        }
                        placeholder="Post official institutional response to this anonymous suggestion..."
                        className="bms-input flex-1 text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === sug.id}
                          onClick={() => handleRespond(sug.id, 'reviewed')}
                          className="bms-btn-secondary whitespace-nowrap"
                        >
                          Mark Reviewed
                        </button>
                        <button
                          type="button"
                          disabled={busyId === sug.id}
                          onClick={() => handleRespond(sug.id, 'implemented')}
                          className="bms-btn-primary whitespace-nowrap"
                        >
                          Implemented
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
