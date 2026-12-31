import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCheck2, Route, Shield, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DeveloperProfileSection } from '../components/DeveloperProfileSection';

export const AboutHowPage: React.FC<{ mode: 'about' | 'how' }> = ({ mode }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const lifecycle = [
    {
      step: '1',
      title: isHi ? 'शिकायत पंजीकरण (Submitted)' : 'Citizen Submission (Submitted)',
      desc: isHi
        ? 'नागरिक जिला, शहरी/ग्रामीण क्षेत्र, श्रेणी, विवरण और वैकल्पिक फोटो/GPS के साथ शिकायत दर्ज करते हैं।'
        : 'Citizen selects district, urban/rural jurisdiction, category, description, and optional photo/GPS.',
    },
    {
      step: '2',
      title: isHi ? 'स्वचालित विभाग रूटिंग (Received / Assigned)' : 'Backend Routing & Assignment',
      desc: isHi
        ? 'बैकएंड रूटिंग इंजन सत्यापित नियमों से सही विभाग तय करता है और स्थायी शिकायत आईडी बनाता है।'
        : 'Database generates unique district Complaint ID (NS-XXX-2026-000001) and routes to verified department.',
    },
    {
      step: '3',
      title: isHi ? 'विभागीय कार्रवाई (In Progress)' : 'Department Action (In Progress)',
      desc: isHi
        ? 'अधिकारी शिकायत स्वीकार करते हैं, स्थल निरीक्षण करते हैं या आवश्यक जानकारी का अनुरोध करते हैं।'
        : 'Verified authority accepts, assigns field officers, updates status, or requests clarification.',
    },
    {
      step: '4',
      title: isHi ? 'समाधान प्रमाण एवं फीडबैक (Resolved → Closed)' : 'Resolution Proof & Citizen Feedback',
      desc: isHi
        ? 'समाधान फोटो अपलोड होने के बाद नागरिक रेटिंग दे सकते हैं या अधूरे कार्य पर पुनः खोलने का अनुरोध कर सकते हैं।'
        : 'Department uploads resolution evidence; citizen rates satisfaction or requests reopening if incomplete.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="civic-card p-8 bg-gradient-to-br from-[var(--civic-surface)] to-[var(--civic-surface-2)]">
        <span className="inline-block px-3 py-1 rounded-full bg-[var(--civic-primary)]/10 text-[var(--civic-navy)] text-xs font-bold uppercase mb-3">
          {mode === 'about'
            ? isHi
              ? 'हमारे बारे में'
              : 'About NAGAR SETU'
            : isHi
            ? 'यह कैसे काम करता है'
            : 'How NAGAR SETU Works'}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-4">
          {mode === 'about'
            ? isHi
              ? 'नागरिकों और स्थानीय विभागों के बीच पारदर्शी डिजिटल पुल'
              : 'A Unified Civic Bridge Across 10 UP Districts'
            : isHi
            ? 'दर्ज होने से निस्तारण तक हर चरण की पारदर्शी प्रक्रिया'
            : 'End-to-End Complaint Lifecycle & Accountability'}
        </h1>
        <p className="text-sm sm:text-base opacity-80 max-w-3xl leading-relaxed">
          {isHi
            ? 'नगर सेतु एक स्वतंत्र नागरिक प्रौद्योगिकी मंच है — स्मार्ट • पारदर्शी • जन-केंद्रित। यह उत्तर प्रदेश के 10 जिलों के नागरिकों को उनके संबंधित विभागों से जोड़ता है, शिकायतों की स्थायी ट्रैकिंग देता है और द्विभाषी AI सहायता प्रदान करता है।'
            : 'NAGAR SETU (Smart • Transparent • People-Centric) is an independent civic technology platform connecting citizens with district-level public-service departments across 10 districts of Uttar Pradesh. It does not claim official Uttar Pradesh government endorsement unless formally authorised.'}
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link to="/register" className="px-5 py-2.5 rounded-full btn-civic-primary text-sm">
            {isHi ? 'नागरिक खाता बनाएं' : 'Register as Citizen'}
          </Link>
          <Link to="/track" className="px-5 py-2.5 rounded-full border border-[var(--civic-primary)] text-[var(--civic-navy)] text-sm font-bold hover:bg-[var(--civic-primary)]/10">
            {isHi ? 'शिकायत ट्रैक करें' : 'Track a Complaint'}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {lifecycle.map((item) => (
          <div key={item.step} className="civic-card p-6">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2D1B69] to-[#8957FF] text-white font-extrabold flex items-center justify-center mb-4">
              {item.step}
            </div>
            <h3 className="font-extrabold text-base mb-2">{item.title}</h3>
            <p className="text-xs opacity-75 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="civic-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--civic-navy)] font-extrabold">
            <Users className="w-5 h-5" />
            <span>{isHi ? 'नागरिकों के लिए' : 'For Citizens'}</span>
          </div>
          <ul className="space-y-2 text-xs opacity-80">
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>{isHi ? 'जिला-वार स्थायी शिकायत आईडी और पूरा टाइमलाइन इतिहास।' : 'Permanent district Complaint ID with complete timestamped history.'}</span></li>
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>{isHi ? 'वैकल्पिक GPS व मानचित्र पिन और बिना GPS के भी उपयोग।' : 'Optional GPS permission with interactive map pin or manual address.'}</span></li>
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>{isHi ? 'हिंदी और अंग्रेज़ी दोनों भाषाओं में पूर्ण सुविधा।' : 'Full bilingual Hindi & English interface and notifications.'}</span></li>
          </ul>
        </div>
        <div className="civic-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--civic-teal)] font-extrabold">
            <Shield className="w-5 h-5" />
            <span>{isHi ? 'अधिकारियों एवं सुरक्षा के लिए' : 'Governance & Security Architecture'}</span>
          </div>
          <ul className="space-y-2 text-xs opacity-80">
            <li className="flex gap-2"><FileCheck2 className="w-4 h-4 text-[#0F766E] shrink-0" /><span>{isHi ? 'अधिकारियों के लिए सार्वजनिक पंजीकरण बंद — केवल एक-बार एडमिन निमंत्रण।' : 'No unrestricted authority signup; single-use hashed invitation tokens + Admin approval.'}</span></li>
            <li className="flex gap-2"><Route className="w-4 h-4 text-[#0F766E] shrink-0" /><span>{isHi ? 'संदिग्ध या अस्पष्ट रूटिंग हेतु सुपरवाइज़र समीक्षा कतार।' : 'Ambiguous complaints go to supervisor review queue rather than being dropped.'}</span></li>
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" /><span>{isHi ? 'अपरिवर्तनीय ऑडिट लॉग और निजी फाइल स्टोरेज।' : 'Immutable audit logs and private signed-URL attachment storage.'}</span></li>
          </ul>
        </div>
      </div>

      {/* Meet the Developer Section (Section 6: accessible on About Page & Footer) */}
      <DeveloperProfileSection />
    </div>
  );
};
