import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Bot,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FolderKanban,
  Home,
  Mail,
  MessageSquare,
  Paperclip,
  Send,
  Shield,
  Sparkles,
  Star,
  UserCog,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, extractErrorMessage } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';
import { MapPicker } from '../../components/MapPicker';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { CONFIRMATION_NOTICE_EN, CONFIRMATION_NOTICE_HI, EmailNoticeBanner } from '../../components/EmailNoticeBanner';
import { NagarSahayakWidget } from '../../components/NagarSahayakWidget';

export const CitizenDashboard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'overview';
  const [tab, setTab] = useState<'overview' | 'raise' | 'complaints' | 'notifications' | 'ai' | 'profile'>(
    (['overview', 'raise', 'complaints', 'notifications', 'ai', 'profile'].includes(initialTab)
      ? initialTab
      : 'overview') as any
  );

  const [complaints, setComplaints] = useState<any[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [districts, setDistricts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any>({ tehsils: [], blocks: [], wards: [], gramPanchayats: [] });
  const [sessions, setSessions] = useState<any[]>([]);

  // Raise form state
  const [form, setForm] = useState({
    districtId: searchParams.get('district') || user?.district?.id || '',
    areaType: 'URBAN' as 'URBAN' | 'RURAL',
    tehsilId: '',
    blockId: '',
    wardId: '',
    gramPanchayatId: '',
    locality: '',
    categoryId: '',
    title: '',
    description: '',
    manualAddress: '',
    latitude: null as number | null,
    longitude: null as number | null,
    gpsConsentGranted: false,
    preferredLanguage: (i18n.language === 'hi' ? 'hi' : 'en') as 'en' | 'hi',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);
  const [duplicateHits, setDuplicateHits] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [lastEmailNotice, setLastEmailNotice] = useState<{ sent: boolean; message: string } | null>(null);

  // Complaint detail interaction
  const [chatMsg, setChatMsg] = useState('');
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comment: '',
    isSatisfied: true,
    incompleteResolution: false,
    reopenRequested: false,
  });

  // Profile & security state
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    preferredLanguage: user?.preferredLanguage || 'en',
    address: user?.address || '',
    districtId: user?.district?.id || '',
  });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [privacyReq, setPrivacyReq] = useState({ reason: '', details: '' });

  const loadComplaints = useCallback(async () => {
    try {
      const resp = await api.get('/complaints?limit=50');
      setComplaints(resp.data?.data || []);
    } catch {
      // ignore
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const resp = await api.get('/notifications');
      setNotifications(resp.data?.data?.items || []);
      setUnreadCount(resp.data?.data?.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const resp = await api.get('/auth/sessions');
      setSessions(resp.data?.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadComplaints();
    loadNotifications();
    loadSessions();
    api.get('/districts').then((r) => {
      const list = r.data?.data || [];
      setDistricts(list);
      setForm((f) => ({
        ...f,
        districtId: f.districtId || user?.district?.id || (list[0]?.id ?? ''),
      }));
    });
    api.get('/departments/categories').then((r) => {
      const cats = r.data?.data || [];
      setCategories(cats);
      setForm((f) => ({ ...f, categoryId: f.categoryId || (cats[0]?.id ?? '') }));
    });
  }, [loadComplaints, loadNotifications, loadSessions, user?.district?.id]);

  useEffect(() => {
    if (!form.districtId) return;
    api.get(`/locations/${form.districtId}`).then((r) => {
      setLocations(r.data?.data || { tehsils: [], blocks: [], wards: [], gramPanchayats: [] });
    });
  }, [form.districtId]);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, { withCredentials: true });
    socket.on('notification:new', () => {
      loadNotifications();
      loadComplaints();
    });
    socket.on('complaint:updated', () => {
      loadComplaints();
    });
    return () => {
      socket.disconnect();
    };
  }, [loadComplaints, loadNotifications]);

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const openComplaintDetail = async (id: string) => {
    try {
      const resp = await api.get(`/complaints/${id}`);
      setSelectedComplaint(resp.data?.data);
      switchTab('complaints');
    } catch (err) {
      toast('error', 'Error', extractErrorMessage(err));
    }
  };

  const runAiAssist = async () => {
    if (!form.description && !form.title) {
      toast('warning', isHi ? 'विवरण लिखें' : 'Enter title or description first');
      return;
    }
    try {
      const [clsResp, dupResp] = await Promise.all([
        api.post('/ai/classify', {
          title: form.title,
          text: form.description || form.title,
          areaType: form.areaType,
          language: isHi ? 'hi' : 'en',
        }),
        form.districtId && form.title && form.description
          ? api.post('/ai/duplicates', {
              districtId: form.districtId,
              title: form.title,
              description: form.description,
              locality: form.locality,
            })
          : Promise.resolve({ data: { data: { matches: [] } } }),
      ]);
      const cls = clsResp.data?.data;
      setAiSuggestion(cls);
      setDuplicateHits(dupResp.data?.data?.matches || []);

      const matchedCat = categories.find((c) => c.code === cls.predicted_category);
      if (matchedCat) {
        setForm((f) => ({ ...f, categoryId: matchedCat.id }));
      }
      toast('info', 'NAGAR SAHAYAK AI', `Suggested category: ${cls.predicted_category} (${cls.recommended_department_code})`);
    } catch (err) {
      toast('error', 'AI Assist Error', extractErrorMessage(err));
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const resp = await api.post('/complaints', {
        ...form,
        tehsilId: form.tehsilId || null,
        blockId: form.blockId || null,
        wardId: form.wardId || null,
        gramPanchayatId: form.gramPanchayatId || null,
        priority: aiSuggestion?.recommended_priority || 'MEDIUM',
      });
      const created = resp.data?.data;

      if (photoFile) {
        const fd = new FormData();
        fd.append('file', photoFile);
        fd.append('complaintId', created.id);
        fd.append('bucket', 'complaint-photos');
        fd.append('kind', 'CITIZEN_PHOTO');
        await api.post('/attachments/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      if (docFile) {
        const fd = new FormData();
        fd.append('file', docFile);
        fd.append('complaintId', created.id);
        fd.append('bucket', 'complaint-documents');
        fd.append('kind', 'CITIZEN_DOCUMENT');
        await api.post('/attachments/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }

      toast('success', isHi ? 'शिकायत दर्ज हुई!' : 'Complaint Registered!', `ID: ${created.complaintNumber}`);
      setLastEmailNotice({
        sent: true,
        message: isHi
          ? `शिकायत ${created.complaintNumber} सुरक्षित दर्ज हो गई है। ${CONFIRMATION_NOTICE_HI} कृपया नीचे अपनी शिकायत आईडी और सुरक्षित ट्रैकिंग लिंक संभाल कर रखें।`
          : `Complaint registered (${created.complaintNumber}). ${CONFIRMATION_NOTICE_EN} Keep your Complaint ID and secure tracking link below.`,
      });
      setForm((f) => ({
        ...f,
        locality: '',
        title: '',
        description: '',
        manualAddress: '',
        latitude: null,
        longitude: null,
        gpsConsentGranted: false,
      }));
      setPhotoFile(null);
      setDocFile(null);
      setAiSuggestion(null);
      setDuplicateHits([]);
      await loadComplaints();
      await openComplaintDetail(created.id);
    } catch (err) {
      toast('error', 'Submission Failed', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const sendComplaintMessage = async () => {
    if (!selectedComplaint || !chatMsg.trim()) return;
    try {
      await api.post(`/messages/${selectedComplaint.id}`, { message: chatMsg });
      setChatMsg('');
      const resp = await api.get(`/complaints/${selectedComplaint.id}`);
      setSelectedComplaint(resp.data?.data);
    } catch (err) {
      toast('error', 'Error', extractErrorMessage(err));
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    try {
      await api.post(`/feedback/complaint/${selectedComplaint.id}`, feedbackForm);
      toast('success', isHi ? 'फीडबैक सहेजा गया' : 'Feedback Saved');
      const resp = await api.get(`/complaints/${selectedComplaint.id}`);
      setSelectedComplaint(resp.data?.data);
      loadComplaints();
    } catch (err) {
      toast('error', 'Feedback Error', extractErrorMessage(err));
    }
  };

  const downloadSignedAttachment = async (attachmentId: string) => {
    try {
      const resp = await api.get(`/attachments/${attachmentId}/signed-url`);
      const url = resp.data?.data?.url;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toast('error', 'Attachment Error', extractErrorMessage(err));
    }
  };

  const totalCount = complaints.length;
  const resolvedCount = complaints.filter((c) => ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'].includes(c.status)).length;
  const inProgressCount = complaints.filter((c) => c.status === 'IN_PROGRESS').length;
  const pendingCount = totalCount - resolvedCount - inProgressCount;
  const activeDistrictObj = districts.find((d) => d.id === form.districtId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar */}
      <aside className="lg:col-span-3 space-y-2">
        <div className="civic-card p-4 space-y-3">
          <div className="border-b border-[var(--civic-border)] pb-3">
            <div className="text-xs font-bold uppercase opacity-60">{isHi ? 'नागरिक पोर्टल' : 'Citizen Portal'}</div>
            <div className="font-extrabold text-base truncate">{user?.fullName}</div>
            <div className="text-xs opacity-70 truncate">
              {user?.district ? (isHi ? user.district.nameHi : user.district.nameEn) : ''}
            </div>
          </div>

          <div className="flex lg:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'overview', label: isHi ? 'डैशबोर्ड' : 'Overview', icon: <Home className="w-4 h-4" /> },
              { id: 'raise', label: isHi ? 'शिकायत दर्ज करें' : 'Raise Complaint', icon: <FilePlus2 className="w-4 h-4" /> },
              { id: 'complaints', label: isHi ? 'मेरी शिकायतें' : 'My Complaints', icon: <FolderKanban className="w-4 h-4" />, badge: totalCount },
              { id: 'notifications', label: isHi ? 'सूचनाएं' : 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
              { id: 'ai', label: 'NAGAR SAHAYAK AI', icon: <Bot className="w-4 h-4" /> },
              { id: 'profile', label: isHi ? 'प्रोफ़ाइल व सुरक्षा' : 'Profile & Sessions', icon: <UserCog className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id as any)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  tab === item.id
                    ? 'bg-[var(--civic-primary)] text-white shadow-sm'
                    : 'hover:bg-[var(--civic-surface-2)] opacity-85'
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

      {/* Main Content */}
      <main className="lg:col-span-9 space-y-6">
        {tab === 'overview' && (
          <>
            <div className="civic-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold">
                  {isHi ? `नमस्ते, ${user?.fullName}` : `Welcome, ${user?.fullName}`}
                </h1>
                <p className="text-xs opacity-75 mt-1">
                  {isHi ? 'चयनित जिला: ' : 'Selected District: '}
                  <strong>{user?.district ? (isHi ? user.district.nameHi : user.district.nameEn) : '—'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchTab('raise')}
                className="px-5 py-2.5 rounded-full btn-civic-primary !text-xs inline-flex items-center gap-2"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{t('hero.raiseBtn')}</span>
              </button>
            </div>

            <EmailNoticeBanner
              prefix={isHi ? 'नागरिक सूचना:' : 'Citizen Notice:'}
              suffix={
                isHi
                  ? 'आपकी सभी शिकायतों के ट्रैकिंग लिंक और स्थिति यहीं सुरक्षित हैं।'
                  : 'Your Complaint IDs, status updates, and secure tracking links remain saved here.'
              }
              variant="compact"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="civic-card p-4">
                <div className="font-display text-2xl font-extrabold text-[var(--civic-navy)]">{totalCount}</div>
                <div className="text-xs opacity-70">{t('stats.complaintsFiled')}</div>
              </div>
              <div className="civic-card p-4">
                <div className="font-display text-2xl font-extrabold text-[#8957FF]">{pendingCount}</div>
                <div className="text-xs opacity-70">{t('stats.pending')}</div>
              </div>
              <div className="civic-card p-4">
                <div className="font-display text-2xl font-extrabold text-[#0F766E]">{inProgressCount}</div>
                <div className="text-xs opacity-70">{t('stats.inProgress')}</div>
              </div>
              <div className="civic-card p-4">
                <div className="font-display text-2xl font-extrabold text-[#15803D]">{resolvedCount}</div>
                <div className="text-xs opacity-70">{t('stats.resolved')}</div>
              </div>
            </div>

            <div className="civic-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-extrabold text-base">{isHi ? 'हाल की शिकायतें' : 'Recent Complaints'}</h2>
                <button type="button" onClick={() => switchTab('complaints')} className="text-xs font-bold text-[var(--civic-navy)]">
                  {isHi ? 'सभी देखें →' : 'View All →'}
                </button>
              </div>
              {complaints.length === 0 ? (
                <p className="text-xs opacity-70 py-6 text-center">
                  {isHi ? 'आपने अभी तक कोई शिकायत दर्ज नहीं की है।' : 'You have not filed any complaints yet.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {complaints.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openComplaintDetail(c.id)}
                      className="w-full text-left p-3.5 rounded-xl bg-[var(--civic-surface-2)] hover:border-[var(--civic-navy)] border border-transparent flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-[var(--civic-navy)]">{c.complaintNumber}</div>
                        <div className="font-bold text-sm">{c.title}</div>
                        <div className="text-[11px] opacity-70">
                          {isHi ? c.district?.nameHi : c.district?.nameEn} · {c.department ? (isHi ? c.department.nameHi : c.department.nameEn) : 'Supervisor Review Queue'}
                        </div>
                      </div>
                      <StatusBadge status={c.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'raise' && (
          <div className="civic-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--civic-border)] pb-4">
              <div>
                <h1 className="text-xl font-extrabold">{t('complaint.raiseTitle')}</h1>
                <p className="text-xs opacity-70">
                  {isHi
                    ? 'स्थायी जिला शिकायत आईडी डेटाबेस से सुरक्षित रूप से बनाई जाएगी।'
                    : 'Your complaint receives a permanent, unique PostgreSQL-generated Complaint ID.'}
                </p>
              </div>
              <button
                type="button"
                onClick={runAiAssist}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('complaint.aiAssistBtn')}</span>
              </button>
            </div>

            {aiSuggestion && (
              <div className="p-3.5 rounded-xl bg-[#0F766E]/10 border border-[#0F766E]/25 text-xs space-y-1">
                <div className="font-bold text-[#0F766E]">
                  NAGAR SAHAYAK AI Suggestion ({aiSuggestion.model_version})
                </div>
                <div>
                  Predicted Category: <strong>{aiSuggestion.predicted_category}</strong> · Recommended Dept:{' '}
                  <strong>{aiSuggestion.recommended_department_code}</strong> · Suggested Priority:{' '}
                  <strong>{aiSuggestion.recommended_priority}</strong>
                </div>
                {aiSuggestion.missing_information_hints?.length > 0 && (
                  <div className="text-amber-700 dark:text-amber-300">
                    Hint: {aiSuggestion.missing_information_hints.join(' ')}
                  </div>
                )}
              </div>
            )}

            {duplicateHits.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 text-xs space-y-1">
                <div className="font-bold text-amber-800 dark:text-amber-300">
                  Possible Similar Open Complaints in This District:
                </div>
                {duplicateHits.map((d) => (
                  <div key={d.id}>
                    <strong>{d.complaint_number}</strong> — {d.title} ({Math.round(d.similarity * 100)}% match)
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmitComplaint} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">{t('complaint.district')} *</label>
                  <select
                    value={form.districtId}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        districtId: e.target.value,
                        tehsilId: '',
                        blockId: '',
                        wardId: '',
                        gramPanchayatId: '',
                      }))
                    }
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
                  <label className="block text-xs font-bold mb-1">{t('complaint.areaType')} *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['URBAN', 'RURAL'] as const).map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, areaType: area }))}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                          form.areaType === area
                            ? 'bg-[var(--civic-primary)] text-white border-[var(--civic-primary)]'
                            : 'border-[var(--civic-border)] bg-[var(--civic-surface-2)]'
                        }`}
                      >
                        {area === 'URBAN' ? t('complaint.urban') : t('complaint.rural')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {form.areaType === 'URBAN' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('complaint.ward')}</label>
                    <select
                      value={form.wardId}
                      onChange={(e) => setForm((f) => ({ ...f, wardId: e.target.value }))}
                      className="civic-input"
                    >
                      <option value="">
                        {locations.wards.length > 0
                          ? 'Select verified ward (or enter locality below)'
                          : 'Ward list pending verification — enter Ward in Locality below'}
                      </option>
                      {locations.wards.map((w: any) => (
                        <option key={w.id} value={w.id}>
                          {w.wardNumber} — {isHi ? w.nameHi : w.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('complaint.locality')} *</label>
                    <input
                      type="text"
                      required
                      value={form.locality}
                      onChange={(e) => setForm((f) => ({ ...f, locality: e.target.value }))}
                      placeholder={isHi ? 'वार्ड / मोहल्ला / सेक्टर' : 'Ward / Mohalla / Colony'}
                      className="civic-input"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('complaint.tehsil')}</label>
                    <select
                      value={form.tehsilId}
                      onChange={(e) => setForm((f) => ({ ...f, tehsilId: e.target.value }))}
                      className="civic-input"
                    >
                      <option value="">Select Tehsil</option>
                      {locations.tehsils.map((th: any) => (
                        <option key={th.id} value={th.id}>
                          {isHi ? th.nameHi : th.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('complaint.block')}</label>
                    <select
                      value={form.blockId}
                      onChange={(e) => setForm((f) => ({ ...f, blockId: e.target.value }))}
                      className="civic-input"
                    >
                      <option value="">Select Block</option>
                      {locations.blocks.map((b: any) => (
                        <option key={b.id} value={b.id}>
                          {isHi ? b.nameHi : b.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('complaint.locality')} *</label>
                    <input
                      type="text"
                      required
                      value={form.locality}
                      onChange={(e) => setForm((f) => ({ ...f, locality: e.target.value }))}
                      placeholder={isHi ? 'ग्राम पंचायत / गांव' : 'Gram Panchayat / Village'}
                      className="civic-input"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">{t('complaint.category')} *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="civic-input"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isHi ? c.nameHi : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('auth.language')}</label>
                  <select
                    value={form.preferredLanguage}
                    onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value as 'en' | 'hi' }))}
                    className="civic-input"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t('complaint.title')} *</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder={isHi ? 'समस्या का संक्षिप्त शीर्षक' : 'Brief summary title of the problem'}
                  className="civic-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t('complaint.description')} *</label>
                <textarea
                  required
                  minLength={15}
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder={
                    isHi
                      ? 'विस्तार से बताएं कि समस्या कहाँ है, कब से है और क्या असर पड़ रहा है...'
                      : 'Describe the issue clearly (at least 15 characters)...'
                  }
                  className="civic-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t('complaint.manualAddress')} *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={form.manualAddress}
                  onChange={(e) => setForm((f) => ({ ...f, manualAddress: e.target.value }))}
                  placeholder={isHi ? 'पूरा पता और निकटतम पहचान चिन्ह' : 'Street, landmark, pin code'}
                  className="civic-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-2">{t('complaint.gpsOptional')}</label>
                <MapPicker
                  centerLat={activeDistrictObj?.latitude || 26.8467}
                  centerLng={activeDistrictObj?.longitude || 80.9462}
                  latitude={form.latitude}
                  longitude={form.longitude}
                  onSelect={(lat, lng, consent) =>
                    setForm((f) => ({ ...f, latitude: lat, longitude: lng, gpsConsentGranted: consent }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">{t('complaint.uploadPhoto')}</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="civic-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('complaint.uploadDoc')}</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="civic-input text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl btn-civic-primary disabled:opacity-60"
              >
                {submitting ? (isHi ? 'दर्ज हो रहा है...' : 'Submitting...') : t('complaint.submitBtn')}
              </button>
            </form>
          </div>
        )}

        {tab === 'complaints' && (
          <div className="space-y-6">
            {selectedComplaint && (
              <div className="civic-card p-6 space-y-5 border-t-4 border-t-[var(--civic-primary)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-extrabold text-[var(--civic-navy)]">
                      {selectedComplaint.complaintNumber}
                    </div>
                    <h2 className="text-xl font-extrabold">{selectedComplaint.title}</h2>
                    <div className="text-xs opacity-75">
                      {selectedComplaint.district.nameEn} · {selectedComplaint.department?.nameEn || 'Supervisor Review Queue'} ·{' '}
                      {selectedComplaint.category.nameEn}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selectedComplaint.status} />
                    <button
                      type="button"
                      onClick={() => setSelectedComplaint(null)}
                      className="text-xs px-3 py-1 rounded-lg border border-[var(--civic-border)]"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <p className="text-sm opacity-85 bg-[var(--civic-surface-2)] p-3.5 rounded-xl">
                  {selectedComplaint.description}
                </p>

                {lastEmailNotice && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                      lastEmailNotice.sent
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 text-amber-900 dark:text-amber-300'
                    }`}
                  >
                    <Mail className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{lastEmailNotice.message}</span>
                  </div>
                )}

                {selectedComplaint.trackingAccessToken && (
                  <div className="p-3 rounded-xl bg-[var(--civic-surface-2)] border border-[var(--civic-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="opacity-80">
                      <strong>{isHi ? 'सुरक्षित ट्रैकिंग लिंक:' : 'Secure Tracking Link:'}</strong>{' '}
                      <code className="font-mono">{`/track?id=${selectedComplaint.complaintNumber}&access=${selectedComplaint.trackingAccessToken.slice(0, 10)}...`}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/track?id=${selectedComplaint.complaintNumber}&access=${selectedComplaint.trackingAccessToken}`;
                        navigator.clipboard.writeText(url);
                        toast('info', isHi ? 'लिंक कॉपी हो गया' : 'Secure Tracking Link Copied');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--civic-border)] bg-[var(--civic-surface)] font-bold hover:border-[var(--civic-primary)]"
                    >
                      <Copy className="w-3.5 h-3.5" /> {isHi ? 'लिंक कॉपी करें' : 'Copy Secure Link'}
                    </button>
                  </div>
                )}

                <ComplaintTimeline currentStatus={selectedComplaint.status} history={selectedComplaint.statusHistory || []} />

                {/* Attachments (Signed Private URLs) */}
                {selectedComplaint.attachments?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase opacity-70">Attachments &amp; Resolution Evidence</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedComplaint.attachments.map((att: any) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => downloadSignedAttachment(att.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--civic-border)] text-xs font-semibold hover:bg-[var(--civic-surface-2)]"
                        >
                          <Paperclip className="w-3.5 h-3.5 text-[var(--civic-primary)]" />
                          <span>{att.originalName}</span>
                          <span className="text-[10px] opacity-60">({att.kind})</span>
                          <Download className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Citizen-Authority Messaging */}
                <div className="border-t border-[var(--civic-border)] pt-4 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#0F766E]" />
                    <span>{isHi ? 'विभाग संवाद' : 'Department Communication'}</span>
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(selectedComplaint.messages || []).length === 0 ? (
                      <div className="text-xs opacity-60">{isHi ? 'अभी कोई संदेश नहीं।' : 'No messages yet.'}</div>
                    ) : (
                      selectedComplaint.messages.map((m: any) => (
                        <div key={m.id} className="p-2.5 rounded-lg bg-[var(--civic-surface-2)] text-xs">
                          <div className="flex justify-between font-bold opacity-75">
                            <span>{m.sender?.profile?.fullName || m.sender?.primaryRole}</span>
                            <span>{new Date(m.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1">{m.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatMsg}
                      onChange={(e) => setChatMsg(e.target.value)}
                      placeholder={isHi ? 'विभाग को संदेश लिखें...' : 'Send message to assigned department...'}
                      className="civic-input flex-1 !py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={sendComplaintMessage}
                      className="px-4 py-2 rounded-lg btn-civic-primary !text-xs inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Citizen Feedback & Reopen */}
                {['RESOLVED', 'CITIZEN_FEEDBACK'].includes(selectedComplaint.status) && (
                  <form onSubmit={submitFeedback} className="border-t border-[var(--civic-border)] pt-4 space-y-3">
                    <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-[#F4A340]" />
                      <span>{isHi ? 'समाधान पर अपनी प्रतिक्रिया दें' : 'Submit Resolution Feedback'}</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-bold mb-1">Rating (1–5)</label>
                        <select
                          value={feedbackForm.rating}
                          onChange={(e) => setFeedbackForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                          className="civic-input"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} Stars</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col justify-center gap-1.5">
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={feedbackForm.isSatisfied}
                            onChange={(e) => setFeedbackForm((f) => ({ ...f, isSatisfied: e.target.checked }))}
                          />
                          <span>Satisfied with resolution</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-red-700 dark:text-red-400">
                          <input
                            type="checkbox"
                            checked={feedbackForm.reopenRequested}
                            onChange={(e) =>
                              setFeedbackForm((f) => ({
                                ...f,
                                reopenRequested: e.target.checked,
                                incompleteResolution: e.target.checked,
                                isSatisfied: e.target.checked ? false : f.isSatisfied,
                              }))
                            }
                          />
                          <span>Report incomplete work &amp; request reopen</span>
                        </label>
                      </div>
                    </div>
                    <textarea
                      value={feedbackForm.comment}
                      onChange={(e) => setFeedbackForm((f) => ({ ...f, comment: e.target.value }))}
                      placeholder="Write your feedback or reopen reason..."
                      className="civic-input text-xs"
                    />
                    <button type="submit" className="px-5 py-2 rounded-lg bg-[#15803D] text-white text-xs font-bold">
                      {feedbackForm.reopenRequested ? 'Request Reopen' : 'Submit Feedback & Close'}
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className="civic-card p-5 space-y-3">
              <h2 className="font-extrabold text-base">{isHi ? 'मेरी सभी शिकायतें' : 'My Complaint History'}</h2>
              {complaints.length === 0 ? (
                <div className="text-xs opacity-65 py-6 text-center">No complaints filed yet.</div>
              ) : (
                <div className="space-y-2.5">
                  {complaints.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => openComplaintDetail(c.id)}
                      className="p-4 rounded-xl border border-[var(--civic-border)] hover:border-[var(--civic-navy)] cursor-pointer flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-[var(--civic-navy)]">{c.complaintNumber}</div>
                        <div className="font-bold text-sm">{c.title}</div>
                        <div className="text-xs opacity-70">
                          {new Date(c.createdAt).toLocaleString()} · {c.department?.nameEn || 'Review Queue'}
                        </div>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="civic-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">{isHi ? 'सूचनाएं' : 'Notifications'}</h2>
              <button
                type="button"
                onClick={async () => {
                  await api.post('/notifications/read-all');
                  loadNotifications();
                }}
                className="text-xs font-bold text-[var(--civic-navy)] hover:underline"
              >
                {isHi ? 'सभी पढ़ा हुआ चिह्नित करें' : 'Mark All Read'}
              </button>
            </div>
            <EmailNoticeBanner variant="compact" />
            {notifications.length === 0 ? (
              <div className="text-xs opacity-65 py-8 text-center">No notifications yet.</div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl border ${
                      n.isRead ? 'border-[var(--civic-border)]' : 'border-[var(--civic-primary)] bg-[#8957FF]/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm">{isHi ? n.titleHi : n.titleEn}</strong>
                      <span className="text-[11px] opacity-65">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs opacity-80 mt-1">{isHi ? n.bodyHi : n.bodyEn}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'ai' && (
          <NagarSahayakWidget
            onApplyDraft={(draft) => {
              const cat = categories.find((c) => c.code === draft.suggestedCategoryCode);
              if (cat) setForm((f) => ({ ...f, categoryId: cat.id }));
              switchTab('raise');
              toast('info', 'AI Suggestion Applied');
            }}
          />
        )}

        {tab === 'profile' && (
          <div className="space-y-6">
            <div className="civic-card p-6 space-y-4">
              <h2 className="font-extrabold text-lg">{isHi ? 'प्रोफ़ाइल और भाषा सेटिंग्स' : 'Profile & Language Settings'}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Full Name"
                  className="civic-input"
                />
                <select
                  value={profileForm.preferredLanguage}
                  onChange={(e) => setProfileForm((p) => ({ ...p, preferredLanguage: e.target.value as 'en' | 'hi' }))}
                  className="civic-input"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Address"
                className="civic-input"
              />
              <button
                type="button"
                onClick={async () => {
                  await api.patch('/users/profile', profileForm);
                  i18n.changeLanguage(profileForm.preferredLanguage);
                  localStorage.setItem('ns_lang', profileForm.preferredLanguage);
                  await refreshUser();
                  toast('success', 'Profile Updated');
                }}
                className="px-5 py-2 rounded-lg btn-civic-primary !text-xs inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Profile
              </button>
            </div>

            <div className="civic-card p-6 space-y-4">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#0F766E]" />
                <span>{isHi ? 'सक्रिय सत्र प्रबंधन' : 'Active Sessions'}</span>
              </h2>
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div key={s.id} className="p-3 rounded-xl bg-[var(--civic-surface-2)] flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold">
                        {s.userAgent?.slice(0, 60) || 'Browser Session'}{' '}
                        {s.isCurrent && <span className="text-emerald-700 font-extrabold">(Current)</span>}
                      </div>
                      <div className="opacity-70">
                        IP: {s.ipAddress || 'local'} · Last Active: {new Date(s.lastSeenAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/auth/sessions/${s.id}`);
                        loadSessions();
                        toast('info', 'Session Revoked');
                      }}
                      className="px-3 py-1 rounded-lg border border-red-600 text-red-600 font-bold"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h2 className="font-extrabold text-base">Change Password</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Current password"
                  className="civic-input"
                />
                <input
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="New strong password"
                  className="civic-input"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post('/users/change-password', pwdForm);
                    setPwdForm({ currentPassword: '', newPassword: '' });
                    toast('success', 'Password changed');
                  } catch (err) {
                    toast('error', 'Failed', extractErrorMessage(err));
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-bold"
              >
                Update Password
              </button>
            </div>

            <div className="civic-card p-6 space-y-3">
              <h2 className="font-extrabold text-base">Privacy &amp; Account Requests</h2>
              <input
                type="text"
                value={privacyReq.reason}
                onChange={(e) => setPrivacyReq((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Reason (e.g., Data correction or account deactivation request)"
                className="civic-input"
              />
              <textarea
                value={privacyReq.details}
                onChange={(e) => setPrivacyReq((p) => ({ ...p, details: e.target.value }))}
                placeholder="Additional details..."
                className="civic-input"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post('/users/account-request', privacyReq);
                    setPrivacyReq({ reason: '', details: '' });
                    toast('success', 'Request submitted to Admin');
                  } catch (err) {
                    toast('error', 'Error', extractErrorMessage(err));
                  }
                }}
                className="px-4 py-2 rounded-lg border border-[var(--civic-navy)] text-[var(--civic-navy)] text-xs font-bold"
              >
                Submit Privacy Request
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
