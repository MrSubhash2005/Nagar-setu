import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, ExternalLink, MapPin, Phone, Mail, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface DistrictSummary {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  urbanLocalBodyName?: string;
  officialPortalUrl: string;
  division: { nameEn: string; nameHi: string };
  _count: { tehsils: number; blocks: number; departments: number; officers: number; complaints: number };
}

interface DistrictDetail {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  introEn: string;
  introHi: string;
  historyEn: string;
  historyHi: string;
  officialPortalUrl: string;
  municipalPortalUrl?: string;
  collectorateAddress?: string;
  dmEmail?: string;
  dmPhone?: string;
  cdoEmail?: string;
  cdoPhone?: string;
  urbanLocalBodyName?: string;
  helplineNumbers?: Record<string, string>;
  importantLocations?: Array<{ nameEn: string; nameHi: string; type: string; address: string }>;
  division: { nameEn: string; nameHi: string; headquarters: string };
  tehsils: Array<{ id: string; nameEn: string; nameHi: string; sdmPhone?: string; sdmEmail?: string }>;
  blocks: Array<{ id: string; nameEn: string; nameHi: string; bdoPhone?: string; bdoEmail?: string }>;
  wards: Array<{ id: string; wardNumber: string; nameEn: string; nameHi: string }>;
  gramPanchayats: Array<{ id: string; nameEn: string; nameHi: string }>;
  departments: Array<{
    id: string;
    code: string;
    nameEn: string;
    nameHi: string;
    officialEmail?: string;
    officialPhone?: string;
    verificationStatus: string;
  }>;
  officers: Array<{
    id: string;
    fullName?: string;
    designation: string;
    designationHi?: string;
    recordCategory?: string;
    constituency?: string;
    officialEmail?: string;
    officialPhone?: string;
    cugPhone?: string;
    verificationStatus: string;
  }>;
  stats: { totalComplaints: number; resolvedComplaints: number; pendingComplaints: number };
}

