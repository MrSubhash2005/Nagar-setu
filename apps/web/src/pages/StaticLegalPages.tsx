import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  Globe,
  Headphones,
  Landmark,
  Mail,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface DistrictPortal {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  officialPortalUrl: string;
  municipalPortalUrl?: string;
  dmEmail?: string;
  dmPhone?: string;
}

export const ContactPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const [cmsContact, setCmsContact] = useState<any>(null);
  const [districts, setDistricts] = useState<DistrictPortal[]>([]);

  useEffect(() => {
    api.get('/settings/public').then((r) => {
      const cms = (r.data?.data?.cms || []).find((c: any) => c.key === 'contact_info');
      setCmsContact(cms || null);
    }).catch(() => {});
    api.get('/districts').then((r) => setDistricts(r.data?.data || [])).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="civic-card p-6 sm:p-8 border-t-4 border-t-[var(--civic-primary)]">
        <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/15 text-[var(--civic-primary)] text-xs font-bold uppercase mb-2">
          {isHi ? 'नागरिक सहायता केंद्र' : 'Citizen Help & Public Reference Directory'}
        </span>
        <h1 className="text-3xl font-extrabold text-[var(--civic-navy)]">
          {isHi ? 'संपर्क, आपातकालीन सेवाएं व आधिकारिक लिंक' : 'Contact, Emergency Services & Public Grievance Portals'}
        </h1>
        <p className="text-sm opacity-80 mt-2 max-w-3xl leading-relaxed">
          {cmsContact
            ? isHi
              ? cmsContact.bodyHi
              : cmsContact.bodyEn
            : isHi
            ? 'NAGAR SETU एक स्वतंत्र नागरिक प्रौद्योगिकी मंच है और किसी सरकारी शिकायत पोर्टल से आधिकारिक रूप से एकीकृत नहीं है। नीचे सत्यापित आपातकालीन और सार्वजनिक संदर्भ लिंक दिए गए हैं।'
            : 'NAGAR SETU is an independent civic technology platform and is not officially integrated with State or Central government portals unless explicitly authorised. Verified reference portals and emergency helplines appear below.'}
        </p>
      </div>

      {/* SECTION 1: EMERGENCY ASSISTANCE */}
      <section className="civic-card p-6 border-l-4 border-l-[#B91C1C] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#B91C1C] font-extrabold text-lg">
            <AlertTriangle className="w-5 h-5" />
            <span>1. {isHi ? 'आपातकालीन सहायता (सामान्य शिकायतों से पृथक)' : 'Emergency Assistance (Distinct from Civic Complaints)'}</span>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-bold">
            {isHi ? 'तत्काल जीवन/सुरक्षा संकट हेतु डायल करें' : 'Dial directly for immediate emergency response'}
          </span>
        </div>
        <p className="text-xs opacity-80">
          {isHi
            ? 'आपातकालीन स्थितियों (अपराध, आग, चिकित्सा या महिला सुरक्षा) के लिए पोर्टल पर प्रतीक्षा न करें — सीधे नीचे दिए आधिकारिक टोल-फ्री नंबरों पर कॉल करें।'
            : 'Do not wait on online civic grievance queues for life-safety emergencies, fire, crime, or medical distress. Call the official state/national emergency helplines directly:'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {[
            { num: '112', title: isHi ? 'UP एकीकृत आपातकालीन सेवा (पुलिस/अग्नि/एम्बुलेंस)' : 'UP Emergency Response (Police / Fire / Ambulance)' },
            { num: '108 / 102', title: isHi ? 'चिकित्सा एम्बुलेंस सेवा' : 'Emergency Medical Ambulance' },
            { num: '101', title: isHi ? 'अग्निशमन सेवा' : 'Fire Brigade Emergency' },
            { num: '1090', title: isHi ? 'महिला पावर लाइन (WPL)' : 'Women Power Line (UP Police)' },
            { num: '1098', title: isHi ? 'चाइल्ड हेल्पलाइन' : 'Childline Emergency Help' },
            { num: '1930', title: isHi ? 'राष्ट्रीय साइबर क्राइम हेल्पलाइन' : 'National Cyber Crime Helpline' },
          ].map((e) => (
            <div key={e.num} className="p-3.5 rounded-xl bg-red-50/70 dark:bg-red-950/25 border border-red-200 dark:border-red-900">
              <div className="font-mono text-xl font-extrabold text-[#B91C1C]">{e.num}</div>
              <div className="text-[11px] font-semibold mt-1 opacity-85">{e.title}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECTION 2: UTTAR PRADESH GOVERNMENT */}
        <section className="civic-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-base text-[var(--civic-navy)]">
            <Landmark className="w-5 h-5 text-[var(--civic-primary)]" />
            <span>2. {isHi ? 'उत्तर प्रदेश शासन आधिकारिक पोर्टल' : 'Uttar Pradesh Government Official Links'}</span>
          </div>
          <div className="space-y-3 text-xs">
            {[
              { name: 'Government of Uttar Pradesh Official Portal', url: 'https://up.gov.in/', desc: 'State notifications, government orders, department links, and official announcements.' },
              { name: 'e-District Uttar Pradesh', url: 'https://edistrict.up.gov.in/', desc: 'Official citizen certificate services (Caste, Income, Domicile verification portals).' },
              { name: 'UP Tourism Official Portal', url: 'https://upstdc.co.in/', desc: 'Uttar Pradesh State Tourism Development Corporation visitor information.' },
            ].map((item) => (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block p-3.5 rounded-xl bg-[var(--civic-surface-2)] hover:border-[var(--civic-primary)] border border-transparent transition"
              >
                <div className="font-bold text-sm text-[var(--civic-primary)] flex items-center justify-between">
                  <span>{item.name}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
                <div className="font-mono text-[11px] opacity-70 mt-0.5">{item.url}</div>
                <p className="opacity-80 mt-1">{item.desc}</p>
              </a>
            ))}
          </div>
        </section>

        {/* SECTION 4: PUBLIC GRIEVANCES */}
        <section className="civic-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-base text-[var(--civic-navy)]">
            <ShieldAlert className="w-5 h-5 text-[var(--civic-teal)]" />
            <span>4. {isHi ? 'आधिकारिक जनशिकायत पोर्टल (संदर्भ)' : 'Public Grievance Portals (External Reference)'}</span>
          </div>
          <div className="p-3 rounded-xl bg-[var(--civic-primary)]/10 border border-[var(--civic-primary)]/25 text-xs">
            {isHi
              ? 'स्पष्टीकरण: NAGAR SETU इन सरकारी पोर्टलों का आधिकारिक भाग नहीं है; नागरिक चाहें तो सीधे नीचे दिए सरकारी पोर्टलों पर भी आवेदन कर सकते हैं।'
              : 'Disclaimer: NAGAR SETU operates independently and is not directly integrated with IGRS/CPGRAMS backends. Official public grievance links are provided for citizen convenience:'}
          </div>
          <div className="space-y-3 text-xs">
            <a href="https://jansunwai.up.nic.in/" target="_blank" rel="noreferrer" className="block p-3.5 rounded-xl bg-[var(--civic-surface-2)] hover:border-[var(--civic-primary)] border border-transparent">
              <div className="font-bold text-sm text-[var(--civic-primary)] flex items-center justify-between">
                <span>UP Jansunwai — IGRS Samadhan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </div>
              <div className="font-mono text-[11px] opacity-70">https://jansunwai.up.nic.in/ · CM Helpline: 1076</div>
            </a>
            <a href="https://pgportal.gov.in/" target="_blank" rel="noreferrer" className="block p-3.5 rounded-xl bg-[var(--civic-surface-2)] hover:border-[var(--civic-primary)] border border-transparent">
              <div className="font-bold text-sm text-[var(--civic-primary)] flex items-center justify-between">
                <span>Central Public Grievance Redressal (CPGRAMS)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </div>
              <div className="font-mono text-[11px] opacity-70">https://pgportal.gov.in/</div>
            </a>
          </div>
        </section>
      </div>

      {/* SECTION 3: DISTRICT ADMINISTRATION WEBSITES (ALL 10 DISTRICTS) */}
      <section className="civic-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-extrabold text-base text-[var(--civic-navy)]">
          <Globe className="w-5 h-5 text-[var(--civic-primary)]" />
          <span>3. {isHi ? 'जिला प्रशासन वेबसाइटें (सभी 10 जिले)' : 'District Administration Portals (All 10 UP Districts)'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {districts.map((d) => (
            <div key={d.id} className="p-3.5 rounded-xl bg-[var(--civic-surface-2)] space-y-1.5">
              <div className="font-extrabold text-sm">
                {isHi ? d.nameHi : d.nameEn} <span className="font-mono text-[11px] text-[var(--civic-primary)]">({d.code})</span>
              </div>
              <a href={d.officialPortalUrl} target="_blank" rel="noreferrer" className="text-[var(--civic-primary)] font-bold inline-flex items-center gap-1 hover:underline break-all">
                <span>{d.officialPortalUrl.replace(/^https?:\/\//, '')}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              {d.dmEmail && <div className="text-[11px] opacity-75 truncate">{d.dmEmail}</div>}
              {d.dmPhone && <div className="text-[11px] opacity-75">{d.dmPhone}</div>}
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECTION 5: DEPARTMENT CONTACTS */}
        <section className="civic-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-base text-[var(--civic-navy)]">
            <Building2 className="w-5 h-5 text-[var(--civic-teal)]" />
            <span>5. {isHi ? 'प्रमुख विभागीय सार्वजनिक हेल्पलाइन' : 'Department Public Helplines'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)]">
              <div className="font-bold">UP CM Helpline (Jansunwai)</div>
              <div className="font-mono text-lg font-extrabold text-[var(--civic-primary)] mt-1">1076</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)]">
              <div className="font-bold">Municipal Civic Control</div>
              <div className="font-mono text-lg font-extrabold text-[var(--civic-teal)] mt-1">1533</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--civic-surface-2)]">
              <div className="font-bold">UPPCL Electricity Fault</div>
              <div className="font-mono text-lg font-extrabold text-[#D97706] mt-1">1912</div>
            </div>
          </div>
          <p className="text-xs opacity-75">
            {isHi
              ? 'जिला-वार विभाग ईमेल व अधिकारी संपर्क विवरण देखने के लिए "जिले" या "अपने शहर को जानें" अनुभाग देखें।'
              : 'District-specific CDO, Nagar Nigam, PWD, Jal Kal, and Police grievance cell contacts are maintained cleanly inside each district profile page.'}
          </p>
        </section>

        {/* SECTION 6: NAGAR SETU TECHNICAL SUPPORT */}
        <section className="civic-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-base text-[var(--civic-navy)]">
            <Headphones className="w-5 h-5 text-[var(--civic-primary)]" />
            <span>6. {isHi ? 'NAGAR SETU तकनीकी सहायता' : 'NAGAR SETU Platform Technical Support'}</span>
          </div>
          <p className="text-xs opacity-80 leading-relaxed">
            {isHi
              ? 'खाते से जुड़े प्रश्न, शिकायत आईडी सहायता, या तकनीकी त्रुटि की सूचना देने के लिए प्लेटफॉर्म सहायता ईमेल पर संपर्क करें।'
              : 'For platform technical assistance, accessibility feedback, official verification queries, or reporting incorrect directory links, contact the platform maintainer:'}
          </p>
          <div className="space-y-2 text-xs">
            <a href="mailto:subhashmourya0973@gmail.com" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-civic-primary">
              <Mail className="w-4 h-4" />
              <span>subhashmourya0973@gmail.com</span>
            </a>
            <div className="flex items-center gap-2 opacity-75 pt-1">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Platform Maintainer: Subhash Mourya · Smart • Transparent • People-Centric</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="civic-card p-8 space-y-5 text-sm leading-relaxed">
        <h1 className="text-3xl font-extrabold text-[var(--civic-navy)]">{isHi ? 'गोपनीयता नीति' : 'Privacy Policy'}</h1>
        <p className="opacity-80">
          {isHi
            ? 'नगर सेतु नागरिकों की निजता का पूर्ण सम्मान करता है। हम आधार या अनावश्यक संवेदनशील पहचान विवरण एकत्र नहीं करते।'
            : 'NAGAR SETU collects only essential account and grievance details required to route and resolve civic complaints. We do not collect Aadhaar or unnecessary sensitive identity data.'}
        </p>
        <ul className="list-disc pl-5 space-y-2 opacity-80">
          <li>Passwords are hashed using Argon2id; sessions use HTTP-only cookies stored hashed in PostgreSQL.</li>
          <li>GPS coordinates are captured strictly with explicit citizen consent and are never required to submit a complaint.</li>
          <li>Uploaded complaint photographs and documents are stored in private storage buckets accessed only via short-lived signed URLs after role and ownership verification.</li>
          <li>Public complaint tracking and transparency charts display only anonymised aggregated records.</li>
          <li>Citizens may submit account or data-deletion requests from their dashboard Privacy &amp; Security panel.</li>
        </ul>
      </div>
    </div>
  );
};

export const TermsOfUsePage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="civic-card p-8 space-y-5 text-sm leading-relaxed">
        <h1 className="text-3xl font-extrabold text-[var(--civic-navy)]">{isHi ? 'उपयोग की शर्तें' : 'Terms of Use'}</h1>
        <p className="opacity-80">
          {isHi
            ? 'यह एक स्वतंत्र नागरिक प्रौद्योगिकी मंच है — स्मार्ट • पारदर्शी • जन-केंद्रित। यह उत्तर प्रदेश सरकार का आधिकारिक पोर्टल होने का दावा नहीं करता।'
            : 'NAGAR SETU is an independent civic-technology platform (Smart • Transparent • People-Centric). It is not an official portal of the Government of Uttar Pradesh unless formal government authorisation is obtained.'}
        </p>
        <ul className="list-disc pl-5 space-y-2 opacity-80">
          <li>Platform SLA resolution windows are configurable service targets, not statutory deadlines.</li>
          <li>NAGAR SAHAYAK AI assists with classification and summaries; it never independently rejects complaints or makes binding administrative decisions.</li>
          <li>Authority accounts are strictly restricted to verified officials approved by an authorised Platform Administrator via single-use expiring activation links.</li>
          <li>Abusive, spam, or fabricated submissions may result in account suspension under audit logging.</li>
        </ul>
      </div>
    </div>
  );
};
