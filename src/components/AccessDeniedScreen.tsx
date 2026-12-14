import { LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { BmsceCrest } from './BmsceCrest';
import { BMSCE_INSTITUTION, WEBSITE_MANAGER_EMAIL } from '../data/bmsceCatalog';

interface AccessDeniedScreenProps {
  email: string;
  reason: 'not_provisioned' | 'revoked' | 'unverified_email';
  rechecking: boolean;
  onRecheck: () => void;
  onSignOut: () => void;
}

export function AccessDeniedScreen({
  email,
  reason,
  rechecking,
  onRecheck,
  onSignOut,
}: AccessDeniedScreenProps) {
  const headline =
    reason === 'revoked'
      ? 'Portal Access Has Been Revoked'
      : reason === 'unverified_email'
        ? 'Verified Email Account Required'
        : 'Account Not Authorized in BMSCE Registry';

  const explanation =
    reason === 'revoked'
      ? 'Your account exists in the B.M.S. College of Engineering database, but access is currently suspended by the Website Manager.'
      : reason === 'unverified_email'
        ? 'Please sign in using a verified Google account provisioned by the B.M.S. College of Engineering Website Manager.'
        : 'Access to the B.M.S. College of Engineering digital portal is strictly restricted to accounts pre-authorized by the Website Manager based on institutional role and designation.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A1931] p-4 sm:p-6">
      <div className="bms-card w-full max-w-lg overflow-hidden rounded-2xl">
        <div className="bms-navy-panel flex items-center gap-3.5 px-6 py-5 text-white">
          <BmsceCrest size={42} variant="gold-on-dark" />
          <div>
            <div className="font-editorial text-lg font-semibold text-white">
              {BMSCE_INSTITUTION.fullName}
            </div>
            <div className="text-xs text-[#E4B64C]">{BMSCE_INSTITUTION.locationShort}</div>
          </div>
        </div>

        <div className="p-6 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <h1 className="mt-4 font-editorial text-2xl font-semibold text-[#0A1931]">{headline}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{explanation}</p>

          <dl className="mt-5 divide-y divide-[#EFECE3] rounded-xl border border-[#E4DFD3] bg-[#FAF9F5] px-4 text-left text-xs">
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-slate-600">Signed-in Google Account</dt>
              <dd className="truncate font-mono font-bold text-[#0A1931]">{email || 'Unknown'}</dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-slate-600">Access Status</dt>
              <dd className="font-mono font-bold uppercase text-red-700">
                {reason === 'revoked' ? 'Denied · Revoked' : 'Denied · Not Registered'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-semibold text-slate-600">Website Manager Contact</dt>
              <dd className="font-mono font-medium text-[#0F274A]">{WEBSITE_MANAGER_EMAIL}</dd>
            </div>
          </dl>

          <p className="mt-4 text-xs text-slate-600">
            Contact the BMSCE Website Manager with your official email, USN/Staff ID, department,
            and designation to request access.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              disabled={rechecking}
              onClick={onRecheck}
              className="bms-btn-primary"
            >
              <RefreshCw className={`h-4 w-4 text-[#E4B64C] ${rechecking ? 'animate-spin' : ''}`} />
              <span>{rechecking ? 'Checking Registry...' : 'Re-check Access'}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="bms-btn-secondary"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
