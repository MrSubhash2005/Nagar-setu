import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock, Search, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { ComplaintTimeline, HistoryItem } from '../components/ComplaintTimeline';

interface TrackData {
  complaintNumber: string;
  title: string;
  locality: string;
  areaType: string;
  status: string;
  priority: string;
  isOverdue: boolean;
  isEscalated: boolean;
  slaDueAt?: string | null;
  createdAt: string;
  district: { code: string; nameEn: string; nameHi: string };
  department?: { code: string; nameEn: string; nameHi: string } | null;
  category: { code: string; nameEn: string; nameHi: string };
  statusHistory: HistoryItem[];
}

export const TrackPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [queryId, setQueryId] = useState(searchParams.get('id') || '');
  const [accessInput, setAccessInput] = useState(searchParams.get('access') || '');
  const [result, setResult] = useState<TrackData | null>(null);
  const [error, setError] = useState('');
  const [requiresAuthHint, setRequiresAuthHint] = useState(false);
  const [loading, setLoading] = useState(false);

  const performLookup = async (id: string, accessToken?: string | null) => {
    const cleaned = id.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    setRequiresAuthHint(false);
    setResult(null);
    try {
      const qs = accessToken ? `?access=${encodeURIComponent(accessToken.trim())}` : '';
      const resp = await api.get(`/complaints/track/${encodeURIComponent(cleaned)}${qs}`);
      setResult(resp.data?.data);
    } catch (err: any) {
      if (err?.response?.status === 401) setRequiresAuthHint(true);
      setError(extractErrorMessage(err, 'Complaint not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('id');
    const accessToken = searchParams.get('access');
    if (initial) setQueryId(initial);
    if (accessToken) setAccessInput(accessToken);
    if (initial) {
      performLookup(initial, accessToken);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryId.trim()) return;
    const nextParams: Record<string, string> = { id: queryId.trim().toUpperCase() };
    if (accessInput.trim()) nextParams.access = accessInput.trim();
    setSearchParams(nextParams);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="civic-card p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--civic-teal)] mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>{isHi ? 'सुरक्षित शिकायत ट्रैकिंग' : 'Token & Auth Protected Tracking'}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">
          {isHi ? 'अपनी शिकायत की स्थिति जांचें' : 'Track Complaint Status'}
        </h1>
        <p className="text-xs opacity-75 mb-5">
          {isHi
            ? 'डेटाबेस-जनित शिकायत आईडी और सुरक्षित एक्सेस टोकन दर्ज करें (या लॉगिन रहते हुए सीधे ट्रैक करें)।'
            : 'Enter your Complaint ID alongside your secure Access Token — or stay logged in to your Citizen/Authority account.'}
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="NS-LKO-2026-000001"
            className="civic-input sm:col-span-5 font-mono uppercase"
          />
          <div className="sm:col-span-5 relative">
            <KeyRound className="w-4 h-4 opacity-50 absolute left-3 top-3" />
            <input
              type="text"
              value={accessInput}
              onChange={(e) => setAccessInput(e.target.value)}
              placeholder={user ? 'Optional (Signed in)' : 'Tracking access token'}
              className="civic-input !pl-9 font-mono text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 px-5 py-2.5 rounded-xl btn-civic-primary text-sm inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? '...' : isHi ? 'ट्रैक' : 'Track'}</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="civic-card p-4 border-l-4 border-l-red-600 text-sm text-red-700 dark:text-red-400 space-y-2">
          <div>{error}</div>
          {requiresAuthHint && !user && (
            <div className="pt-1">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--civic-primary)] hover:underline">
                <Lock className="w-3.5 h-3.5" />
                <span>{isHi ? 'अपनी शिकायत देखने के लिए लॉगिन करें →' : 'Sign in to view your registered complaints →'}</span>
              </Link>
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="civic-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--civic-border)] pb-4">
            <div>
              <div className="font-mono text-sm font-extrabold text-[var(--civic-navy)]">{result.complaintNumber}</div>
              <h2 className="text-xl font-extrabold mt-1">{result.title}</h2>
              <div className="text-xs opacity-75 mt-1">
                {isHi ? result.district.nameHi : result.district.nameEn} · {result.locality} ({result.areaType}) ·{' '}
                {result.department ? (isHi ? result.department.nameHi : result.department.nameEn) : 'Review Queue'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={result.status} />
              {(result as any).authorizedLinkVerified && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--civic-primary)]/15 text-[var(--civic-primary)]">
                  Verified Email Link
                </span>
              )}
              {result.isOverdue && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                  {isHi ? 'अवधि पार' : 'Overdue'}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
              <span className="opacity-65 block">{isHi ? 'श्रेणी' : 'Category'}</span>
              <strong>{isHi ? result.category.nameHi : result.category.nameEn}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
              <span className="opacity-65 block">{isHi ? 'दर्ज तिथि' : 'Submitted On'}</span>
              <strong>{new Date(result.createdAt).toLocaleString()}</strong>
            </div>
            <div className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
              <span className="opacity-65 block">{isHi ? 'प्लेटफ़ॉर्म लक्ष्य SLA' : 'Platform SLA Target'}</span>
              <strong>{result.slaDueAt ? new Date(result.slaDueAt).toLocaleDateString() : '—'}</strong>
            </div>
          </div>

          <ComplaintTimeline currentStatus={result.status} history={result.statusHistory} />
        </div>
      )}
    </div>
  );
};
