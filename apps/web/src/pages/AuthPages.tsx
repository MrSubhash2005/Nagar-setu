import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Shield, UserCheck, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { CaptchaWidget } from '../components/CaptchaWidget';
import { CONFIRMATION_NOTICE_EN, CONFIRMATION_NOTICE_HI, EmailNoticeBanner } from '../components/EmailNoticeBanner';

interface DistrictOpt {
  id: string;
  code: string;
  nameEn: string;
  nameHi: string;
}

export const LoginPage: React.FC<{ adminMode?: boolean; authorityMode?: boolean }> = ({
  adminMode = false,
  authorityMode = false,
}) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = adminMode ? '/auth/admin/login' : authorityMode ? '/auth/authority/login' : '/auth/login';
      const resp = await api.post(endpoint, {
        identifier,
        password,
        rememberMe,
        captchaToken,
      });
      await refreshUser();
      const role = resp.data?.data?.user?.primaryRole;
      toast('success', isHi ? 'लॉगिन सफल' : 'Login Successful');
      if (role === 'SUPER_ADMIN' || role === 'DISTRICT_ADMIN') {
        navigate('/admin/dashboard');
      } else if (role === 'AUTHORITY') {
        navigate('/authority/dashboard');
      } else {
        navigate('/citizen/dashboard');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Login failed.'));
      setCaptchaRefresh((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="flex justify-center mb-4">
        <img src="/assets/nagar-setu-logo.png" alt="NAGAR SETU" className="h-16 w-auto object-contain" />
      </div>
      <div className={`civic-card p-6 sm:p-8 ${adminMode ? 'border-t-4 border-t-[var(--civic-primary)]' : authorityMode ? 'border-t-4 border-t-[var(--civic-teal)]' : ''}`}>
        <div className="flex items-center gap-3 mb-5">
          <div className={`p-3 rounded-xl ${adminMode ? 'bg-[var(--civic-primary)] text-white' : authorityMode ? 'bg-[var(--civic-teal)] text-white' : 'bg-[var(--civic-primary)]/15 text-[var(--civic-primary)]'}`}>
            {adminMode ? <Shield className="w-6 h-6" /> : authorityMode ? <UserCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div>
            <h1 className="text-xl font-extrabold">
              {adminMode
                ? t('auth.adminLoginTitle')
                : authorityMode
                ? isHi
                  ? 'अधिकारी पोर्टल लॉगिन'
                  : 'Authority Portal Login'
                : t('auth.loginTitle')}
            </h1>
            <p className="text-xs opacity-70">
              {adminMode
                ? isHi
                  ? 'प्रशासकों के लिए पृथक सुरक्षित प्रवेश द्वार'
                  : 'Dedicated secured gateway for Super & District Administrators'
                : authorityMode
                ? isHi
                  ? 'सत्यापित और एडमिन-स्वीकृत विभागीय अधिकारियों के लिए लॉगिन'
                  : 'For Admin-approved & activated District/Department Authorities'
                : isHi
                ? 'नागरिक व अधिकृत विभाग अधिकारी लॉगिन'
                : 'Sign in with your registered NAGAR SETU account'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">
              {adminMode
                ? t('auth.email')
                : authorityMode
                ? isHi
                  ? 'पंजीकृत आधिकारिक ईमेल'
                  : 'Registered Official Email'
                : t('auth.emailOrMobile')}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="civic-input"
              placeholder={adminMode ? 'admin@nagarsetu.in' : authorityMode ? 'officer@district.gov.in' : 'email@example.com or 98XXXXXXXX'}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">{t('auth.password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="civic-input"
            />
          </div>

          {!adminMode && (
            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>{t('auth.rememberMe')}</span>
              </label>
              <Link to="/forgot-password" className="text-[var(--civic-navy)] font-bold hover:underline">
                {t('auth.forgotPassword')}
              </Link>
            </div>
          )}

          <CaptchaWidget onTokenChange={setCaptchaToken} refreshSignal={captchaRefresh} />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl btn-civic-primary text-sm disabled:opacity-60"
          >
            {submitting ? (isHi ? 'प्रतीक्षा करें...' : 'Signing in...') : t('auth.submitLogin')}
          </button>
        </form>

        {!adminMode && (
          <div className="mt-5 pt-4 border-t border-[var(--civic-border)] text-center space-y-2 text-xs">
            {!authorityMode ? (
              <>
                <div>
                  {isHi ? 'नया खाता बनाना है?' : 'New citizen?'}{' '}
                  <Link to="/register" className="font-bold text-[var(--civic-primary)] hover:underline">
                    {t('nav.register')}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <Link to="/authority/login" className="font-bold text-[var(--civic-teal)] hover:underline">
                    {isHi ? 'अधिकारी पोर्टल लॉगिन →' : 'Department Official Login →'}
                  </Link>
                  <span>·</span>
                  <Link to="/authority/request-access" className="font-bold text-[var(--civic-primary)] hover:underline">
                    {isHi ? 'अधिकारी पहुँच अनुरोध' : 'Request Authority Access'}
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="opacity-75 text-[11px]">{t('auth.noPublicAuthority')}</div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link to="/authority/request-access" className="font-bold text-[var(--civic-teal)] hover:underline">
                    {isHi ? 'अधिकारी पहुँच सत्यापन का अनुरोध करें →' : 'Request Authority Verification →'}
                  </Link>
                  <span>·</span>
                  <Link to="/login" className="font-bold text-[var(--civic-primary)] hover:underline">
                    {isHi ? 'नागरिक लॉगिन' : 'Citizen Login'}
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { toast } = useToast();
  const navigate = useNavigate();

  const [districts, setDistricts] = useState<DistrictOpt[]>([]);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    districtId: '',
    preferredLanguage: isHi ? 'hi' : 'en',
    address: '',
  });
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [error, setError] = useState('');
  const [devVerifyInfo, setDevVerifyInfo] = useState<{ token: string; url: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/districts').then((r) => {
      const list = r.data?.data || [];
      setDistricts(list);
      if (list.length > 0) setForm((f) => ({ ...f, districtId: f.districtId || list[0].id }));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const resp = await api.post('/auth/register', { ...form, captchaToken });
      const data = resp.data?.data;
      toast(
        'success',
        isHi ? 'पंजीकरण सफल' : 'Registered Successfully',
        isHi ? CONFIRMATION_NOTICE_HI : CONFIRMATION_NOTICE_EN
      );
      if (data?.devVerificationToken) {
        setDevVerifyInfo({ token: data.devVerificationToken, url: data.devVerificationUrl });
      } else {
        navigate('/login');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
      setCaptchaRefresh((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="flex justify-center mb-4">
        <img src="/assets/nagar-setu-logo.png" alt="NAGAR SETU" className="h-16 w-auto object-contain" />
      </div>
      <div className="civic-card p-6 sm:p-8 space-y-5 border-t-4 border-t-[var(--civic-primary)]">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-[var(--civic-teal)]/15 text-[var(--civic-teal)]">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">{t('auth.registerTitle')}</h1>
            <p className="text-xs opacity-70">{t('auth.noPublicAuthority')}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {devVerifyInfo ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 space-y-3 text-xs">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">
              {isHi ? 'खाता सफलतापूर्वक बन गया!' : 'Account Created Successfully!'}
            </div>
            <EmailNoticeBanner variant="compact" />
            <p className="opacity-80">
              {isHi
                ? 'लॉगिन जारी रखने के लिए नीचे दिए बटन से अपना खाता सत्यापित करें:'
                : 'Click below to complete email ownership verification and continue to login:'}
            </p>
            <button
              type="button"
              onClick={() => navigate(`/verify-email?token=${devVerifyInfo.token}`)}
              className="px-4 py-2 rounded-lg bg-[#15803D] text-white font-bold"
            >
              Verify Email Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.fullName')} *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="civic-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.mobile')} *</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                  placeholder="9876543210"
                  className="civic-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.email')} *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="civic-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.district')} *</label>
                <select
                  value={form.districtId}
                  onChange={(e) => setForm((f) => ({ ...f, districtId: e.target.value }))}
                  className="civic-input"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {isHi ? `${d.nameHi} (${d.code})` : `${d.nameEn} (${d.code})`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.language')}</label>
                <select
                  value={form.preferredLanguage}
                  onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value }))}
                  className="civic-input"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.password')} *</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Min 8 chars, Aa1"
                  className="civic-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t('auth.confirmPassword')} *</label>
                <input
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  className="civic-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.address')}</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="civic-input"
              />
            </div>

            <CaptchaWidget onTokenChange={setCaptchaToken} refreshSignal={captchaRefresh} />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl btn-civic-primary disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : t('auth.submitRegister')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setStatus('err');
      setMsg('Verification token missing.');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then((r) => {
        setStatus('ok');
        setMsg(r.data?.message || 'Email verified successfully!');
      })
      .catch((err) => {
        setStatus('err');
        setMsg(extractErrorMessage(err, 'Verification failed.'));
      });
  }, [params]);

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="civic-card p-8 text-center space-y-4">
        <h1 className="text-xl font-extrabold">Email Verification</h1>
        <p className={`text-sm ${status === 'err' ? 'text-red-600' : 'text-emerald-700'}`}>
          {status === 'loading' ? 'Verifying email ownership...' : msg}
        </p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-full btn-civic-primary">
          Go to Login
        </Link>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [msg, setMsg] = useState('');
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await api.post('/auth/forgot-password', { email, captchaToken });
      setMsg(resp.data?.message || 'Reset link issued.');
      if (resp.data?.data?.devResetToken) setDevToken(resp.data.data.devResetToken);
    } catch (err) {
      setMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="civic-card p-8 space-y-4">
        <h1 className="text-xl font-extrabold">Forgot Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered email address"
            className="civic-input"
          />
          <CaptchaWidget onTokenChange={setCaptchaToken} />
          <button type="submit" className="w-full py-2.5 rounded-xl btn-civic-primary">
            Request Password Reset
          </button>
        </form>
        {msg && (
          <div className="space-y-2">
            <EmailNoticeBanner variant="compact" />
            <p className="text-xs opacity-80">{msg}</p>
          </div>
        )}
        {devToken && (
          <Link
            to={`/reset-password?token=${devToken}`}
            className="block text-center py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold"
          >
            Open Reset Link
          </Link>
        )}
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await api.post('/auth/reset-password', {
        token: params.get('token') || '',
        newPassword,
      });
      setMsg(resp.data?.message || 'Password updated.');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="civic-card p-8 space-y-4">
        <h1 className="text-xl font-extrabold">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New strong password (min 8 chars, Aa1)"
            className="civic-input"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl btn-civic-primary">
            Reset Password
          </button>
        </form>
        {msg && <p className="text-xs opacity-80">{msg}</p>}
      </div>
    </div>
  );
};

export const AuthorityAcceptInvitePage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { toast } = useToast();

  const [inviteInfo, setInviteInfo] = useState<any>(null);
  const [invalidReason, setInvalidReason] = useState('');
  const [submittedDone, setSubmittedDone] = useState(false);
  const [form, setForm] = useState({
    intendedEmail: '',
    fullName: '',
    mobile: '',
    password: '',
    designation: '',
    employeeCode: '',
    officeAddress: '',
  });

  useEffect(() => {
    if (!token) {
      setInvalidReason('No invitation token provided.');
      return;
    }
    api
      .get(`/invitations/validate/${encodeURIComponent(token)}`)
      .then((r) => setInviteInfo(r.data?.data))
      .catch((err) => setInvalidReason(extractErrorMessage(err, 'Invalid or expired invitation.')));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/invitations/redeem', { token, ...form });
      setSubmittedDone(true);
      toast('success', 'Authority registration submitted', 'Awaiting administrator approval.');
    } catch (err) {
      toast('error', 'Error', extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="civic-card p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-[var(--civic-primary)] text-white">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Authority Onboarding (Single-Use Invite)</h1>
            <p className="text-xs opacity-70">District &amp; Department-bound official verification</p>
          </div>
        </div>

        {invalidReason && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-sm text-red-700">
            {invalidReason}
          </div>
        )}

        {submittedDone ? (
          <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 space-y-2 text-sm">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Registration Recorded</div>
            <p className="text-xs opacity-80">
              Your official details have been submitted for Admin approval. Dashboard access is enabled only after an administrator verifies and approves your account.
            </p>
            <EmailNoticeBanner variant="compact" />
            <Link to="/login" className="inline-block mt-2 px-4 py-2 rounded-lg btn-civic-primary !text-xs">
              Return to Login
            </Link>
          </div>
        ) : (
          inviteInfo && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)] text-xs space-y-1">
                <div><strong>District:</strong> {inviteInfo.district.nameEn} ({inviteInfo.district.code})</div>
                <div><strong>Department:</strong> {inviteInfo.department.nameEn}</div>
                <div><strong>Role:</strong> {inviteInfo.roleName}</div>
                <div><strong>Expires:</strong> {new Date(inviteInfo.expiresAt).toLocaleString()}</div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Confirm Intended Official Email *</label>
                <input
                  type="email"
                  required
                  value={form.intendedEmail}
                  onChange={(e) => setForm((f) => ({ ...f, intendedEmail: e.target.value }))}
                  placeholder={inviteInfo.intendedEmail}
                  className="civic-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Mobile *</label>
                  <input
                    type="tel"
                    required
                    value={form.mobile}
                    onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                    className="civic-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Official Designation *</label>
                  <input
                    type="text"
                    required
                    value={form.designation}
                    onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                    className="civic-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Employee / Service Code *</label>
                  <input
                    type="text"
                    required
                    value={form.employeeCode}
                    onChange={(e) => setForm((f) => ({ ...f, employeeCode: e.target.value }))}
                    className="civic-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Office Address</label>
                <input
                  type="text"
                  value={form.officeAddress}
                  onChange={(e) => setForm((f) => ({ ...f, officeAddress: e.target.value }))}
                  className="civic-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Set Strong Password *</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  className="civic-input"
                />
              </div>

              <button type="submit" className="w-full py-3 rounded-xl btn-civic-primary">
                Submit Authority Verification
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
};
