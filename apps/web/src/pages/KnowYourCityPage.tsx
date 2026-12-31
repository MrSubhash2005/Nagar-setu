import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Camera,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Star,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface DistrictBasic {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
}

interface TourismReview {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user?: { profile?: { fullName?: string } };
}

interface TourismItem {
  id: string;
  nameEn: string;
  nameHi: string;
  category: string;
  descriptionEn: string;
  descriptionHi: string;
  address?: string;
  openingHours?: string;
  officialSourceUrl?: string;
  images: Array<{
    id: string;
    imageUrl: string;
    captionEn?: string;
    captionHi?: string;
    attribution?: string;
    licenseInfo?: string;
  }>;
  feedback: TourismReview[];
}

export const KnowYourCityPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [districts, setDistricts] = useState<DistrictBasic[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('district') || 'lucknow');
  const [tab, setTab] = useState<'tourism' | 'officials' | 'departments' | 'admin_links'>('tourism');
  const [detail, setDetail] = useState<any>(null);
  const [tourism, setTourism] = useState<TourismItem[]>([]);
  const [reviewText, setReviewText] = useState<Record<string, string>>({});
  const [reviewRating, setReviewRating] = useState<Record<string, number>>({});

  useEffect(() => {
    api.get('/districts').then((r) => {
      const list = r.data?.data || [];
      setDistricts(list);
      if (list.length > 0 && !list.find((d: DistrictBasic) => d.slug === selectedSlug)) {
        setSelectedSlug(list[0].slug);
      }
    });
  }, [selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return;
    api.get(`/districts/${selectedSlug}`).then((r) => {
      const d = r.data?.data;
      setDetail(d);
      if (d?.id) {
        api.get(`/tourism?districtId=${d.id}`).then((tr) => setTourism(tr.data?.data || []));
      }
    });
  }, [selectedSlug]);

  const handleDistrictChange = (slug: string) => {
    setSelectedSlug(slug);
    setSearchParams({ district: slug });
  };

  const submitReview = async (placeId: string) => {
    const comment = (reviewText[placeId] || '').trim();
    const rating = reviewRating[placeId] || 5;
    if (!comment) {
      toast('warning', isHi ? 'समीक्षा लिखें' : 'Comment required');
      return;
    }
    try {
      await api.post(`/feedback/tourism/${placeId}`, { rating, comment });
      toast('success', isHi ? 'समीक्षा सहेजी गई' : 'Verified review submitted');
      setReviewText((p) => ({ ...p, [placeId]: '' }));
      const tr = await api.get(`/tourism?districtId=${detail.id}`);
      setTourism(tr.data?.data || []);
    } catch (err) {
      toast('error', 'Review error', extractErrorMessage(err));
    }
  };

  const officersList: any[] = detail?.officers || [];
  const adminOfficials = officersList.filter(
    (o) => o.recordCategory !== 'ELECTED_MP' && o.recordCategory !== 'ELECTED_MLA'
  );
  const electedReps = officersList.filter(
    (o) => o.recordCategory === 'ELECTED_MP' || o.recordCategory === 'ELECTED_MLA'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/15 text-[var(--civic-primary)] text-xs font-bold uppercase mb-2">
            {isHi ? 'अपने शहर को जानें — 10 यूपी जिले' : 'Know Your City — 10 Districts of UP'}
          </span>
          <h1 className="text-3xl font-extrabold text-[var(--civic-navy)]">
            {isHi
              ? 'जिला परिचय, पर्यटन, प्रशासन, अधिकारी एवं जनप्रतिनिधि'
              : 'District Heritage, Tourism, Officials & Local Governance'}
          </h1>
        </div>
        <div className="w-full md:w-72">
          <label className="block text-xs font-bold mb-1">{isHi ? 'जिला चुनें' : 'Select District'}</label>
          <select
            value={selectedSlug}
            onChange={(e) => handleDistrictChange(e.target.value)}
            className="civic-input"
          >
            {districts.map((d) => (
              <option key={d.id} value={d.slug}>
                {isHi ? `${d.nameHi} (${d.code})` : `${d.nameEn} (${d.code})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* A & B: District Intro, History & Official Website Quick Bar */}
      {detail && (
        <div className="civic-card p-6 sm:p-8 space-y-4 border-t-4 border-t-[var(--civic-primary)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-[var(--civic-primary)] text-white font-mono text-xs font-bold">
                  {detail.code}
                </span>
                <span className="text-xs font-semibold opacity-75">
                  {isHi ? detail.division?.nameHi : detail.division?.nameEn} · {detail.urbanLocalBodyName}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-[var(--civic-navy)]">
                {isHi ? detail.nameHi : detail.nameEn}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <a
                href={detail.officialPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-civic-primary"
              >
                <span>{isHi ? 'आधिकारिक जिला पोर्टल' : 'Official District Website'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {detail.municipalPortalUrl && (
                <a
                  href={detail.municipalPortalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--civic-primary)] text-[var(--civic-navy)] hover:bg-[var(--civic-primary)]/10"
                >
                  <span>{detail.urbanLocalBodyName}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link
                to={`/citizen/dashboard?tab=raise&district=${detail.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--civic-teal)] text-white"
              >
                <span>{isHi ? 'शिकायत दर्ज करें' : 'Raise Complaint'}</span>
              </Link>
            </div>
          </div>

          <p className="text-sm opacity-85 leading-relaxed">{isHi ? detail.introHi : detail.introEn}</p>
          <p className="text-xs opacity-75 leading-relaxed bg-[var(--civic-surface-2)] p-3.5 rounded-xl">
            <strong className="text-[var(--civic-navy)]">
              {isHi ? 'इतिहास एवं संस्कृति: ' : 'History & Culture: '}
            </strong>
            {isHi ? detail.historyHi : detail.historyEn}
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-[var(--civic-surface)] p-1.5 rounded-xl border border-[var(--civic-border)] w-fit">
        {[
          { id: 'tourism', label: isHi ? 'पर्यटन एवं वास्तविक चित्र' : 'Tourism & Real Photos', icon: <Landmark className="w-4 h-4" /> },
          { id: 'officials', label: isHi ? 'अधिकारी एवं जनप्रतिनिधि (MP/MLA)' : 'Officials & MPs / MLAs', icon: <Users className="w-4 h-4" /> },
          { id: 'departments', label: isHi ? 'सरकारी विभाग निर्देशिका' : 'Department Directory', icon: <Building2 className="w-4 h-4" /> },
          { id: 'admin_links', label: isHi ? 'सुविधाएं, तहसील व संपर्क' : 'Facilities, Blocks & Contacts', icon: <MapPin className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as any)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
              tab === item.id
                ? 'bg-[var(--civic-primary)] text-white shadow-sm'
                : 'opacity-80 hover:bg-[var(--civic-surface-2)]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* C & D: TOURISM & FAMOUS PLACES + REAL DOCUMENTARY PHOTOGRAPHS */}
      {tab === 'tourism' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tourism.map((place) => {
            const leadImg = place.images?.[0];
            return (
              <div key={place.id} className="civic-card overflow-hidden flex flex-col justify-between">
                <div>
                  {leadImg ? (
                    <div className="relative h-52 bg-[var(--civic-surface-2)] overflow-hidden">
                      <img
                        src={leadImg.imageUrl}
                        alt={isHi ? place.nameHi : place.nameEn}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-semibold">
                        {leadImg.licenseInfo || 'Wikimedia Commons'}
                      </span>
                    </div>
                  ) : (
                    <div className="h-36 bg-gradient-to-br from-[var(--civic-surface-2)] to-[var(--civic-border)]/40 flex flex-col items-center justify-center p-4 text-center">
                      <Camera className="w-6 h-6 opacity-45 mb-1.5" />
                      <span className="text-[11px] font-semibold opacity-70">
                        {isHi ? 'प्रामाणिक छायाचित्र सत्यापन प्रतीक्षित' : 'Verified photo pending admin upload'}
                      </span>
                    </div>
                  )}

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--civic-primary)]/15 text-[var(--civic-primary)] text-[11px] font-bold">
                        {place.category}
                      </span>
                      {place.officialSourceUrl && (
                        <a
                          href={place.officialSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-[var(--civic-teal)] font-bold inline-flex items-center gap-1 hover:underline"
                        >
                          Source <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[var(--civic-navy)]">
                      {isHi ? place.nameHi : place.nameEn}
                    </h3>
                    <p className="text-xs opacity-80 leading-relaxed">
                      {isHi ? place.descriptionHi : place.descriptionEn}
                    </p>
                    {place.address && <div className="text-[11px] opacity-75">📍 {place.address}</div>}
                    {place.openingHours && <div className="text-[11px] opacity-70">🕒 {place.openingHours}</div>}
                    {leadImg?.attribution && (
                      <div className="text-[10px] opacity-60 pt-1">
                        📷 Photo: {leadImg.attribution} ({leadImg.licenseInfo})
                      </div>
                    )}
                  </div>
                </div>

                {/* Authentic Platform User Feedback Only */}
                <div className="px-5 pb-5 border-t border-[var(--civic-border)] pt-3 space-y-2">
                  <div className="text-xs font-bold">
                    {isHi ? 'सत्यापित नागरिक समीक्षाएं' : 'Verified Citizen Reviews'} ({place.feedback.length})
                  </div>
                  {place.feedback.length === 0 ? (
                    <div className="text-xs opacity-60 italic">
                      {isHi ? 'अभी कोई समीक्षा नहीं है।' : 'No reviews yet.'}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {place.feedback.map((fb) => (
                        <div key={fb.id} className="p-2 rounded-lg bg-[var(--civic-surface-2)] text-xs">
                          <div className="flex items-center justify-between">
                            <strong>{fb.user?.profile?.fullName || 'Verified User'}</strong>
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                              <Star className="w-3 h-3 fill-amber-500" /> {fb.rating}
                            </span>
                          </div>
                          {fb.comment && <p className="opacity-80 mt-0.5">{fb.comment}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {user && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex gap-1.5">
                        <select
                          value={reviewRating[place.id] || 5}
                          onChange={(e) => setReviewRating((p) => ({ ...p, [place.id]: Number(e.target.value) }))}
                          className="civic-input !w-20 !py-1 text-xs"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n}★</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={reviewText[place.id] || ''}
                          onChange={(e) => setReviewText((p) => ({ ...p, [place.id]: e.target.value }))}
                          placeholder={isHi ? 'अपनी वास्तविक समीक्षा लिखें...' : 'Write an authentic review...'}
                          className="civic-input flex-1 !py-1 text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => submitReview(place.id)}
                        className="w-full py-1.5 rounded-lg btn-civic-primary text-xs"
                      >
                        {isHi ? 'समीक्षा सबमिट करें' : 'Post Verified Review'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* H: OFFICIALS + ELECTED REPRESENTATIVES (MP & MLA) */}
      {tab === 'officials' && detail && (
        <div className="space-y-8">
          <div className="p-4 rounded-xl bg-[var(--civic-primary)]/10 border border-[var(--civic-primary)]/30 text-xs flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[var(--civic-primary)] shrink-0 mt-0.5" />
            <span>
              {isHi
                ? 'सूचना: प्रशासनिक अधिकारियों (DM, CDO, नगर आयुक्त, SSP/CP) व निर्वाचित जनप्रतिनिधियों के पद स्थानांतरण या निर्वाचन के अनुसार बदल सकते हैं। कृपया आधिकारिक स्रोत लिंक से पुष्टि करें।'
                : 'Note: Administrative postings (DM, CDO, Municipal Commissioner, SSP/CP) and elected representatives may change due to government transfers or elections. Unverified names are intentionally marked "Verification Required".'}
            </span>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-extrabold text-[var(--civic-navy)]">
              {isHi ? 'प्रशासनिक अधिकारी एवं विभाग प्रमुख' : 'Administrative Officials & Department Heads'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {adminOfficials.map((off: any) => (
                <div key={off.id} className="civic-card p-5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-extrabold text-sm text-[var(--civic-navy)]">
                      {off.fullName || (isHi ? 'नाम — सत्यापन प्रतीक्षित' : 'Name — Verification Required')}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        off.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {off.verificationStatus === 'VERIFIED' ? '✓ Verified' : '⚠ Verification Required'}
                    </span>
                  </div>
                  <div className="font-bold text-[var(--civic-primary)]">
                    {isHi && off.designationHi ? off.designationHi : off.designation}
                  </div>
                  {off.department?.nameEn && <div className="opacity-80">{isHi ? off.department.nameHi : off.department.nameEn}</div>}
                  {off.officeAddress && <div className="opacity-75 flex gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" /><span>{off.officeAddress}</span></div>}
                  {off.officialEmail && <div className="opacity-80 flex gap-1"><Mail className="w-3.5 h-3.5 shrink-0" /><span>{off.officialEmail}</span></div>}
                  {(off.cugPhone || off.officialPhone) && (
                    <div className="opacity-80 flex gap-1"><Phone className="w-3.5 h-3.5 shrink-0" /><span>{off.cugPhone || off.officialPhone}</span></div>
                  )}
                  {off.sourceUrl && (
                    <a href={off.sourceUrl} target="_blank" rel="noreferrer" className="text-[var(--civic-teal)] font-bold inline-flex items-center gap-1 hover:underline">
                      <span>Official Source</span> <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-extrabold text-[var(--civic-navy)]">
              {isHi ? 'निर्वाचित जनप्रतिनिधि — सांसद (MP) एवं विधायक (MLA)' : 'Elected Representatives — Lok Sabha MPs & Vidhan Sabha MLAs'}
            </h3>
            {electedReps.length === 0 ? (
              <div className="civic-card p-5 text-xs opacity-70">
                No elected representative directory records added for this district yet; check official portal links below.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {electedReps.map((rep: any) => (
                  <div key={rep.id} className="civic-card p-5 space-y-2 text-xs border-l-4 border-l-[var(--civic-teal)]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[var(--civic-teal)]/15 text-[var(--civic-teal)] font-bold text-[10px]">
                        {rep.recordCategory === 'ELECTED_MP' ? 'Member of Parliament (MP)' : 'MLA / Vidhayak'}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> {rep.verificationStatus === 'VERIFIED' ? 'Verified Source' : 'Verification Required'}
                      </span>
                    </div>
                    <div className="font-extrabold text-base text-[var(--civic-navy)]">
                      {rep.fullName || 'Name — Verification Required'}
                    </div>
                    <div className="font-semibold text-[var(--civic-primary)]">
                      {rep.constituency || (isHi && rep.designationHi ? rep.designationHi : rep.designation)}
                    </div>
                    {rep.termNote && <p className="text-[11px] opacity-70">{rep.termNote}</p>}
                    {rep.sourceUrl && (
                      <a href={rep.sourceUrl} target="_blank" rel="noreferrer" className="text-[var(--civic-primary)] font-bold inline-flex items-center gap-1 hover:underline">
                        <span>Public Election / Portal Reference</span> <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* F: DEPARTMENT DIRECTORY */}
      {tab === 'departments' && detail && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(detail.departments || []).map((dept: any) => (
            <div key={dept.id} className="civic-card p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-[var(--civic-surface-2)]">
                  {dept.code}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    dept.verificationStatus === 'VERIFIED' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {dept.verificationStatus === 'VERIFIED' ? 'Verified Official' : 'Verification Required'}
                </span>
              </div>
              <div className="font-extrabold text-sm text-[var(--civic-navy)]">
                {isHi ? dept.nameHi : dept.nameEn}
              </div>
              {dept.officeAddress && <div className="opacity-75">📍 {dept.officeAddress}</div>}
              {dept.officialEmail && <div className="opacity-80">✉ {dept.officialEmail}</div>}
              {dept.officialPhone && <div className="opacity-80">☎ {dept.officialPhone}</div>}
            </div>
          ))}
        </div>
      )}

      {/* G, I, J: PUBLIC FACILITIES, TEHSILS/BLOCKS, OFFICIAL WEBSITES & PUBLIC CONTACTS */}
      {tab === 'admin_links' && detail && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="civic-card p-6 space-y-3 text-xs">
              <h3 className="text-base font-extrabold text-[var(--civic-navy)]">
                {isHi ? 'स्थानीय प्रशासन, कलेक्ट्रेट एवं सार्वजनिक सुविधाएं' : 'Local Administration & Key Public Facilities'}
              </h3>
              {detail.collectorateAddress && <div><strong>Collectorate:</strong> {detail.collectorateAddress}</div>}
              {detail.dmEmail && <div><strong>DM Official Email:</strong> {detail.dmEmail}</div>}
              {detail.dmPhone && <div><strong>DM Helpline / CUG:</strong> {detail.dmPhone}</div>}
              {detail.cdoEmail && <div><strong>CDO Email:</strong> {detail.cdoEmail}</div>}
              {detail.cdoPhone && <div><strong>CDO Phone:</strong> {detail.cdoPhone}</div>}
              {Array.isArray(detail.importantLocations) && detail.importantLocations.length > 0 && (
                <div className="pt-2 space-y-1.5 border-t border-[var(--civic-border)]">
                  <div className="font-bold">Important Civic Offices:</div>
                  {detail.importantLocations.map((loc: any) => (
                    <div key={loc.nameEn} className="p-2 rounded bg-[var(--civic-surface-2)]">
                      <strong>{isHi ? loc.nameHi : loc.nameEn}</strong> ({loc.type}) — {loc.address}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="civic-card p-6 space-y-3 text-xs">
              <h3 className="text-base font-extrabold text-[var(--civic-navy)]">
                {isHi ? 'आधिकारिक वेबसाइट लिंक व जनसंपर्क नंबर' : 'Official District Links & Helpline Contacts'}
              </h3>
              {detail.helplineNumbers && (
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(detail.helplineNumbers).map(([k, v]: [string, any]) => (
                    <div key={k} className="p-2.5 rounded-lg bg-[var(--civic-surface-2)]">
                      <div className="uppercase text-[10px] opacity-70">{k}</div>
                      <div className="font-mono font-bold text-sm text-[var(--civic-primary)]">{String(v)}</div>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-1.5 pt-2 border-t border-[var(--civic-border)]">
                {(detail.infoSources || []).map((src: any) => (
                  <a key={src.id} href={src.sourceUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-2 rounded bg-[var(--civic-surface-2)] text-[var(--civic-primary)] font-bold hover:underline">
                    <span>{src.title}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="civic-card p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[var(--civic-navy)]">
              {isHi ? 'तहसील एवं विकास खंड (ब्लॉक)' : `Tehsils (${detail.tehsils?.length || 0}) & Development Blocks (${detail.blocks?.length || 0})`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {(detail.blocks || []).map((b: any) => (
                <div key={b.id} className="p-3 rounded-xl bg-[var(--civic-surface-2)]">
                  <div className="font-bold text-sm">{isHi ? b.nameHi : b.nameEn}</div>
                  {b.bdoPhone && <div className="opacity-75 mt-1">BDO: {b.bdoPhone}</div>}
                  {b.bdoEmail && <div className="opacity-70 truncate">{b.bdoEmail}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
