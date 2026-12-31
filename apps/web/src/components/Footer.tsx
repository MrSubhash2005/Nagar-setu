import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ExternalLink, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DeveloperProfileSection } from './DeveloperProfileSection';

export const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [devModalOpen, setDevModalOpen] = useState(false);

  return (
    <footer className="bg-[var(--civic-surface)] border-t border-[var(--civic-border)] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <img
              src="/assets/nagar-setu-logo.png"
              alt="NAGAR SETU"
              className="h-12 w-auto object-contain"
            />
            <div>
              <div className="font-extrabold text-lg leading-tight">
                <span className="text-[var(--civic-navy)]">NAGAR </span>
                <span className="text-[var(--civic-primary)]">SETU</span>
              </div>
              <div className="text-[11px] font-bold text-[var(--civic-teal)]">
                {t('footer.motto')}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed opacity-75">
            {i18n.language === 'hi'
              ? 'उत्तर प्रदेश के 10 जिलों में नागरिक शिकायत प्रबंधन, विभागीय समन्वय और पारदर्शी प्रशासन के लिए एक स्वतंत्र नागरिक प्रौद्योगिकी मंच।'
              : 'Connecting Citizens. Empowering Authorities. Improving Governance — across 10 districts of Uttar Pradesh as an independent civic technology platform.'}
          </p>
        </div>

        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--civic-navy)] mb-3">
            {i18n.language === 'hi' ? 'प्लेटफ़ॉर्म' : 'Platform'}
          </h5>
          <ul className="space-y-2 text-xs font-medium opacity-85">
            <li><Link to="/how-it-works" className="hover:text-[var(--civic-primary)]">{t('nav.howItWorks')}</Link></li>
            <li><Link to="/track" className="hover:text-[var(--civic-primary)]">{t('nav.track')}</Link></li>
            <li><Link to="/services" className="hover:text-[var(--civic-primary)]">{t('nav.services')}</Link></li>
            <li><Link to="/districts" className="hover:text-[var(--civic-primary)]">{t('nav.districts')}</Link></li>
            <li><Link to="/know-your-city" className="hover:text-[var(--civic-primary)]">{t('nav.knowYourCity')}</Link></li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--civic-navy)] mb-3">
            {i18n.language === 'hi' ? 'प्रमुख जिले' : 'Featured Districts'}
          </h5>
          <ul className="space-y-2 text-xs font-medium opacity-85">
            <li><Link to="/districts/gorakhpur" className="hover:text-[var(--civic-primary)]">Gorakhpur (GKP)</Link></li>
            <li><Link to="/districts/lucknow" className="hover:text-[var(--civic-primary)]">Lucknow (LKO)</Link></li>
            <li><Link to="/districts/varanasi" className="hover:text-[var(--civic-primary)]">Varanasi (VNS)</Link></li>
            <li><Link to="/districts/prayagraj" className="hover:text-[var(--civic-primary)]">Prayagraj (PRY)</Link></li>
            <li><Link to="/districts/ayodhya" className="hover:text-[var(--civic-primary)]">Ayodhya (AYO)</Link></li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--civic-navy)] mb-3">
            {i18n.language === 'hi' ? 'नीति एवं प्रशासन' : 'Governance & Support'}
          </h5>
          <ul className="space-y-2 text-xs font-medium opacity-85">
            <li><Link to="/privacy" className="hover:text-[var(--civic-primary)]">{t('footer.privacy')}</Link></li>
            <li><Link to="/terms" className="hover:text-[var(--civic-primary)]">{t('footer.terms')}</Link></li>
            <li><Link to="/contact" className="hover:text-[var(--civic-primary)]">{t('nav.contact')}</Link></li>
            <li><Link to="/authority/login" className="hover:text-[var(--civic-primary)]">{i18n.language === 'hi' ? 'अधिकारी पोर्टल लॉगिन' : 'Authority Portal Login'}</Link></li>
            <li><Link to="/authority/request-access" className="hover:text-[var(--civic-primary)]">{i18n.language === 'hi' ? 'अधिकारी पहुँच अनुरोध' : 'Authority Verification Request'}</Link></li>
            <li><Link to="/admin/login" className="hover:text-[var(--civic-primary)]">{t('footer.adminPortal')}</Link></li>
            <li>
              <button
                type="button"
                onClick={() => setDevModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[var(--civic-primary)] font-bold hover:underline"
                data-testid="meet-developer-footer-btn"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{t('footer.meetDeveloper')}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--civic-border)] py-4 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-xs opacity-75">
        <span>{t('footer.copyright')}</span>
        <a
          href="https://up.gov.in"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 hover:underline"
        >
          <span>{i18n.language === 'hi' ? 'उत्तर प्रदेश आधिकारिक सूचना स्रोत' : 'UP Public Reference Portal'}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Meet the Developer Modal (Accessible from Footer & About Page) */}
      {devModalOpen && (
        <div
          className="fixed inset-0 z-[9000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDevModalOpen(false)}
        >
          <div
            className="civic-card max-w-xl w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDevModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <DeveloperProfileSection compact />
          </div>
        </div>
      )}
    </footer>
  );
};
