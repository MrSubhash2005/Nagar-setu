import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  Landmark,
  PhoneCall,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface PublicReport {
  totals: {
    totalComplaints: number;
    resolvedComplaints: number;
    pendingComplaints: number;
    inProgressComplaints: number;
    districtCount: number;
    departmentCount: number;
    blockCount: number;
  };
}

interface DistrictCard {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  division: { nameEn: string; nameHi: string };
  _count: { tehsils: number; blocks: number; departments: number; complaints: number };
}

interface TourismPreview {
  id: string;
  nameEn: string;
  nameHi: string;
  category: string;
  district: { slug: string; nameEn: string; nameHi: string; code: string };
  images: Array<{ imageUrl: string; attribution?: string; licenseInfo?: string }>;
}

export const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const [report, setReport] = useState<PublicReport | null>(null);
  const [districts, setDistricts] = useState<DistrictCard[]>([]);
  const [highlights, setHighlights] = useState<TourismPreview[]>([]);

  useEffect(() => {
    api.get('/reports/public').then((r) => setReport(r.data?.data)).catch(() => {});
    api.get('/districts').then((r) => setDistricts(r.data?.data || [])).catch(() => {});
    api
      .get('/tourism')
      .then((r) => {
        const list = (r.data?.data || []).filter((x: TourismPreview) => x.images && x.images.length > 0);
        setHighlights(list.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  const totals = report?.totals;

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-[var(--civic-border)] bg-gradient-to-br from-[var(--civic-surface-2)] via-[var(--civic-bg)] to-[var(--civic-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--civic-primary)]/15 border border-[var(--civic-primary)]/30 text-[var(--civic-navy)] text-xs font-bold uppercase tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[var(--civic-teal)] animate-pulse" />
              <span>{t('hero.badge')}</span>
            </div>

            <div className="flex items-center gap-3">
              <img
                src="/assets/nagar-setu-logo.png"
                alt="NAGAR SETU"
                className="h-14 w-auto object-contain hidden sm:block"
              />
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-[var(--civic-navy)]">
                  NAGAR SETU
                </h2>
                <p className="text-xs font-semibold text-[var(--civic-teal)]">{t('tagline')}</p>
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.12] tracking-tight text-[var(--civic-text)]">
              {t('hero.titlePart1')}{' '}
              <span className="text-[var(--civic-primary)]">{t('hero.titleCitizens')}</span>{' '}
              <span className="text-[var(--civic-navy)]">{t('hero.titleAuthorities')}</span>
            </h1>

            <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-xl">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/citizen/dashboard?tab=raise"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full btn-civic-primary text-sm shadow-lg"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{t('hero.raiseBtn')}</span>
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[var(--civic-teal)] text-white text-sm font-bold shadow-md hover:opacity-95 transition"
              >
                <Search className="w-4 h-4" />
                <span>{t('hero.trackBtn')}</span>
              </Link>
              <Link
                to="/districts"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border-2 border-[var(--civic-primary)] text-[var(--civic-navy)] text-sm font-bold hover:bg-[var(--civic-primary)]/10 transition"
              >
                <span>{t('hero.exploreDistricts')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              {[
                { val: totals?.totalComplaints ?? 0, label: t('stats.complaintsFiled'), color: 'text-[var(--civic-primary)]' },
                { val: totals?.resolvedComplaints ?? 0, label: t('stats.resolved'), color: 'text-[var(--civic-success)]' },
                { val: totals?.districtCount ?? 10, label: t('stats.districts'), color: 'text-[var(--civic-teal)]' },
                { val: totals?.blockCount ?? 129, label: t('stats.blocks'), color: 'text-[var(--civic-navy)]' },
              ].map((stat) => (
                <div key={stat.label} className="civic-card p-3.5 text-center">
                  <div className={`font-display text-2xl font-extrabold ${stat.color}`}>{stat.val}</div>
                  <div className="text-[11px] font-semibold opacity-75">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="civic-card overflow-hidden p-2 bg-[var(--civic-surface)]">
              <img
                src="/assets/civic-hero-illustration.jpg"
                alt="NAGAR SETU — Bridging Urban and Rural Civic Infrastructure"
                className="w-full h-auto rounded-xl object-cover"
              />
              <div className="px-3 py-2 text-[11px] opacity-70 flex items-center justify-between">
                <span>
                  {isHi
                    ? 'शहरी और ग्रामीण नागरिक बुनियादी ढांचे को जोड़ने का डिजिटल चित्रण'
                    : 'Visual civic bridge connecting urban municipal wards and rural Gram Panchayats'}
                </span>
                <span className="font-bold text-[var(--civic-primary)]">10 Districts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR CORE FEATURE MODULES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/15 text-[var(--civic-primary)] text-xs font-bold uppercase mb-2">
            {isHi ? 'चार प्रमुख मॉड्यूल' : 'Four Integrated Platform Modules'}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--civic-navy)]">
            {isHi ? 'सशक्त नागरिक सेवा एवं प्रशासन व्यवस्था' : 'Role-Separated Dashboards & Intelligence'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              to: '/citizen/dashboard',
              icon: <Users className="w-6 h-6 text-[var(--civic-primary)]" />,
              title: isHi ? 'नागरिक सेवाएं' : 'Citizen Services',
              desc: isHi
                ? 'जिला चुनें, फोटो व वैकल्पिक GPS के साथ शिकायत दर्ज करें, लाइव स्थिति देखें और फीडबैक दें।'
                : 'Guided complaint filing with photos, optional GPS, real-time tracking, messaging, and citizen feedback.',
            },
            {
              to: '/authority/request-access',
              icon: <UserCheck className="w-6 h-6 text-[var(--civic-teal)]" />,
              title: isHi ? 'अधिकारी पोर्टल' : 'Authority Portal',
              desc: isHi
                ? 'सत्यापित जिला व विभाग अधिकारियों हेतु कतार प्रबंधन, स्थिति अपडेट, समाधान प्रमाण और एस्केलेशन।'
                : 'Verified district & department workbench with strict jurisdiction isolation, status updates, and resolution proof.',
            },
            {
              to: '/admin/login',
              icon: <Shield className="w-6 h-6 text-[var(--civic-navy)]" />,
              title: isHi ? 'सुपर एडमिन नियंत्रण केंद्र' : 'Admin Control Centre',
              desc: isHi
                ? 'अधिकारी सत्यापन, जिला/विभाग प्रबंधन, रूटिंग नियम, SLA नीतियाँ और अपरिवर्तनीय ऑडिट लॉग।'
                : 'Dedicated gateway for authority verification, district/department setup, SLA policies, CMS, and audit logs.',
            },
            {
              to: '/citizen/dashboard?tab=ai',
              icon: <Bot className="w-6 h-6 text-[#D97706]" />,
              title: isHi ? 'नगर सहायक AI' : 'NAGAR SAHAYAK AI',
              desc: isHi
                ? 'हिंदी-अंग्रेज़ी चैटबॉट, श्रेणी व प्राथमिकता सुझाव, डुप्लीकेट जांच और स्वचालित सारांश।'
                : 'Bilingual Hindi-English assistant for classification, duplicate alerts, summaries, and draft replies with local fallback.',
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="civic-card p-6 hover:-translate-y-1 flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-[var(--civic-surface-2)] flex items-center justify-center mb-4">
                  {card.icon}
                </div>
                <h3 className="text-lg font-extrabold mb-2 group-hover:text-[var(--civic-primary)]">{card.title}</h3>
                <p className="text-xs opacity-80 leading-relaxed">{card.desc}</p>
              </div>
              <div className="mt-4 text-xs font-bold text-[var(--civic-primary)] inline-flex items-center gap-1">
                <span>{isHi ? 'प्रवेश करें' : 'Explore Module'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. HOW NAGAR SETU WORKS & COMPLAINT TRACKING */}
      <section className="bg-[var(--civic-surface)]/80 border-y border-[var(--civic-border)] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-teal)]/15 text-[var(--civic-teal)] text-xs font-bold uppercase">
              {isHi ? 'कार्यप्रणाली' : 'How NAGAR SETU Works'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--civic-navy)]">
              {isHi ? 'शिकायत दर्ज करने से समाधान तक पारदर्शी प्रक्रिया' : 'Database-Backed Accountability at Every Stage'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { n: '01', t: isHi ? 'जिला व विवरण भरें' : 'Select District & Details', d: isHi ? 'शहरी वार्ड या ग्रामीण ग्राम पंचायत के साथ समस्या और फोटो अपलोड करें।' : 'Choose District, Urban/Rural area, category, and optional photos or GPS pin.' },
                { n: '02', t: isHi ? 'स्थायी आईडी व पुष्टिकरण' : 'Atomic ID & Confirmation Notice', d: isHi ? 'डेटाबेस स्थायी शिकायत आईडी (जैसे NS-VNS-2026-000001) व सुरक्षित ट्रैक लिंक जारी करता है (ईमेल सूचना सक्रियण उपरांत)।' : 'PostgreSQL issues a unique sequential ID (e.g., NS-VNS-2026-000001), secure tracking link, and confirmation notice (after safe domain activation — Resend).' },
                { n: '03', t: isHi ? 'विभागीय कार्यवाही' : 'Department Review & Updates', d: isHi ? 'सत्यापित विभाग अधिकारी स्थिति अपडेट कर समाधान प्रमाण संलग्न करते हैं।' : 'Verified district officials review, post remarks, update status, and attach resolution evidence.' },
                { n: '04', t: isHi ? 'नागरिक फीडबैक / पुनः खोलें' : 'Citizen Feedback or Reopen', d: isHi ? 'समाधान से संतुष्ट होने पर रेटिंग दें या अधूरे कार्य पर पुनः खोलने का अनुरोध करें।' : 'Inspect completion proof, submit authentic rating, or trigger a reopen request.' },
              ].map((s) => (
                <div key={s.n} className="civic-card p-4 bg-[var(--civic-surface-2)]">
                  <div className="text-xs font-mono font-extrabold text-[var(--civic-primary)] mb-1">STEP {s.n}</div>
                  <div className="font-bold text-sm mb-1">{s.t}</div>
                  <p className="text-xs opacity-75 leading-relaxed">{s.d}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 civic-card p-6 space-y-4 border-l-4 border-l-[var(--civic-primary)]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--civic-primary)]">
              <ShieldCheck className="w-4 h-4" />
              <span>{isHi ? 'अनाम शिकायत ट्रैकिंग' : 'Complaint Tracking Explanation'}</span>
            </div>
            <h3 className="text-lg font-extrabold">
              {isHi ? 'व्यक्तिगत डेटा सुरक्षित, प्रगति पूर्णतः पारदर्शी' : 'Zero Public PII, Full Lifecycle Auditability'}
            </h3>
            <p className="text-xs opacity-80 leading-relaxed">
              {isHi
                ? 'सार्वजनिक ट्रैकिंग पृष्ठ पर नागरिक का मोबाइल, ईमेल या निजी पता कभी प्रदर्शित नहीं होता। प्रत्येक स्थिति परिवर्तन समय व विभाग नाम सहित सहेजा जाता है।'
                : 'Every transition (Submitted → Received → Assigned → In Progress → Resolved → Feedback → Closed) is permanently stored in PostgreSQL with server timestamps and remarks. Public tracking hides private personal details.'}
            </p>
            <div className="p-3 rounded-xl bg-[var(--civic-surface-2)] font-mono text-xs flex items-center justify-between">
              <span>Example ID: <strong>NS-VNS-2026-000001</strong></span>
              <span className="px-2 py-0.5 rounded bg-[var(--civic-success)]/15 text-[var(--civic-success)] font-bold">DB Sequence</span>
            </div>
            <Link to="/track" className="w-full py-2.5 rounded-xl btn-civic-primary text-xs inline-flex items-center justify-center gap-2">
              <Search className="w-4 h-4" />
              <span>{isHi ? 'अभी शिकायत संख्या ट्रैक करें' : 'Open Complaint Tracker'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TEN DISTRICT COVERAGE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/15 text-[var(--civic-primary)] text-xs font-bold uppercase mb-2">
              {isHi ? 'समर्थित क्षेत्र' : 'Central Multi-District Coverage'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--civic-navy)]">
              {isHi ? 'उत्तर प्रदेश के 10 प्रमुख जिले' : 'Ten Districts of Uttar Pradesh'}
            </h2>
          </div>
          <Link to="/districts" className="text-sm font-bold text-[var(--civic-primary)] hover:underline">
            {isHi ? 'सभी जिले देखें →' : 'View All District Profiles →'}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {districts.map((d) => (
            <Link
              key={d.id}
              to={`/districts/${d.slug}`}
              className="civic-card p-4 hover:border-[var(--civic-primary)] transition"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="px-2 py-0.5 rounded bg-[var(--civic-primary)] text-white text-[11px] font-mono font-bold">
                  {d.code}
                </span>
                <span className="text-[11px] opacity-75">
                  {d._count.complaints} {isHi ? 'शिकायतें' : 'complaints'}
                </span>
              </div>
              <div className="font-extrabold text-base">{isHi ? d.nameHi : d.nameEn}</div>
              <div className="text-xs opacity-70 mt-0.5">{isHi ? d.division.nameHi : d.division.nameEn}</div>
              <div className="text-[11px] opacity-75 mt-2">
                {d._count.tehsils} {isHi ? 'तहसील' : 'Tehsils'} · {d._count.blocks} {isHi ? 'ब्लॉक' : 'Blocks'}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. KNOW YOUR CITY PREVIEW */}
      {highlights.length > 0 && (
        <section className="bg-[var(--civic-surface)]/75 border-y border-[var(--civic-border)] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-teal)]/15 text-[var(--civic-teal)] text-xs font-bold uppercase mb-2">
                  {isHi ? 'अपने शहर को जानें' : 'Know Your City Preview'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--civic-navy)]">
                  {isHi ? 'धरोहर स्थल, अधिकारी एवं जनप्रतिनिधि निर्देशिका' : 'Verified District Heritage, Tourism & Officials'}
                </h2>
              </div>
              <Link to="/know-your-city" className="text-sm font-bold text-[var(--civic-primary)] hover:underline">
                {isHi ? 'सभी 10 जिलों की धरोहर देखें →' : 'Explore All 10 Districts →'}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {highlights.map((item) => (
                <Link key={item.id} to={`/know-your-city?district=${item.district.slug}`} className="civic-card overflow-hidden hover:-translate-y-1">
                  <div className="h-44 overflow-hidden bg-[var(--civic-surface-2)]">
                    <img
                      src={item.images[0].imageUrl}
                      alt={isHi ? item.nameHi : item.nameEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="text-[11px] font-bold text-[var(--civic-primary)] uppercase">
                      {isHi ? item.district.nameHi : item.district.nameEn} ({item.district.code})
                    </div>
                    <div className="font-extrabold text-sm line-clamp-1">{isHi ? item.nameHi : item.nameEn}</div>
                    <div className="text-[10px] opacity-65 line-clamp-1">
                      {item.images[0].licenseInfo} · {item.images[0].attribution}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. IMPORTANT PUBLIC SERVICE LINKS & SUPPORT PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="civic-card p-6 sm:p-8 flex flex-col lg:flex-row justify-between gap-6 items-start lg:items-center">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--civic-danger)]">
              <PhoneCall className="w-4 h-4" />
              <span>{isHi ? 'आपातकालीन सेवाएं व सार्वजनिक पोर्टल' : 'Public Reference Links & Support'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--civic-navy)]">
              {isHi
                ? 'UP सरकार के आधिकारिक पोर्टल, हेल्पलाइन (112 / 1076) और तकनीकी सहायता'
                : 'Quick Access to Emergency Helplines (112), UP Portals & Technical Support'}
            </h2>
            <p className="text-xs opacity-75">
              {isHi
                ? 'आपातकालीन स्थितियों में कृपया सीधे 112 डायल करें। आधिकारिक सरकारी जनसुनवाई व जिला वेबसाइट लिंक संपर्क पृष्ठ पर उपलब्ध हैं।'
                : 'Dial 112 directly for life/police/fire emergencies. External public grievance portals (up.gov.in, jansunwai.up.nic.in, pgportal.gov.in) are linked transparently for reference.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="https://up.gov.in/" target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl border border-[var(--civic-border)] text-xs font-bold inline-flex items-center gap-1.5 hover:border-[var(--civic-primary)]">
              <span>up.gov.in</span> <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a href="https://jansunwai.up.nic.in/" target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl border border-[var(--civic-border)] text-xs font-bold inline-flex items-center gap-1.5 hover:border-[var(--civic-primary)]">
              <span>jansunwai.up.nic.in</span> <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link to="/contact" className="px-5 py-2.5 rounded-xl btn-civic-primary text-xs inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              <span>{isHi ? 'संपर्क एवं सहायता केंद्र' : 'Full Contact & Help Page'}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
