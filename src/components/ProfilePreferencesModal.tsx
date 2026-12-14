import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { Modal } from './ui/Modal';
import { getDepartmentName, ROLE_META, WEBSITE_MANAGER_EMAIL } from '../data/bmsceCatalog';
import type { CampusUser, CustomCampusDepartment } from '../types/campus';

interface ProfilePreferencesModalProps {
  currentUser: CampusUser;
  customDepartments?: CustomCampusDepartment[];
  saving: boolean;
  onSavePreferences: (skills: string[], interests: string[], dateOfBirth?: string) => Promise<void>;
  onClose: () => void;
}

export function ProfilePreferencesModal({
  currentUser,
  customDepartments = [],
  saving,
  onSavePreferences,
  onClose,
}: ProfilePreferencesModalProps) {
  const [skillsText, setSkillsText] = useState(currentUser.skills.join(', '));
  const [interestsText, setInterestsText] = useState(currentUser.interests.join(', '));
  const [dob, setDob] = useState(currentUser.dateOfBirth ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 16);
    const interests = interestsText
      .split(',')
      .map((i) => i.trim())
      .filter(Boolean)
      .slice(0, 16);
    await onSavePreferences(skills, interests, dob || undefined);
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="BMSCE Verified Institutional Identity"
      title="My Profile & Preferences"
      subtitle={`${currentUser.name} · ${currentUser.rollOrStaffId}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        <div className="rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE3] pb-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0F274A]">
              <Lock className="h-3.5 w-3.5 text-[#85580A]" />
              <span>Manager-Assigned &amp; Google-Synced Record</span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified</span>
            </span>
          </div>

          <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-600">Full Name (Google Account)</dt>
              <dd className="mt-0.5 font-semibold text-[#0A1931]">{currentUser.name}</dd>
            </div>
            <div>
              <dt className="text-slate-600">USN / Staff ID</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#0A1931]">
                {currentUser.rollOrStaffId}
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">Assigned Role</dt>
              <dd className="mt-0.5 font-semibold text-[#0F274A]">
                {ROLE_META[currentUser.role].label}
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">Official Designation</dt>
              <dd className="mt-0.5 font-semibold text-[#0A1931]">{currentUser.designation}</dd>
            </div>
            <div>
              <dt className="text-slate-600">
                {currentUser.role === 'student' ? 'Branch' : 'Department'}
              </dt>
              <dd className="mt-0.5 font-semibold text-[#0A1931]">
                {getDepartmentName(currentUser.department, customDepartments)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">
                {currentUser.role === 'admin'
                  ? 'Administrative Department'
                  : currentUser.role === 'student'
                    ? 'Batch & Section'
                    : 'Major Group'}
              </dt>
              <dd className="mt-0.5 font-semibold text-[#0A1931]">
                {currentUser.role === 'admin' && currentUser.adminUnit
                  ? `${currentUser.adminUnit} Department`
                  : currentUser.role === 'student'
                    ? `${currentUser.passingYear ? `Class of ${currentUser.passingYear} · ` : ''}Sem ${currentUser.semester ?? 5}${currentUser.section ? ` · Sec ${currentUser.section}` : ''}`
                    : currentUser.majorGroup}
              </dd>
            </div>
          </dl>

          <p className="mt-3 border-t border-[#EFECE3] pt-2.5 text-xs text-slate-600">
            Branch, passing year, section, role, and department changes are governed exclusively by
            the BMSCE Website Manager ({WEBSITE_MANAGER_EMAIL}).
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="pref-dob" className="bms-label">
              Date of Birth (Synced / Confirmed)
            </label>
            <input
              id="pref-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="bms-input font-mono"
            />
          </div>

          <div>
            <label htmlFor="pref-skills" className="bms-label">
              Technical &amp; Academic Skills (comma-separated)
            </label>
            <input
              id="pref-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Python, Embedded C, VLSI, React, CAD"
              className="bms-input"
            />
          </div>

          <div>
            <label htmlFor="pref-interests" className="bms-label">
              Campus &amp; Fest Interests (for Smart Event Recommendations)
            </label>
            <input
              id="pref-interests"
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="Phase Shift, Robotics, Utsav Music, Hackathons"
              className="bms-input"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[#EFECE3] pt-4">
          <button type="button" onClick={onClose} className="bms-btn-secondary">
            Close
          </button>
          <button type="submit" disabled={saving} className="bms-btn-primary">
            <CheckCircle2 className="h-4 w-4 text-[#E4B64C]" />
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
