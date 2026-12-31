import React from 'react';
import { Linkedin, Mail } from 'lucide-react';

export const DeveloperProfileSection: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <section
      aria-label="Meet the Developer"
      className={compact ? 'space-y-3' : 'civic-card p-6 sm:p-7'}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--civic-primary)]">
            Meet the Developer
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-[var(--civic-navy)]">
            Subhash Mourya
          </h3>
          <p className="text-xs sm:text-sm text-[var(--civic-text-muted)] leading-relaxed">
            Building NAGAR SETU to make civic complaint management more accessible, transparent and organised.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="https://www.linkedin.com/in/subhashm2005/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0A66C2] text-white text-xs font-bold hover:opacity-95"
            aria-label="Subhash Mourya LinkedIn"
          >
            <Linkedin className="w-4 h-4" />
            <span>LinkedIn</span>
          </a>

          <a
            href="mailto:subhashmourya0973@gmail.com"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--civic-border)] bg-[var(--civic-surface-2)] text-xs font-bold hover:border-[var(--civic-primary)]"
            aria-label="Email Subhash Mourya"
          >
            <Mail className="w-4 h-4 text-[var(--civic-primary)]" />
            <span>subhashmourya0973@gmail.com</span>
          </a>
        </div>
      </div>
    </section>
  );
};