export const DistrictsPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const [districts, setDistricts] = useState<DistrictSummary[]>([]);
  const [detail, setDetail] = useState<DistrictDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (slug) {
      api
        .get(`/districts/${slug}`)
        .then((r) => setDetail(r.data?.data))
        .catch(() => setDetail(null))
        .finally(() => setLoading(false));
    } else {
      api
        .get('/districts')
        .then((r) => setDistricts(r.data?.data || []))
        .catch(() => setDistricts([]))
        .finally(() => setLoading(false));
    }
  }, [slug]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm opacity-70">Loading district data...</div>;
  }

  if (slug && detail) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="civic-card p-6 sm:p-8 flex flex-col lg:flex-row justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[var(--civic-primary)] text-white font-mono text-xs font-bold">
                {detail.code}
              </span>
              <span className="text-xs font-semibold opacity-75">
                {isHi ? detail.division.nameHi : detail.division.nameEn}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold">{isHi ? detail.nameHi : detail.nameEn}</h1>
            <p className="text-sm opacity-80 leading-relaxed">{isHi ? detail.introHi : detail.introEn}</p>
            <p className="text-xs opacity-70 leading-relaxed">{isHi ? detail.historyHi : detail.historyEn}</p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs font-bold">
              <a
                href={detail.officialPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg btn-civic-primary"
              >
                <span>{isHi ? 'आधिकारिक जिला पोर्टल' : 'Official District Portal'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {detail.municipalPortalUrl && (
                <a
                  href={detail.municipalPortalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--civic-navy)] text-[var(--civic-navy)]"
                >
                  <span>{detail.urbanLocalBodyName || 'Nagar Nigam'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link
                to={`/citizen/dashboard?tab=raise&district=${detail.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--civic-teal)] text-white"
              >
                <span>{isHi ? 'इस जिले में शिकायत दर्ज करें' : 'Raise Complaint in District'}</span>
              </Link>
            </div>
          </div>

          <div className="lg:w-80 space-y-3 shrink-0">
            <div className="p-4 rounded-xl bg-[var(--civic-surface-2)] text-xs space-y-1.5">
              <div className="font-extrabold text-sm mb-2">
                {isHi ? 'कलेक्ट्रेट एवं संपर्क' : 'Collectorate & Contacts'}
              </div>
              {detail.collectorateAddress && (
                <div className="flex gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0 text-[var(--civic-primary)]" />
                  <span>{detail.collectorateAddress}</span>
                </div>
              )}
              {detail.dmEmail && (
                <div className="flex gap-1.5">
                  <Mail className="w-4 h-4 shrink-0 text-[#0F766E]" />
                  <span>DM: {detail.dmEmail}</span>
                </div>
              )}
              {detail.dmPhone && (
                <div className="flex gap-1.5">
                  <Phone className="w-4 h-4 shrink-0 text-[#E87722]" />
                  <span>{detail.dmPhone}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--civic-surface-2)]">
                <div className="font-extrabold text-lg">{detail.stats.totalComplaints}</div>
                <div className="text-[10px] opacity-70">{isHi ? 'कुल' : 'Total'}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--civic-surface-2)]">
                <div className="font-extrabold text-lg text-[#15803D]">{detail.stats.resolvedComplaints}</div>
                <div className="text-[10px] opacity-70">{isHi ? 'हल' : 'Resolved'}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--civic-surface-2)]">
                <div className="font-extrabold text-lg text-[#E87722]">{detail.stats.pendingComplaints}</div>
                <div className="text-[10px] opacity-70">{isHi ? 'लंबित' : 'Pending'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tehsils & Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="civic-card p-6">
            <h2 className="font-extrabold text-lg mb-3">
              {isHi ? `तहसीलें (${detail.tehsils.length})` : `Tehsils (${detail.tehsils.length})`}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {detail.tehsils.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[var(--civic-surface-2)] text-xs">
                  <div className="font-bold">{isHi ? t.nameHi : t.nameEn}</div>
                  {t.sdmPhone && <div className="opacity-70 mt-0.5">SDM: {t.sdmPhone}</div>}
                  {t.sdmEmail && <div className="opacity-70 truncate">{t.sdmEmail}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="civic-card p-6">
            <h2 className="font-extrabold text-lg mb-3">
              {isHi ? `विकास खंड (${detail.blocks.length})` : `Development Blocks (${detail.blocks.length})`}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {detail.blocks.map((b) => (
                <div key={b.id} className="p-2.5 rounded-xl bg-[var(--civic-surface-2)] text-xs">
                  <div className="font-bold">{isHi ? b.nameHi : b.nameEn}</div>
                  {b.bdoPhone && <div className="opacity-70 text-[11px]">{b.bdoPhone}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Verified Officials */}
        <div className="civic-card p-6">
          <h2 className="font-extrabold text-lg mb-4">
            {isHi ? 'सार्वजनिक अधिकारी निर्देशिका' : 'Public Officials Directory'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {detail.officers.map((o) => (
              <div key={o.id} className="p-4 rounded-xl border border-[var(--civic-border)] bg-[var(--civic-surface-2)] space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-sm">
                    {o.fullName || (isHi ? 'पद नाम सत्यापन हेतु' : 'Incumbent Name — Verification Required')}
                  </div>
                  {o.verificationStatus === 'VERIFIED' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      <ShieldAlert className="w-3 h-3" /> Verification Req.
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-[var(--civic-primary)]">
                  {o.constituency || (isHi && o.designationHi ? o.designationHi : o.designation)}
                </div>
                {o.officialEmail && <div className="text-xs opacity-75">{o.officialEmail}</div>}
                {(o.cugPhone || o.officialPhone) && (
                  <div className="text-xs opacity-75">{o.cugPhone || o.officialPhone}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Departments */}
        <div className="civic-card p-6">
          <h2 className="font-extrabold text-lg mb-4">
            {isHi ? 'जिला विभाग निर्देशिका' : 'Department Directory'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {detail.departments.map((dept) => (
              <div key={dept.id} className="p-3.5 rounded-xl border border-[var(--civic-border)] text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[var(--civic-primary)]" />
                    {isHi ? dept.nameHi : dept.nameEn}
                  </span>
                </div>
                {dept.officialEmail && <div className="opacity-75">{dept.officialEmail}</div>}
                {dept.officialPhone && <div className="opacity-75">{dept.officialPhone}</div>}
                <div className="text-[10px] font-semibold opacity-65">
                  Status: {dept.verificationStatus === 'VERIFIED' ? 'Verified' : 'Verification Required'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/10 text-[var(--civic-navy)] text-xs font-bold uppercase mb-2">
          {isHi ? '10 जिले — केंद्रीय डेटाबेस' : '10 Districts — Central Platform'}
        </span>
        <h1 className="text-3xl font-extrabold">
          {isHi ? 'समर्थित उत्तर प्रदेश जिले' : 'Supported Districts of Uttar Pradesh'}
        </h1>
        <p className="text-sm opacity-75 mt-2">
          {isHi
            ? 'विस्तृत प्रशासनिक संरचना, तहसील, ब्लॉक, विभाग और आधिकारिक संपर्क देखने के लिए किसी जिले पर क्लिक करें।'
            : 'Click any district to inspect verified divisions, tehsils, blocks, official directories, and live statistics.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {districts.map((d) => (
          <Link key={d.id} to={`/districts/${d.slug}`} className="civic-card p-6 hover:border-[var(--civic-navy)] transition space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded bg-[var(--civic-primary)] text-white text-xs font-mono font-bold">{d.code}</span>
              <span className="text-xs opacity-70">{isHi ? d.division.nameHi : d.division.nameEn}</span>
            </div>
            <h2 className="text-xl font-extrabold">{isHi ? d.nameHi : d.nameEn}</h2>
            <div className="text-xs opacity-75">{d.urbanLocalBodyName}</div>
            <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-[var(--civic-surface-2)]">
                <div className="font-bold">{d._count.tehsils}</div>
                <div className="opacity-65 text-[10px]">{isHi ? 'तहसील' : 'Tehsils'}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--civic-surface-2)]">
                <div className="font-bold">{d._count.blocks}</div>
                <div className="opacity-65 text-[10px]">{isHi ? 'ब्लॉक' : 'Blocks'}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--civic-surface-2)]">
                <div className="font-bold">{d._count.complaints}</div>
                <div className="opacity-65 text-[10px]">{isHi ? 'शिकायतें' : 'Complaints'}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
