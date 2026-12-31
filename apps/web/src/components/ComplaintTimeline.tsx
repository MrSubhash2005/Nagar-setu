import React from 'react';
import { Check, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from './StatusBadge';

export interface HistoryItem {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  remarks?: string | null;
  createdAt: string;
  department?: { nameEn: string; nameHi: string } | null;
  actor?: { primaryRole?: string; profile?: { fullName?: string } | null } | null;
}

const CORE_STAGES = ['SUBMITTED', 'RECEIVED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'];

export const ComplaintTimeline: React.FC<{ currentStatus: string; history: HistoryItem[] }> = ({
  currentStatus,
  history,
}) => {
  const { t, i18n } = useTranslation();
  const activeIdx = CORE_STAGES.indexOf(currentStatus);

  return (
    <div className="space-y-5">
      {/* Visual Stepper */}
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {CORE_STAGES.map((stage, idx) => {
          const done = activeIdx >= idx;
          const isCurrent = stage === currentStatus;
          return (
            <div key={stage} className="text-center flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition ${
                  isCurrent
                    ? 'bg-[var(--civic-primary)] border-[var(--civic-primary)] text-white'
                    : done
                    ? 'bg-[var(--civic-navy)] border-[var(--civic-navy)] text-white'
                    : 'bg-[var(--civic-surface-2)] border-[var(--civic-border)] opacity-60'
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : idx + 1}
              </div>
              <div className="text-[11px] font-semibold mt-1 leading-tight">{t(`status.${stage}`, stage)}</div>
            </div>
          );
        })}
      </div>

      {/* Audit-grade timestamped history */}
      <div className="space-y-3 border-l-2 border-[var(--civic-border)] pl-4 ml-2">
        {history.map((item) => (
          <div key={item.id} className="relative">
            <div className="w-2.5 h-2.5 rounded-full bg-[var(--civic-primary)] absolute -left-[21px] top-1.5" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.newStatus} />
              <span className="inline-flex items-center gap-1 text-xs opacity-70">
                <Clock className="w-3 h-3" />
                {new Date(item.createdAt).toLocaleString()}
              </span>
              {item.department && (
                <span className="text-xs font-semibold text-[var(--civic-teal)]">
                  · {i18n.language === 'hi' ? item.department.nameHi : item.department.nameEn}
                </span>
              )}
            </div>
            {item.remarks && <p className="text-xs mt-1 opacity-85">{item.remarks}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};
