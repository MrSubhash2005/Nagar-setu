import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, FileUp, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { CaptchaWidget } from '../components/CaptchaWidget';
import { EmailNoticeBanner } from '../components/EmailNoticeBanner';
import { api, extractErrorMessage } from '../lib/api';

interface DistrictOpt {
  id: string;
  code: string;
  nameEn: string;
  nameHi: string;
}

interface DeptOpt {
  id: string;
  code: string;
  nameEn: string;
}

export const AuthorityRequestAccessPage: React.FC = () => {
  const { toast } = useToast();
  const [districts, setDistricts] = useState<DistrictOpt[]>([]);
  const [departments, setDepartments] = useState<DeptOpt[]>([]);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    intendedEmail: '',
    fullName: '',
    mobile: '',
    designation: '',
    employeeCode: '',
    districtId: '',
    departmentId: '',
    requestedRoleName: 'AUTHORITY',
    officeAddress: '',
    remarks: '',
  });

  useEffect(() => {
    api.get('/districts').then((r) => {
      const list = r.data?.data || [];
      setDistricts(list);
      if (list.length > 0) setForm((f) => ({ ...f, districtId: f.districtId || list[0].id }));
    });
  }, []);

  useEffect(() => {
    if (!form.districtId) return;
    let active = true;
    setDepartments([]);
    api.get(`/departments?districtId=${form.districtId}`).then((r) => {
      if (!active) return;
      const list = r.data?.data || [];
      setDepartments(list);
      setForm((f) => ({ ...f, departmentId: list[0]?.id || '' }));
    });
    return () => {
      active = false;
    };
  }, [form.districtId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v) fd.append(k, v);
      });
      fd.append('captchaToken', captchaToken);
      if (docFile) fd.append('supportingDoc', docFile);

      const resp = await api.post('/authority-requests', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSubmittedRef(resp.data?.data?.id || 'RECORDED');
      toast('success', 'Verification Request Submitted', 'Awaiting Super Admin / District Admin review.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to submit verification request.'));
      setCaptchaRefresh((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="civic-card p-6 sm:p-8 space-y-5 border-t-4 border-t-[var(--civic-primary)]">
        <div className="flex items-center gap-3">
          <img src="/assets/nagar-setu-logo.png" alt="NAGAR SETU" className="h-12 w-auto object-contain" />
          <div>
            <h1 className="text-xl font-extrabold text-[var(--civic-navy)]">
              Authority Access Verification Request
            </h1>
            <p className="text-xs opacity-75">
              Officials cannot auto-register. Requests go to Admin → Authority Verification before activation.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {submittedRef ? (
          <div className="p-6 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
              <span>Verification Request Recorded (Pending Admin Review)</span>
            </div>
            <p className="text-xs opacity-85 leading-relaxed">
              Reference ID: <strong className="font-mono">{submittedRef}</strong>. Once an authorized Administrator verifies your identity and assigns your jurisdiction, your single-use expiring link will let you set your own password.
            </p>
            <EmailNoticeBanner variant="compact" />
            <Link to="/authority/login" className="inline-block px-4 py-2 rounded-lg btn-civic-primary text-xs">
              Back to Authority Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">District Jurisdiction *</label>
                <select
                  value={form.districtId}
                  onChange={(e) => {
                    setDepartments([]);
                    setForm((f) => ({ ...f, districtId: e.target.value, departmentId: '' }));
                  }}
                  className="civic-input text-xs"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>{d.nameEn} ({d.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Department *</label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm((f) => ({ ...f, departmentId: e.target.value }))}
                  className="civic-input text-xs"
                >
                  {departments.map((dp) => (
                    <option key={dp.id} value={dp.id}>{dp.nameEn}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="civic-input text-xs"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Official Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.intendedEmail}
                  onChange={(e) => setForm((f) => ({ ...f, intendedEmail: e.target.value }))}
                  placeholder="officer@nic.in or @gov.in"
                  className="civic-input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                  placeholder="98XXXXXXXX"
                  className="civic-input text-xs"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={form.designation}
                  onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                  placeholder="Executive Engineer / SDM"
                  className="civic-input text-xs"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Employee / Service ID *</label>
                <input
                  type="text"
                  required
                  value={form.employeeCode}
                  onChange={(e) => setForm((f) => ({ ...f, employeeCode: e.target.value }))}
                  className="civic-input text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Office Address &amp; Verification Notes</label>
              <input
                type="text"
                value={form.officeAddress}
                onChange={(e) => setForm((f) => ({ ...f, officeAddress: e.target.value }))}
                placeholder="Official office building, room, district"
                className="civic-input text-xs"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 flex items-center gap-1.5">
                <FileUp className="w-3.5 h-3.5 text-[var(--civic-primary)]" />
                <span>Supporting Verification Order / Office ID (Optional PDF/Image, max 5MB)</span>
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="civic-input text-xs"
              />
            </div>

            <CaptchaWidget onTokenChange={setCaptchaToken} refreshSignal={captchaRefresh} />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl btn-civic-primary text-sm disabled:opacity-60"
            >
              {submitting ? 'Submitting Verification...' : 'Submit Authority Verification Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const AuthorityActivatePage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { toast } = useToast();

  const [info, setInfo] = useState<any>(null);
  const [invalidMsg, setInvalidMsg] = useState('');
  const [done, setDone] = useState(false);
  const [intendedEmail, setIntendedEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setInvalidMsg('No activation token supplied in URL.');
      return;
    }
    api
      .get(`/authority-requests/activate/${encodeURIComponent(token)}`)
      .then((r) => setInfo(r.data?.data))
      .catch((err) => setInvalidMsg(extractErrorMessage(err, 'Activation link is invalid or expired.')));
  }, [token]);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/authority-requests/activate', {
        token,
        intendedEmail,
        password,
        confirmPassword,
      });
      setDone(true);
      toast('success', 'Account Activated', 'You may now sign in with your email and new password.');
    } catch (err) {
      toast('error', 'Activation Failed', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="civic-card p-6 sm:p-8 space-y-5 border-t-4 border-t-[var(--civic-primary)]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-[var(--civic-primary)]/15 text-[var(--civic-primary)]">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[var(--civic-navy)]">Authority Account Activation</h1>
            <p className="text-xs opacity-75">Single-use expiring password setup link</p>
          </div>
        </div>

        {invalidMsg && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-xs text-red-700">
            {invalidMsg}
          </div>
        )}

        {done ? (
          <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 space-y-3 text-xs">
            <div className="font-bold text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Authority Account Activated Successfully!
            </div>
            <p>Your single-use activation link has been permanently retired. Sign in to access your district queue:</p>
            <EmailNoticeBanner variant="compact" />
            <Link to="/authority/login" className="inline-block px-4 py-2 rounded-lg btn-civic-primary text-xs">
              Proceed to Authority Login
            </Link>
          </div>
        ) : (
          info && (
            <form onSubmit={handleActivate} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)] space-y-1">
                <div><strong>Assigned District:</strong> {info.district?.nameEn} ({info.district?.code})</div>
                <div><strong>Assigned Department:</strong> {info.department?.nameEn}</div>
                <div><strong>Role:</strong> {info.roleName}</div>
                <div><strong>Link Expires:</strong> {new Date(info.expiresAt).toLocaleString()}</div>
              </div>

              <div>
                <label className="block font-bold mb-1">Confirm Approved Official Email *</label>
                <input
                  type="email"
                  required
                  value={intendedEmail}
                  onChange={(e) => setIntendedEmail(e.target.value)}
                  placeholder={info.intendedEmail}
                  className="civic-input text-xs"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Create Strong Password * (8+ chars, Upper, Lower, Digit)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="civic-input text-xs"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Confirm Password *</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="civic-input text-xs"
                />
              </div>

              <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl btn-civic-primary text-sm">
                <UserCheck className="w-4 h-4 inline mr-1.5" />
                {submitting ? 'Activating Account...' : 'Set Password & Activate Account'}
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
};
