import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  ClipboardList,
  Download,
  Home,
  MessageSquare,
  Paperclip,
  Send,
  Shield,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { io } from 'socket.io-client';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, extractErrorMessage } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { EmailNoticeBanner } from '../../components/EmailNoticeBanner';
import { NagarSahayakWidget } from '../../components/NagarSahayakWidget';

export const AuthorityDashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'overview';
  const [tab, setTab] = useState<'overview' | 'complaints' | 'officers' | 'notifications' | 'ai' | 'sessions'>(
    (['overview', 'complaints', 'officers', 'notifications', 'ai', 'sessions'].includes(initialTab)
      ? initialTab
      : 'overview') as any
  );

  const [complaints, setComplaints] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [officers, setOfficers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sessions, setSessions] = useState<any[]>([]);

  // Workbench actions
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [remarks, setRemarks] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [transferDeptId, setTransferDeptId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [chatMsg, setChatMsg] = useState('');
  const [aiSummary, setAiSummary] = useState<any>(null);

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (statusFilter) qs.set('status', statusFilter);
      if (overdueOnly) qs.set('overdue', 'true');
      const [cResp, nResp, sResp] = await Promise.all([
        api.get(`/complaints?${qs.toString()}`),
        api.get('/notifications'),
        api.get('/auth/sessions'),
      ]);
      setComplaints(cResp.data?.data || []);
      setNotifications(nResp.data?.data?.items || []);
      setUnreadCount(nResp.data?.data?.unreadCount || 0);
      setSessions(sResp.data?.data || []);
    } catch {
      // ignore
    }
  }, [statusFilter, overdueOnly]);

  useEffect(() => {
    loadData();
    if (user?.district?.id) {
      api.get(`/departments?districtId=${user.district.id}`).then((r) => setDepartments(r.data?.data || []));
      api
        .get(`/officers?districtId=${user.district.id}&departmentId=${user.department?.id || ''}`)
        .then((r) => setOfficers(r.data?.data || []));
    }
  }, [loadData, user?.district?.id, user?.department?.id]);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, { withCredentials: true });
    socket.on('complaint:dept-update', () => loadData());
    socket.on('complaint:updated', () => loadData());
    socket.on('notification:new', () => loadData());
    return () => {
      socket.disconnect();
    };
  }, [loadData]);

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const openComplaint = async (id: string) => {
    try {
      const resp = await api.get(`/complaints/${id}`);
      const d = resp.data?.data;
      setSelected(d);
      setNextStatus(d.status === 'SUBMITTED' ? 'IN_PROGRESS' : d.status);
      setAiSummary(null);
      switchTab('complaints');
    } catch (err) {
      toast('error', 'Error', extractErrorMessage(err));
    }
  };

  const handleAcceptAssign = async () => {
    if (!selected) return;
    try {
      await api.post(`/complaints/${selected.id}/assign`, {
        assignedToId: user?.id,
        notes: 'Accepted by department authority for review and field action.',
      });
      toast('success', 'Complaint Accepted & Assigned');
      await openComplaint(selected.id);
      loadData();
    } catch (err) {
      toast('error', 'Assign Failed', extractErrorMessage(err));
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !remarks.trim()) {
      toast('warning', 'Official remarks required');
      return;
    }
    try {
      let attachmentId: string | undefined;
      if (evidenceFile) {
        const fd = new FormData();
        fd.append('file', evidenceFile);
        fd.append('complaintId', selected.id);
        fd.append('bucket', 'resolution-evidence');
        fd.append('kind', 'RESOLUTION_EVIDENCE');
        const upResp = await api.post('/attachments/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        attachmentId = upResp.data?.data?.id;
      }

      await api.patch(`/complaints/${selected.id}/status`, {
        status: nextStatus,
        remarks,
        ...(attachmentId ? { attachmentId } : {}),
      });
      toast('success', 'Status Updated & Notice Recorded');
      setRemarks('');
      setEvidenceFile(null);
      await openComplaint(selected.id);
      loadData();
    } catch (err) {
      toast('error', 'Update Failed', extractErrorMessage(err));
    }
  };

  const handleTransfer = async () => {
    if (!selected || !transferDeptId || !transferReason.trim()) {
      toast('warning', 'Select target department and provide reason');
      return;
    }
    try {
      await api.post(`/complaints/${selected.id}/transfer`, {
        targetDepartmentId: transferDeptId,
        reason: transferReason,
      });
      toast('success', 'Complaint Transferred');
      setSelected(null);
      setTransferReason('');
      loadData();
    } catch (err) {
      toast('error', 'Transfer Failed', extractErrorMessage(err));
    }
  };

  const handleSummarize = async () => {
    if (!selected) return;
    try {
      const resp = await api.post('/ai/summarize', {
        title: selected.title,
        description: selected.description,
        language: isHi ? 'hi' : 'en',
      });
      setAiSummary(resp.data?.data);
    } catch (err) {
      toast('error', 'AI Summary Error', extractErrorMessage(err));
    }
  };

  const sendReply = async () => {
    if (!selected || !chatMsg.trim()) return;
    try {
      await api.post(`/messages/${selected.id}`, { message: chatMsg });
      setChatMsg('');
      await openComplaint(selected.id);
    } catch (err) {
      toast('error', 'Message Error', extractErrorMessage(err));
    }
  };

  const downloadAttachment = async (attId: string) => {
    try {
      const resp = await api.get(`/attachments/${attId}/signed-url`);
      const url = resp.data?.data?.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast('error', 'Attachment Error', extractErrorMessage(err));
    }
  };

  const newCount = complaints.filter((c) => c.status === 'SUBMITTED').length;
  const assignedCount = complaints.filter((c) => c.status === 'ASSIGNED').length;
  const inProgressCount = complaints.filter((c) => c.status === 'IN_PROGRESS').length;
  const resolvedCount = complaints.filter((c) => ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'].includes(c.status)).length;
  const overdueCount = complaints.filter((c) => c.isOverdue && !['RESOLVED', 'CLOSED'].includes(c.status)).length;
  const escalatedCount = complaints.filter((c) => c.isEscalated).length;

  const chartData = [
    { label: 'New', count: newCount },
    { label: 'Assigned', count: assignedCount },
    { label: 'In Progress', count: inProgressCount },
    { label: 'Resolved', count: resolvedCount },
    { label: 'Overdue', count: overdueCount },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar */}
      <aside className="lg:col-span-3 space-y-2">
        <div className="civic-card p-4 space-y-3">
          <div className="border-b border-[var(--civic-border)] pb-3">
            <div className="text-xs font-bold uppercase text-[#0F766E]">
              {isHi ? 'अधिकारी कार्यक्षेत्र' : 'Authority Workbench'}
            </div>
            <div className="font-extrabold text-base truncate">{user?.fullName}</div>
            <div className="text-xs font-semibold text-[var(--civic-navy)] truncate">
              {user?.department ? (isHi ? user.department.nameHi : user.department.nameEn) : ''}
            </div>
            <div className="text-[11px] opacity-70">
              {user?.district ? (isHi ? user.district.nameHi : user.district.nameEn) : ''}
            </div>
          </div>

          <div className="flex lg:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'overview', label: isHi ? 'डैशबोर्ड' : 'Department Home', icon: <Home className="w-4 h-4" /> },
              { id: 'complaints', label: isHi ? 'शिकायत कतार' : 'Complaints Queue', icon: <ClipboardList className="w-4 h-4" />, badge: complaints.length },
              { id: 'officers', label: isHi ? 'अधिकारी सूची' : 'Department Team', icon: <Users className="w-4 h-4" /> },
              { id: 'notifications', label: isHi ? 'सूचनाएं' : 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
              { id: 'ai', label: 'NAGAR SAHAYAK AI', icon: <Bot className="w-4 h-4" /> },
              { id: 'sessions', label: isHi ? 'सक्रिय सत्र' : 'Sessions', icon: <Shield className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id as any)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  tab === item.id ? 'bg-[var(--civic-primary)] text-white shadow-sm' : 'hover:bg-[var(--civic-surface-2)] opacity-85'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F4A340] text-[#111827] text-[10px] font-extrabold">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <main className="lg:col-span-9 space-y-6">
        {tab === 'overview' && (
          <>
            <EmailNoticeBanner
              prefix={isHi ? 'अधिकारी सूचना:' : 'Authority Notice:'}
              suffix={
                isHi
                  ? 'सभी विभागीय शिकायत अपडेट व अलर्ट इसी डैशबोर्ड में रीयल-टाइम सक्रिय हैं।'
                  : 'Department alerts, SLA escalations, and citizen updates operate in real time inside this workbench.'
              }
              variant="compact"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'New', val: newCount, cls: 'text-sky-700' },
                { label: 'Assigned', val: assignedCount, cls: 'text-purple-700' },
                { label: 'In Progress', val: inProgressCount, cls: 'text-[#8957FF]' },
                { label: 'Resolved', val: resolvedCount, cls: 'text-[#15803D]' },
                { label: 'Overdue', val: overdueCount, cls: 'text-[#B91C1C]' },
                { label: 'Escalated', val: escalatedCount, cls: 'text-red-700' },
              ].map((k) => (
                <div key={k.label} className="civic-card p-4 text-center">
                  <div className={`font-display text-2xl font-extrabold ${k.cls}`}>{k.val}</div>
                  <div className="text-[11px] font-semibold opacity-70">{k.label}</div>
                </div>
              ))}
            </div>

            {overdueCount > 0 && (
              <div className="civic-card p-5 border-l-4 border-l-red-600 space-y-2">
                <div className="flex items-center gap-2 font-extrabold text-sm text-red-700">
                  <AlertTriangle className="w-4 h-4" />
                  <span>SLA Overdue Complaints ({overdueCount})</span>
                </div>
                <div className="space-y-2">
                  {complaints
                    .filter((c) => c.isOverdue && !['RESOLVED', 'CLOSED'].includes(c.status))
                    .slice(0, 5)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => openComplaint(c.id)}
                        className="w-full text-left p-3 rounded-lg bg-red-50 dark:bg-red-950/30 flex justify-between text-xs"
                      >
                        <span>
                          <strong className="font-mono">{c.complaintNumber}</strong> — {c.title}
                        </span>
                        <StatusBadge status={c.status} />
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="civic-card p-5">
              <div className="flex items-center gap-2 font-extrabold text-base mb-4">
                <BarChart3 className="w-4 h-4 text-[var(--civic-primary)]" />
                <span>{isHi ? 'विभागीय कार्य स्थिति' : 'Department Complaint Distribution'}</span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {tab === 'complaints' && (
          <div className="space-y-6">
            {selected && (
              <div className="civic-card p-6 space-y-5 border-t-4 border-t-[#0F766E]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-extrabold text-[var(--civic-navy)]">{selected.complaintNumber}</div>
                    <h2 className="text-xl font-extrabold">{selected.title}</h2>
                    <div className="text-xs opacity-75">
                      Citizen: {selected.citizen?.profile?.fullName || 'Verified Citizen'} · {selected.locality} ({selected.areaType})
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <button type="button" onClick={handleAcceptAssign} className="px-3 py-1.5 rounded-lg btn-civic-primary !py-1.5 !text-xs">
                      Accept &amp; Assign to Me
                    </button>
                    <button type="button" onClick={handleSummarize} className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-bold inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> AI Summarize
                    </button>
                    <button type="button" onClick={() => setSelected(null)} className="px-3 py-1.5 rounded-lg border text-xs">
                      Close
                    </button>
                  </div>
                </div>

                {aiSummary && (
                  <div className="p-3.5 rounded-xl bg-[#0F766E]/10 border border-[#0F766E]/25 text-xs space-y-1">
                    <div className="font-bold text-[#0F766E]">AI Summary ({aiSummary.model_version})</div>
                    <p>{aiSummary.summary}</p>
                    <div className="opacity-75">Urgency signals: {(aiSummary.urgency_signals || []).join(', ')}</div>
                  </div>
                )}

                <p className="text-sm bg-[var(--civic-surface-2)] p-3.5 rounded-xl">{selected.description}</p>

                <ComplaintTimeline currentStatus={selected.status} history={selected.statusHistory || []} />

                {selected.attachments?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selected.attachments.map((att: any) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => downloadAttachment(att.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{att.originalName}</span>
                        <Download className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Status Update + Resolution Evidence Upload */}
                <form onSubmit={handleStatusUpdate} className="p-4 rounded-xl bg-[var(--civic-surface-2)] space-y-3">
                  <div className="font-extrabold text-xs uppercase text-[var(--civic-navy)]">
                    Update Status &amp; Upload Resolution Proof
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="civic-input text-xs">
                      {['RECEIVED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_INFORMATION', 'RESOLVED', 'REJECTED'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <label className="civic-input text-xs flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4 text-[#0F766E]" />
                      <span className="truncate">{evidenceFile ? evidenceFile.name : 'Optional resolution photo / PDF'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <textarea
                    required
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Official remarks (recorded permanently in audit & status history)..."
                    className="civic-input text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Save Official Update
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.post(`/complaints/${selected.id}/escalate`, { reason: remarks || 'Escalated by department officer' });
                        toast('warning', 'Complaint Escalated to District Admin');
                        openComplaint(selected.id);
                      }}
                      className="px-4 py-2 rounded-lg border border-red-600 text-red-600 text-xs font-bold"
                    >
                      Escalate to District Admin
                    </button>
                  </div>
                </form>

                {/* Transfer Department */}
                <div className="p-4 rounded-xl border border-[var(--civic-border)] space-y-2.5 text-xs">
                  <div className="font-bold">Transfer to Another Department (Within Same District)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select value={transferDeptId} onChange={(e) => setTransferDeptId(e.target.value)} className="civic-input text-xs">
                      <option value="">Select target department...</option>
                      {departments
                        .filter((d) => d.id !== selected.departmentId)
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nameEn}
                          </option>
                        ))}
                    </select>
                    <input
                      type="text"
                      value={transferReason}
                      onChange={(e) => setTransferReason(e.target.value)}
                      placeholder="Mandatory transfer reason..."
                      className="civic-input text-xs"
                    />
                  </div>
                  <button type="button" onClick={handleTransfer} className="px-4 py-1.5 rounded-lg btn-civic-primary !py-1.5 !text-xs">
                    Transfer Complaint
                  </button>
                </div>

                {/* Citizen Messages */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#0F766E]" /> Citizen Communication
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {(selected.messages || []).map((m: any) => (
                      <div key={m.id} className="p-2.5 rounded-lg bg-[var(--civic-surface-2)] text-xs">
                        <div className="flex justify-between font-bold opacity-75">
                          <span>{m.sender?.profile?.fullName || m.sender?.primaryRole}</span>
                          <span>{new Date(m.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="mt-1">{m.message}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatMsg}
                      onChange={(e) => setChatMsg(e.target.value)}
                      placeholder="Reply to citizen..."
                      className="civic-input flex-1 !py-2 text-xs"
                    />
                    <button type="button" onClick={sendReply} className="px-4 py-2 rounded-lg btn-civic-primary !text-xs">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="civic-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-extrabold text-base">Department Complaints ({complaints.length})</h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="civic-input !w-auto !py-1.5 text-xs">
                    <option value="">All Statuses</option>
                    {['SUBMITTED', 'RECEIVED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_INFORMATION', 'RESOLVED', 'ESCALATED', 'REOPENED'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} />
                    <span>Overdue Only</span>
                  </label>
                </div>
              </div>

              {complaints.length === 0 ? (
                <div className="text-xs opacity-65 py-8 text-center">No complaints in your district/department queue matching filters.</div>
              ) : (
                <div className="space-y-2.5">
                  {complaints.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => openComplaint(c.id)}
                      className="p-4 rounded-xl border border-[var(--civic-border)] hover:border-[#0F766E] cursor-pointer flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-[var(--civic-navy)]">{c.complaintNumber}</div>
                        <div className="font-bold text-sm">{c.title}</div>
                        <div className="text-xs opacity-70">
                          {c.locality} · {c.category?.nameEn} · SLA: {c.slaDueAt ? new Date(c.slaDueAt).toLocaleDateString() : '—'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {c.isOverdue && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">Overdue</span>}
                        <StatusBadge status={c.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'officers' && (
          <div className="civic-card p-6 space-y-4">
            <h2 className="font-extrabold text-lg">Department Officers &amp; Directory</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {officers.map((o) => (
                <div key={o.id} className="p-4 rounded-xl border border-[var(--civic-border)] bg-[var(--civic-surface-2)] text-xs space-y-1">
                  <div className="font-extrabold text-sm">{o.fullName || 'Incumbent Verification Required'}</div>
                  <div className="font-semibold text-[var(--civic-navy)]">{o.designation}</div>
                  {o.officialEmail && <div>{o.officialEmail}</div>}
                  {(o.cugPhone || o.officialPhone) && <div>{o.cugPhone || o.officialPhone}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="civic-card p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-extrabold text-lg">Notifications</h2>
              <button
                type="button"
                onClick={async () => {
                  await api.post('/notifications/read-all');
                  loadData();
                }}
                className="text-xs font-bold text-[var(--civic-navy)]"
              >
                Mark All Read
              </button>
            </div>
            <EmailNoticeBanner variant="compact" />
            {notifications.map((n) => (
              <div key={n.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] text-xs">
                <div className="font-bold">{isHi ? n.titleHi : n.titleEn}</div>
                <p className="opacity-75 mt-1">{isHi ? n.bodyHi : n.bodyEn}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'ai' && <NagarSahayakWidget />}

        {tab === 'sessions' && (
          <div className="civic-card p-6 space-y-3">
            <h2 className="font-extrabold text-lg">Active Sessions</h2>
            {sessions.map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-[var(--civic-surface-2)] flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold">{s.userAgent?.slice(0, 65)}</div>
                  <div className="opacity-70">{s.ipAddress} · {new Date(s.lastSeenAt).toLocaleString()}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.delete(`/auth/sessions/${s.id}`);
                    loadData();
                  }}
                  className="px-3 py-1 rounded-lg border border-red-600 text-red-600 font-bold"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
