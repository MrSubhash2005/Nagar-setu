import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Copy, Eye, FileText, Mail, PauseCircle, RefreshCw, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { api, extractErrorMessage } from '../../lib/api';
import { EmailNoticeBanner } from '../../components/EmailNoticeBanner';
import { useToast } from '../../contexts/ToastContext';

interface DistrictOpt {
  id: string;
  code: string;
  nameEn: string;
}

export const AdminVerificationPanel: React.FC<{ districts: DistrictOpt[]; onRefreshStats: () => void }> = ({
  districts,
  onRefreshStats,
}) => {
  const { toast } = useToast();
  const [requests, setRequests] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [roleMap, setRoleMap] = useState<Record<string, string>>({});
  const [districtOverride, setDistrictOverride] = useState<Record<string, string>>({});
  const [deptOptionsMap, setDeptOptionsMap] = useState<Record<string, any[]>>({});
  const [deptOverride, setDeptOverride] = useState<Record<string, string>>({});
  const [activationPreview, setActivationPreview] = useState<{ email: string; url: string } | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const resp = await api.get(`/authority-requests${qs}`);
      setRequests(resp.data?.data || []);
    } catch (err) {
      toast('error', 'Load Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const loadDeptsForOverride = async (reqId: string, dId: string) => {
    if (!dId) return;
    try {
      const resp = await api.get(`/departments?districtId=${dId}`);
      const list = resp.data?.data || [];
      setDeptOptionsMap((p) => ({ ...p, [reqId]: list }));
      if (list[0]) {
        setDeptOverride((p) => ({ ...p, [reqId]: list[0].id }));
      }
    } catch {}
  };

  const reviewAction = async (
    reqItem: any,
    action: 'UNDER_REVIEW' | 'INFO_REQUESTED' | 'APPROVE' | 'REJECT' | 'SUSPEND'
  ) => {
    const adminRemarks = (remarksMap[reqItem.id] || '').trim();
    if ((action === 'REJECT' || action === 'INFO_REQUESTED' || action === 'SUSPEND') && adminRemarks.length < 3) {
      toast('warning', 'Remarks Required', 'Please enter official remarks explaining this decision.');
      return;
    }
    try {
      const resp = await api.patch(`/authority-requests/${reqItem.id}/review`, {
        action,
        districtId: districtOverride[reqItem.id] || reqItem.districtId,
        departmentId: deptOverride[reqItem.id] || reqItem.departmentId,
        roleName: roleMap[reqItem.id] || reqItem.requestedRoleName || 'AUTHORITY',
        adminRemarks: adminRemarks || undefined,
      });
      toast('success', `Status Updated (${action})`, resp.data?.message);
      if (resp.data?.data?.devActivationUrl) {
        setActivationPreview({ email: reqItem.intendedEmail, url: resp.data.data.devActivationUrl });
      }
      loadRequests();
      onRefreshStats();
    } catch (err) {
      toast('error', 'Verification Action Failed', extractErrorMessage(err));
    }
  };

  const statusBadge = (st: string) => {
    const cls: Record<string, string> = {
      PENDING: 'bg-amber-100 text-amber-900',
      UNDER_REVIEW: 'bg-purple-100 text-purple-900',
      INFO_REQUESTED: 'bg-orange-100 text-orange-900',
      APPROVED: 'bg-emerald-100 text-emerald-900',
      REJECTED: 'bg-red-100 text-red-900',
      SUSPENDED: 'bg-slate-200 text-slate-900',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${cls[st] || 'bg-slate-100 text-slate-800'}`}>
        {st}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="civic-card p-6 border-t-4 border-t-[var(--civic-primary)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold text-lg flex items-center gap-2 text-[var(--civic-navy)]">
              <ShieldCheck className="w-5 h-5 text-[var(--civic-primary)]" />
              <span>Authority Verification Queue</span>
            </h2>
            <p className="text-xs opacity-75 mt-0.5">
              Separate verification workflow (Pending → Under Review → Approved / Rejected). Approval generates a single-use password-setup activation link (zero plaintext passwords).
            </p>
            <div className="mt-2">
              <EmailNoticeBanner variant="compact" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="civic-input !w-44 text-xs"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="UNDER_REVIEW">UNDER_REVIEW</option>
              <option value="INFO_REQUESTED">INFO_REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
            <button type="button" onClick={loadRequests} className="p-2 rounded-lg border border-[var(--civic-border)] hover:bg-[var(--civic-surface-2)]">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activationPreview && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-xs space-y-2">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">
              Single-Use Activation Link Ready for {activationPreview.email}:
            </div>
            <EmailNoticeBanner variant="compact" />
            <div className="font-mono break-all bg-white dark:bg-black/30 p-2 rounded border">
              {activationPreview.url}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(activationPreview.url);
                toast('info', 'Copied activation link');
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[var(--civic-teal)] text-white font-bold"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Single-Use Activation Link
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-xs opacity-70 py-8 text-center">Loading Authority Verification queue...</div>
        ) : requests.length === 0 ? (
          <div className="p-6 rounded-xl bg-[var(--civic-surface-2)] text-center text-xs opacity-75">
            No authority access verification requests matching this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <div key={r.id} className="p-5 rounded-xl border border-[var(--civic-border)] bg-[var(--civic-surface-2)]/50 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-sm text-[var(--civic-navy)]">
                      {r.fullName} — <span className="text-[var(--civic-primary)]">{r.designation}</span>
                    </div>
                    <div className="opacity-80 mt-0.5">
                      Email: <strong>{r.intendedEmail}</strong> · Mobile: {r.mobile} · Emp Code: <strong>{r.employeeCode}</strong>
                    </div>
                    <div className="opacity-75 mt-0.5">
                      Requested: {r.district?.nameEn} ({r.district?.code}) · {r.department?.nameEn} · Role: {r.requestedRoleName} · {new Date(r.createdAt).toLocaleString()}
                    </div>
                    {r.officeAddress && <div className="opacity-70">Office: {r.officeAddress}</div>}
                    {r.adminRemarks && (
                      <div className="mt-1 text-[11px] font-semibold text-[var(--civic-navy)]">
                        Admin Note: {r.adminRemarks}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(r.verificationStatus)}
                    {r.supportingDocPath && (
                      <a
                        href={`/api/authority-requests/${r.id}/document`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--civic-surface)] border border-[var(--civic-border)] font-bold hover:border-[var(--civic-primary)]"
                      >
                        <FileText className="w-3.5 h-3.5 text-[var(--civic-primary)]" /> Proof Doc
                      </a>
                    )}
                  </div>
                </div>

                {/* Jurisdiction Assignment Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[var(--civic-border)]">
                  <select
                    value={districtOverride[r.id] || r.districtId}
                    onChange={(e) => {
                      setDistrictOverride((p) => ({ ...p, [r.id]: e.target.value }));
                      loadDeptsForOverride(r.id, e.target.value);
                    }}
                    className="civic-input text-xs"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>{d.nameEn} ({d.code})</option>
                    ))}
                  </select>
                  <select
                    value={deptOverride[r.id] || r.departmentId}
                    onChange={(e) => setDeptOverride((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="civic-input text-xs"
                  >
                    {(deptOptionsMap[r.id] || [r.department]).filter(Boolean).map((dp: any) => (
                      <option key={dp.id} value={dp.id}>{dp.nameEn}</option>
                    ))}
                  </select>
                  <select
                    value={roleMap[r.id] || r.requestedRoleName}
                    onChange={(e) => setRoleMap((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="civic-input text-xs"
                  >
                    <option value="AUTHORITY">AUTHORITY</option>
                    <option value="DISTRICT_ADMIN">DISTRICT_ADMIN</option>
                  </select>
                  <input
                    type="text"
                    value={remarksMap[r.id] || ''}
                    onChange={(e) => setRemarksMap((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder="Verification remarks / reason..."
                    className="civic-input text-xs"
                  />
                </div>

                {/* Admin Decision Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => reviewAction(r, 'UNDER_REVIEW')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-100 text-purple-900 font-bold hover:opacity-90"
                  >
                    <Eye className="w-3.5 h-3.5" /> Under Review
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewAction(r, 'APPROVE')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] text-white font-bold hover:opacity-90"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Issue Activation Link
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewAction(r, 'INFO_REQUESTED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-bold hover:opacity-90"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Request Info
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewAction(r, 'REJECT')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white font-bold hover:opacity-90"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewAction(r, 'SUSPEND')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold hover:opacity-90"
                  >
                    <PauseCircle className="w-3.5 h-3.5" /> Suspend Access
                  </button>
                  {r.verificationStatus === 'APPROVED' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const resp = await api.post(`/authority-requests/${r.id}/resend-activation`);
                            toast(resp.data?.data?.sent ? 'success' : 'info', 'Activation Link', resp.data?.message);
                            if (resp.data?.data?.devActivationUrl) {
                              setActivationPreview({ email: r.intendedEmail, url: resp.data.data.devActivationUrl });
                            }
                            loadRequests();
                          } catch (err) {
                            toast('error', 'Resend Activation Failed', extractErrorMessage(err));
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--civic-primary)] text-white font-bold hover:opacity-90"
                      >
                        <Mail className="w-3.5 h-3.5" /> Reissue Activation Link
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const reason = (remarksMap[r.id] || '').trim() || 'Revoked by administrator';
                          try {
                            await api.post(`/authority-requests/${r.id}/revoke`, { reason });
                            toast('warning', 'Authority Revoked', 'Activation link & dashboard sessions permanently revoked.');
                            loadRequests();
                            onRefreshStats();
                          } catch (err) {
                            toast('error', 'Revoke Failed', extractErrorMessage(err));
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-600 text-red-700 font-bold hover:bg-red-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Revoke Access / Link
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
