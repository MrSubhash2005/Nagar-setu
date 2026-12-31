import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  Globe,
  KeyRound,
  Landmark,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, extractErrorMessage } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';
import { EmailNoticeBanner } from '../../components/EmailNoticeBanner';
import { NagarSahayakWidget } from '../../components/NagarSahayakWidget';
import { AdminVerificationPanel } from './AdminVerificationPanel';
import { AdminDirectoryPanel } from './AdminDirectoryPanel';

type AdminTab =
  | 'overview'
  | 'verification'
  | 'districts'
  | 'departments'
  | 'directory'
  | 'invitations'
  | 'citizens'
  | 'complaints'
  | 'cms'
  | 'ai'
  | 'audit';

export const AdminDashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [publicReport, setPublicReport] = useState<any>(null);
  const [districts, setDistricts] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [inviteDepartments, setInviteDepartments] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [routingRules, setRoutingRules] = useState<any[]>([]);
  const [slaPolicies, setSlaPolicies] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [officers, setOfficers] = useState<any[]>([]);
  const [citizens, setCitizens] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [cmsList, setCmsList] = useState<any[]>([]);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [rolesData, setRolesData] = useState<any>(null);

  // Forms
  const [inviteForm, setInviteForm] = useState({
    districtId: '',
    departmentId: '',
    intendedEmail: '',
    roleName: 'AUTHORITY',
    expiresInHours: 72,
    requireApproval: true,
  });
  const [createdInvite, setCreatedInvite] = useState<any>(null);
  const [citizenSearch, setCitizenSearch] = useState('');
  const [complaintDistrictFilter, setComplaintDistrictFilter] = useState('');
  const [unroutedOnly, setUnroutedOnly] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<Record<string, string>>({});
  const [subunitForm, setSubunitForm] = useState({ districtId: '', type: 'ward', nameEn: '', nameHi: '', wardNumber: '' });
  const [newCategory, setNewCategory] = useState({ code: '', nameEn: '', nameHi: '', defaultArea: 'BOTH' });
  const [auditFilter, setAuditFilter] = useState('');
  const [selectedDeptDistrict, setSelectedDeptDistrict] = useState('');
  const [adminPwdForm, setAdminPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const loadCore = useCallback(async () => {
    try {
      const [ov, rep, dist, cats] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/reports/public'),
        api.get('/districts?includeInactive=true'),
        api.get('/departments/categories'),
      ]);
      setOverview(ov.data?.data);
      setPublicReport(rep.data?.data);
      const dList = dist.data?.data || [];
      setDistricts(dList);
      setCategories(cats.data?.data || []);
      if (dList.length > 0) {
        setInviteForm((f) => ({ ...f, districtId: f.districtId || dList[0].id }));
        setSubunitForm((f) => ({ ...f, districtId: f.districtId || dList[0].id }));
        setSelectedDeptDistrict((prev) => prev || dList[0].id);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    if (!selectedDeptDistrict) return;
    api.get(`/departments?districtId=${selectedDeptDistrict}&includeInactive=true`).then((r) => setDepartments(r.data?.data || []));
  }, [selectedDeptDistrict]);

  useEffect(() => {
    if (!inviteForm.districtId) return;
    let active = true;
    setInviteDepartments([]);
    api.get(`/departments?districtId=${inviteForm.districtId}`).then((r) => {
      if (!active) return;
      const list = r.data?.data || [];
      setInviteDepartments(list);
      setInviteForm((f) => ({ ...f, departmentId: list[0]?.id || '' }));
    });
    return () => {
      active = false;
    };
  }, [inviteForm.districtId]);

  const loadTabDetails = useCallback(async () => {
    try {
      if (tab === 'departments') {
        const [rules, slas] = await Promise.all([
          api.get(`/departments/routing-rules${selectedDeptDistrict ? `?districtId=${selectedDeptDistrict}` : ''}`),
          api.get('/departments/sla-policies'),
        ]);
        setRoutingRules(rules.data?.data || []);
        setSlaPolicies(slas.data?.data || []);
      } else if (tab === 'invitations') {
        const [inv, off] = await Promise.all([api.get('/invitations'), api.get('/officers')]);
        setInvitations(inv.data?.data || []);
        setOfficers(off.data?.data || []);
      } else if (tab === 'citizens') {
        const resp = await api.get(`/admin/citizens?q=${encodeURIComponent(citizenSearch)}`);
        setCitizens(resp.data?.data || []);
      } else if (tab === 'complaints') {
        const qs = new URLSearchParams({ limit: '60' });
        if (complaintDistrictFilter) qs.set('districtId', complaintDistrictFilter);
        if (unroutedOnly) qs.set('unrouted', 'true');
        const resp = await api.get(`/complaints?${qs.toString()}`);
        setComplaints(resp.data?.data || []);
      } else if (tab === 'cms' || tab === 'ai') {
        const [st, el, rp] = await Promise.all([
          api.get('/settings'),
          api.get('/admin/email-logs'),
          api.get('/admin/roles-permissions'),
        ]);
        setSettingsData(st.data?.data);
        setCmsList(st.data?.data?.cms || []);
        setEmailLogs(el.data?.data || []);
        setRolesData(rp.data?.data || null);
      } else if (tab === 'audit') {
        const resp = await api.get(`/audit?action=${encodeURIComponent(auditFilter)}`);
        setAuditLogs(resp.data?.data || []);
      }
    } catch {
      // ignore
    }
  }, [tab, selectedDeptDistrict, citizenSearch, complaintDistrictFilter, unroutedOnly, auditFilter]);

  useEffect(() => {
    loadTabDetails();
  }, [loadTabDetails]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await api.post('/invitations', inviteForm);
      setCreatedInvite(resp.data?.data);
      toast('success', 'One-Time Invitation Created');
      setInviteForm((f) => ({ ...f, intendedEmail: '' }));
      loadTabDetails();
    } catch (err) {
      toast('error', 'Failed', extractErrorMessage(err));
    }
  };

  const kpis = overview?.kpis;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Control Centre Sidebar */}
      <aside className="lg:col-span-3">
        <div className="civic-card p-4 space-y-3 border-t-4 border-t-[var(--civic-primary)]">
          <div className="border-b border-[var(--civic-border)] pb-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--civic-primary)]">
              {isHi ? 'सुपर एडमिन नियंत्रण केंद्र' : 'Super Admin Control Centre'}
            </div>
            <div className="font-extrabold text-base truncate">{user?.fullName}</div>
            <div className="text-xs opacity-70">{user?.primaryRole}</div>
          </div>

          <div className="flex lg:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'overview', label: isHi ? 'वैश्विक अवलोकन' : 'Global Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'verification', label: isHi ? 'अधिकारी सत्यापन' : 'Authority Verification', icon: <UserCheck className="w-4 h-4" /> },
              { id: 'districts', label: isHi ? 'जिला प्रबंधन' : 'Districts & Sub-units', icon: <MapPin className="w-4 h-4" /> },
              { id: 'departments', label: isHi ? 'विभाग, रूटिंग व SLA' : 'Departments & Routing', icon: <Building2 className="w-4 h-4" /> },
              { id: 'directory', label: isHi ? 'अधिकारी व पर्यटन' : 'Officials & Tourism', icon: <Landmark className="w-4 h-4" /> },
              { id: 'invitations', label: isHi ? 'निमंत्रण व अधिकारी सूची' : 'Invitations & Officers', icon: <KeyRound className="w-4 h-4" /> },
              { id: 'citizens', label: isHi ? 'नागरिक प्रबंधन' : 'Citizen Management', icon: <Users className="w-4 h-4" /> },
              { id: 'complaints', label: isHi ? 'सभी शिकायतें' : 'Global Complaints', icon: <ClipboardCheck className="w-4 h-4" /> },
              { id: 'cms', label: isHi ? 'वेबसाइट सामग्री (CMS)' : 'Website CMS', icon: <Globe className="w-4 h-4" /> },
              { id: 'ai', label: isHi ? 'AI, सुरक्षा व सेटिंग्स' : 'AI, Security & Settings', icon: <Settings className="w-4 h-4" /> },
              { id: 'audit', label: isHi ? 'ऑडिट लॉग' : 'Audit Logs', icon: <Activity className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  tab === item.id ? 'bg-[var(--civic-primary)] text-white shadow-sm' : 'hover:bg-[var(--civic-surface-2)] opacity-85'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="lg:col-span-9 space-y-6">
        {tab === 'overview' && (
          <>
            <EmailNoticeBanner
              prefix={isHi ? 'प्रशासन सूचना:' : 'Admin Notice:'}
              suffix={
                isHi
                  ? 'बाहरी ईमेल सेवा हटा दी गई है; सभी पुष्टिकरण संदेश, ट्रैकिंग लिंक और ऑडिट लॉग डेटाबेस में सुरक्षित हैं।'
                  : 'External mail dispatch is disabled until safe domain activation; all confirmations, tracking tokens, and audit logs remain stored in PostgreSQL.'
              }
              variant="compact"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {[
                { label: 'Registered Citizens', val: kpis?.totalCitizens ?? 0 },
                { label: 'Active Authorities', val: kpis?.totalAuthorities ?? 0 },
                { label: 'Pending Approvals', val: kpis?.pendingApprovals ?? 0, highlight: 'text-[#8957FF]' },
                { label: 'Active Districts', val: kpis?.totalDistricts ?? 0 },
                { label: 'Total Departments', val: kpis?.totalDepartments ?? 0 },
                { label: 'Total Complaints', val: kpis?.totalComplaints ?? 0 },
                { label: 'Resolved / Closed', val: kpis?.resolvedComplaints ?? 0, highlight: 'text-[#15803D]' },
                { label: 'Overdue / Unrouted', val: `${kpis?.overdueComplaints ?? 0} / ${kpis?.unroutedComplaints ?? 0}`, highlight: 'text-[#B91C1C]' },
              ].map((k) => (
                <div key={k.label} className="civic-card p-4">
                  <div className={`font-display text-2xl font-extrabold ${k.highlight || 'text-[var(--civic-navy)]'}`}>
                    {k.val}
                  </div>
                  <div className="text-[11px] font-semibold opacity-70">{k.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="civic-card p-5">
                <h2 className="font-extrabold text-sm mb-3">District Complaint Volume</h2>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={publicReport?.byDistrict || []}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="code" fontSize={11} />
                      <YAxis allowDecimals={false} fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="complaints" fill="#8957FF" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="civic-card p-5 space-y-3">
                <h2 className="font-extrabold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E]" /> Integration &amp; Service Readiness
                </h2>
                {overview?.integrations && (
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.integrations).map(([k, v]: [string, any]) => (
                      <div key={k} className="p-2.5 rounded-lg bg-[var(--civic-surface-2)] flex justify-between">
                        <span className="font-bold uppercase">{k}</span>
                        <span className="font-mono">
                          {v.mode || (v.configured ? 'configured' : v.url)}
                        </span>
                      </div>
                    ))}
                    <div className="p-2.5 rounded-lg bg-[var(--civic-surface-2)] flex justify-between">
                      <span className="font-bold uppercase">Python AI Service</span>
                      <span className={overview?.aiHealth?.online ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                        {overview?.aiHealth?.online ? 'ONLINE (FastAPI)' : 'FALLBACK MODE'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <NagarSahayakWidget />
          </>
        )}

        {tab === 'districts' && (
          <div className="space-y-6">
            <div className="civic-card p-6 space-y-4">
              <h2 className="font-extrabold text-lg">10 Districts Control &amp; Sub-unit Import</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {districts.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <strong className="text-sm">{d.nameEn} ({d.code})</strong>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                        {d.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                    <div className="opacity-70">{d.division?.nameEn} · {d._count.tehsils}T / {d._count.blocks}B</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/districts/${d.id}`, { isActive: !d.isActive });
                          loadCore();
                          toast('success', 'District status updated');
                        }}
                        className="px-2.5 py-1 rounded border text-[11px] font-bold"
                      >
                        {d.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await api.get(`/districts/${d.id}/export`);
                          const blob = new Blob([JSON.stringify(r.data?.data, null, 2)], { type: 'application/json' });
                          const a = document.createElement('a');
                          a.href = URL.createObjectURL(blob);
                          a.download = `${d.slug}-export.json`;
                          a.click();
                        }}
                        className="px-2.5 py-1 rounded btn-civic-primary !text-[11px] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Export
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h3 className="font-extrabold text-base">Add Verified Tehsil / Block / Ward / Gram Panchayat</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                <select value={subunitForm.districtId} onChange={(e) => setSubunitForm((s) => ({ ...s, districtId: e.target.value }))} className="civic-input text-xs">
                  {districts.map((d) => <option key={d.id} value={d.id}>{d.nameEn}</option>)}
                </select>
                <select value={subunitForm.type} onChange={(e) => setSubunitForm((s) => ({ ...s, type: e.target.value }))} className="civic-input text-xs">
                  <option value="ward">Urban Ward</option>
                  <option value="gram_panchayat">Gram Panchayat</option>
                  <option value="block">Development Block</option>
                  <option value="tehsil">Tehsil</option>
                </select>
                <input
                  type="text"
                  value={subunitForm.nameEn}
                  onChange={(e) => setSubunitForm((s) => ({ ...s, nameEn: e.target.value }))}
                  placeholder="English Name"
                  className="civic-input text-xs"
                />
                <input
                  type="text"
                  value={subunitForm.nameHi}
                  onChange={(e) => setSubunitForm((s) => ({ ...s, nameHi: e.target.value }))}
                  placeholder="Hindi Name"
                  className="civic-input text-xs"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post(`/districts/${subunitForm.districtId}/subunits`, subunitForm);
                    setSubunitForm((s) => ({ ...s, nameEn: '', nameHi: '' }));
                    toast('success', 'Sub-unit added');
                    loadCore();
                  } catch (err) {
                    toast('error', 'Failed', extractErrorMessage(err));
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-bold"
              >
                Add Sub-unit
              </button>
            </div>
          </div>
        )}

        {tab === 'departments' && (
          <div className="space-y-6">
            <div className="civic-card p-6 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="font-extrabold text-lg">District Departments &amp; Verification</h2>
                <select value={selectedDeptDistrict} onChange={(e) => setSelectedDeptDistrict(e.target.value)} className="civic-input !w-auto text-xs">
                  {districts.map((d) => <option key={d.id} value={d.id}>{d.nameEn}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {departments.map((dept) => (
                  <div key={dept.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span>{dept.nameEn}</span>
                      <span className="font-mono text-[10px] opacity-70">{dept.code}</span>
                    </div>
                    <div className="opacity-75">Email: {dept.officialEmail || 'Not configured'}</div>
                    <div className="flex justify-between items-center pt-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${dept.verificationStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {dept.verificationStatus}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/departments/${dept.id}`, {
                            verificationStatus: dept.verificationStatus === 'VERIFIED' ? 'VERIFICATION_REQUIRED' : 'VERIFIED',
                          });
                          api.get(`/departments?districtId=${selectedDeptDistrict}&includeInactive=true`).then((r) => setDepartments(r.data?.data || []));
                        }}
                        className="text-[11px] font-bold text-[var(--civic-navy)] hover:underline"
                      >
                        Toggle Verified
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h3 className="font-extrabold text-base">Add Complaint Category ({categories.length} active)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <input type="text" value={newCategory.code} onChange={(e) => setNewCategory((c) => ({ ...c, code: e.target.value }))} placeholder="CODE (e.g. PARKS)" className="civic-input text-xs" />
                <input type="text" value={newCategory.nameEn} onChange={(e) => setNewCategory((c) => ({ ...c, nameEn: e.target.value }))} placeholder="Category Name (EN)" className="civic-input text-xs" />
                <input type="text" value={newCategory.nameHi} onChange={(e) => setNewCategory((c) => ({ ...c, nameHi: e.target.value }))} placeholder="Category Name (HI)" className="civic-input text-xs" />
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post('/departments/categories', newCategory);
                    setNewCategory({ code: '', nameEn: '', nameHi: '', defaultArea: 'BOTH' });
                    toast('success', 'Category added');
                    loadCore();
                  } catch (err) {
                    toast('error', 'Failed', extractErrorMessage(err));
                  }
                }}
                className="px-4 py-2 rounded-lg btn-civic-primary !text-xs"
              >
                Create Category
              </button>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h3 className="font-extrabold text-base">SLA Policies (Platform Service Targets)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left border-b border-[var(--civic-border)]">
                      <th className="py-2">Category</th>
                      <th>First Response</th>
                      <th>Resolution Target</th>
                      <th>Escalation Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slaPolicies.slice(0, 16).map((p) => (
                      <tr key={p.id} className="border-b border-[var(--civic-border)]/50">
                        <td className="py-2 font-semibold">{p.category?.nameEn || 'Global Default'}</td>
                        <td>{p.firstResponseHours}h</td>
                        <td>{p.resolutionTargetDays} days</td>
                        <td className="font-mono">{p.escalationDeptCode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="text-[11px] opacity-65">Active routing rules loaded: {routingRules.length}</div>
            </div>
          </div>
        )}

        {tab === 'invitations' && (
          <div className="space-y-6">
            <div className="civic-card p-6 space-y-4">
              <h2 className="font-extrabold text-lg">Generate One-Time Authority Invitation</h2>
              <form onSubmit={handleCreateInvite} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={inviteForm.districtId}
                    onChange={(e) => {
                      setInviteDepartments([]);
                      setInviteForm((f) => ({ ...f, districtId: e.target.value, departmentId: '' }));
                    }}
                    className="civic-input text-xs"
                  >
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.nameEn} ({d.code})</option>)}
                  </select>
                  <select value={inviteForm.departmentId} onChange={(e) => setInviteForm((f) => ({ ...f, departmentId: e.target.value }))} className="civic-input text-xs">
                    {inviteDepartments.map((dp) => <option key={dp.id} value={dp.id}>{dp.nameEn}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="email"
                    required
                    value={inviteForm.intendedEmail}
                    onChange={(e) => setInviteForm((f) => ({ ...f, intendedEmail: e.target.value }))}
                    placeholder="Official intended email"
                    className="civic-input text-xs"
                  />
                  <select value={inviteForm.roleName} onChange={(e) => setInviteForm((f) => ({ ...f, roleName: e.target.value }))} className="civic-input text-xs">
                    <option value="AUTHORITY">AUTHORITY</option>
                    <option value="DISTRICT_ADMIN">DISTRICT_ADMIN</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={inviteForm.expiresInHours}
                    onChange={(e) => setInviteForm((f) => ({ ...f, expiresInHours: Number(e.target.value) }))}
                    className="civic-input text-xs"
                  />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-lg btn-civic-primary">
                  Generate Single-Use Invite Link
                </button>
              </form>

              {createdInvite && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-xs space-y-2">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300">Single-Use Invitation Link Generated:</div>
                  <EmailNoticeBanner variant="compact" />
                  <div className="font-mono break-all bg-white dark:bg-black/30 p-2 rounded border">{createdInvite.inviteUrl}</div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(createdInvite.inviteUrl);
                      toast('info', 'Copied link to clipboard');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#0F766E] text-white font-bold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Invitation Link
                  </button>
                </div>
              )}
            </div>

            <div className="civic-card p-6 space-y-3">
              <h3 className="font-extrabold text-base">Invitation History &amp; Pending Approvals</h3>
              <div className="space-y-2.5 text-xs">
                {invitations.map((inv) => (
                  <div key={inv.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold">{inv.intendedEmail} · {inv.roleName}</div>
                      <div className="opacity-70">
                        {inv.district?.nameEn} · {inv.department?.nameEn} · Status: <strong>{inv.effectiveStatus}</strong>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {inv.effectiveStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.post(`/invitations/${inv.id}/revoke`, { reason: 'Revoked by Admin' });
                            toast('info', 'Invitation revoked');
                            loadTabDetails();
                          }}
                          className="px-3 py-1 rounded border border-red-600 text-red-600 font-bold"
                        >
                          Revoke
                        </button>
                      )}
                      {inv.status === 'REDEEMED' && inv.redeemedByUser?.status === 'PENDING_APPROVAL' && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.post(`/invitations/${inv.id}/approve`, { approved: true });
                              toast('success', 'Authority Approved');
                              loadTabDetails();
                              loadCore();
                            }}
                            className="px-3 py-1 rounded bg-[#15803D] text-white font-bold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.post(`/invitations/${inv.id}/approve`, { approved: false });
                              toast('warning', 'Authority Rejected');
                              loadTabDetails();
                            }}
                            className="px-3 py-1 rounded bg-red-600 text-white font-bold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h3 className="font-extrabold text-base">Official Directory Verification &amp; Access Control</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                {officers.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl bg-[var(--civic-surface-2)] flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold">
                        {o.fullName || 'Name Verification Required'} — {o.designation}
                      </div>
                      <div className="opacity-70">
                        {o.district?.nameEn} · {o.verificationStatus} · {o.approvalStatus}
                        {o.sourceUrl ? ` · Source: ${o.sourceUrl}` : ''}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/officers/${o.id}`, {
                            verificationStatus: o.verificationStatus === 'VERIFIED' ? 'VERIFICATION_REQUIRED' : 'VERIFIED',
                          });
                          loadTabDetails();
                        }}
                        className="px-2.5 py-1 rounded border text-[11px] font-bold"
                      >
                        Toggle Verified
                      </button>
                      {o.user?.id && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.patch(`/admin/users/${o.user.id}/status`, {
                              status: o.user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                              reason: 'Admin access control update',
                            });
                            loadTabDetails();
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-bold"
                        >
                          {o.user.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'citizens' && (
          <div className="civic-card p-6 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="font-extrabold text-lg">Citizen Management</h2>
              <input
                type="text"
                value={citizenSearch}
                onChange={(e) => setCitizenSearch(e.target.value)}
                placeholder="Search name, email, mobile..."
                className="civic-input !w-64 text-xs"
              />
            </div>
            <div className="space-y-2 text-xs">
              {citizens.map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div className="font-bold">{c.profile?.fullName || c.email} ({c.status})</div>
                    <div className="opacity-70">{c.email} · {c.mobile} · {c.district?.nameEn} · {c._count?.complaintsSubmitted ?? 0} complaints</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/admin/users/${c.id}/status`, {
                        status: c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                        reason: 'Administrative review action',
                      });
                      loadTabDetails();
                    }}
                    className={`px-3 py-1 rounded font-bold text-white ${c.status === 'ACTIVE' ? 'bg-red-600' : 'bg-[#15803D]'}`}
                  >
                    {c.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'complaints' && (
          <div className="civic-card p-6 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="font-extrabold text-lg">All-District Complaint Oversight</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <select value={complaintDistrictFilter} onChange={(e) => setComplaintDistrictFilter(e.target.value)} className="civic-input !w-auto text-xs">
                  <option value="">All Districts</option>
                  {districts.map((d) => <option key={d.id} value={d.id}>{d.nameEn}</option>)}
                </select>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={unroutedOnly} onChange={(e) => setUnroutedOnly(e.target.checked)} />
                  <span>Unrouted Review Queue</span>
                </label>
                <a
                  href="/api/reports/export?format=csv"
                  className="px-3 py-1.5 rounded-lg btn-civic-primary inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </a>
              </div>
            </div>

            <EmailNoticeBanner variant="compact" />

            <div className="space-y-3 text-xs">
              {complaints.map((c) => (
                <div key={c.id} className="p-4 rounded-xl border border-[var(--civic-border)] space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[var(--civic-navy)]">{c.complaintNumber}</span>
                      <span className="ml-2 font-bold">{c.title}</span>
                      <div className="opacity-70">{c.district?.nameEn} · {c.department?.nameEn || 'UNROUTED REVIEW QUEUE'}</div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      value={reassignTarget[c.id] || ''}
                      onChange={(e) => setReassignTarget((p) => ({ ...p, [c.id]: e.target.value }))}
                      placeholder="Target Department ID (or code)"
                      className="civic-input !w-56 !py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const deptResp = await api.get(`/departments?districtId=${c.districtId}`);
                        const depts = deptResp.data?.data || [];
                        const val = (reassignTarget[c.id] || '').trim();
                        const match = depts.find((d: any) => d.id === val || d.code === val.toUpperCase());
                        if (!match) {
                          toast('warning', 'Enter a valid department ID or code (e.g. PWD, NAGAR_NIGAM)');
                          return;
                        }
                        await api.post(`/complaints/${c.id}/transfer`, {
                          targetDepartmentId: match.id,
                          reason: 'Admin reassignment from global queue',
                        });
                        toast('success', 'Complaint Reassigned');
                        loadTabDetails();
                      }}
                      className="px-3 py-1 rounded bg-[#0F766E] text-white font-bold"
                    >
                      Reassign
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'cms' && (
          <div className="civic-card p-6 space-y-4">
            <h2 className="font-extrabold text-lg">Website Content Management (Bilingual CMS)</h2>
            <div className="space-y-4 text-xs">
              {cmsList.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-[var(--civic-border)] space-y-2">
                  <div className="font-bold">{item.key} ({item.section})</div>
                  <input
                    type="text"
                    value={item.titleEn}
                    onChange={(e) =>
                      setCmsList((list) => list.map((x) => (x.id === item.id ? { ...x, titleEn: e.target.value } : x)))
                    }
                    className="civic-input text-xs"
                  />
                  <textarea
                    value={item.bodyEn}
                    onChange={(e) =>
                      setCmsList((list) => list.map((x) => (x.id === item.id ? { ...x, bodyEn: e.target.value } : x)))
                    }
                    className="civic-input text-xs"
                  />
                  <textarea
                    value={item.bodyHi}
                    onChange={(e) =>
                      setCmsList((list) => list.map((x) => (x.id === item.id ? { ...x, bodyHi: e.target.value } : x)))
                    }
                    className="civic-input text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await api.put(`/settings/cms/${item.key}`, item);
                      toast('success', 'CMS entry saved');
                    }}
                    className="px-4 py-1.5 rounded btn-civic-primary"
                  >
                    Save CMS Content
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'verification' && (
          <AdminVerificationPanel districts={districts} onRefreshStats={loadCore} />
        )}

        {tab === 'directory' && (
          <AdminDirectoryPanel districts={districts} />
        )}

        {tab === 'ai' && (
          <div className="space-y-6">
            <div className="civic-card p-6 space-y-3 text-xs">
              <h2 className="font-extrabold text-lg flex items-center gap-2">
                <Bot className="w-5 h-5 text-[#0F766E]" /> AI Health &amp; Evaluation Metrics
              </h2>
              <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)]">
                <div><strong>Status:</strong> {overview?.aiHealth?.online ? 'Connected to Python FastAPI AI Service' : 'Fallback Active'}</div>
                {overview?.aiHealth?.details?.evaluation && (
                  <div className="mt-1 font-mono">
                    Model: {overview.aiHealth.details.evaluation.model_version} · Held-Out Accuracy:{' '}
                    {overview.aiHealth.details.evaluation.held_out_accuracy} · Samples:{' '}
                    {overview.aiHealth.details.evaluation.dataset_total_samples}
                  </div>
                )}
              </div>
            </div>

            <NagarSahayakWidget />

            {rolesData && (
              <div className="civic-card p-6 space-y-4 text-xs">
                <h2 className="font-extrabold text-base flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--civic-primary)]" /> Security Posture &amp; Role Permissions
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
                    <div className="font-bold">Password &amp; Session Security</div>
                    <div className="opacity-75 mt-1">{rolesData.securityPosture?.passwordHashing} · {rolesData.securityPosture?.sessionStorage}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
                    <div className="font-bold">Active Authenticated Sessions</div>
                    <div className="text-lg font-extrabold text-[var(--civic-primary)]">{rolesData.securityPosture?.activeSessionsCount ?? 0}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
                    <div className="font-bold">Pending Authority Reviews</div>
                    <div className="text-lg font-extrabold text-[#B45309]">{rolesData.securityPosture?.pendingAuthorityVerifications ?? 0}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(rolesData.roles || []).map((r: any) => (
                    <div key={r.id} className="p-3 rounded-xl border border-[var(--civic-border)]">
                      <div className="flex justify-between font-bold">
                        <span>{r.name}</span>
                        <span className="opacity-70">{r._count?.userRoles ?? 0} users</span>
                      </div>
                      <div className="text-[11px] opacity-70 mt-1">{r.description || 'Platform governance role'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="civic-card p-6 space-y-3 text-xs">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <FileText className="w-4 h-4" /> Confirmation Notice History (External Mail Deferred)
              </h2>
              <EmailNoticeBanner variant="compact" />
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {emailLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg bg-[var(--civic-surface-2)] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>{log.recipientEmail}</strong> · {log.subject}
                      <div className="opacity-65">{log.templateKey}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#8957FF]/15 text-[var(--civic-primary)] font-mono font-bold text-[10px]">
                      IN_APP_NOTICE
                    </span>
                  </div>
                ))}
              </div>
              {settingsData?.settings && (
                <div className="pt-2 opacity-70">Platform settings loaded: {settingsData.settings.length} keys</div>
              )}
            </div>

            <div className="civic-card p-6 space-y-3 text-xs">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[var(--civic-primary)]" /> Admin Account Password Change
              </h2>
              <p className="opacity-75">
                Change the administrator password securely from the Admin Dashboard. Current password verification is required.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const resp = await api.post('/auth/change-password', adminPwdForm);
                    toast('success', 'Password Updated', resp.data?.message);
                    setAdminPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  } catch (err) {
                    toast('error', 'Password Change Failed', extractErrorMessage(err));
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input
                  type="password"
                  required
                  value={adminPwdForm.currentPassword}
                  onChange={(e) => setAdminPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Current password"
                  className="civic-input text-xs"
                />
                <input
                  type="password"
                  required
                  value={adminPwdForm.newPassword}
                  onChange={(e) => setAdminPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="New password (Aa1...)"
                  className="civic-input text-xs"
                />
                <input
                  type="password"
                  required
                  value={adminPwdForm.confirmPassword}
                  onChange={(e) => setAdminPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Confirm new password"
                  className="civic-input text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-lg btn-civic-primary text-xs">
                  Update Password
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="civic-card p-6 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="font-extrabold text-lg">Immutable Audit Trail</h2>
                <p className="text-xs opacity-70">Append-only security and governance log (cannot be erased by Admins).</p>
              </div>
              <input
                type="text"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter action (e.g. LOGIN, INVITATION)..."
                className="civic-input !w-64 text-xs"
              />
            </div>

            <div className="space-y-2 text-xs max-h-[560px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl border border-[var(--civic-border)] flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-mono font-extrabold text-[var(--civic-navy)]">{log.action}</span>
                    <span className="ml-2 opacity-75">({log.entityType})</span>
                    <div className="opacity-70">
                      Actor: {log.actor?.email || 'System'} · IP: {log.ipAddress || 'local'}
                    </div>
                  </div>
                  <div className="opacity-65">{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
