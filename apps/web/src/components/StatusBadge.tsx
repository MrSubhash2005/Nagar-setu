import React from 'react';
import { useTranslation } from 'react-i18next';

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  RECEIVED: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  ASSIGNED: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  AWAITING_INFORMATION: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  RESOLVED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  CITIZEN_FEEDBACK: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  CLOSED: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
  REOPENED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  ESCALATED: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  TRANSFERRED: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300',
  REJECTED: 'bg-red-200 text-red-900 dark:bg-red-950/60 dark:text-red-300',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const { t } = useTranslation();
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-800';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${cls}`}>
      {t(`status.${status}`, status)}
    </span>
  );
};
