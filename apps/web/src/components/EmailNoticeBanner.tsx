import React from 'react';
import { MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface EmailNoticeBannerProps {
  /** Optional role-specific prefix or leading sentence shown before the domain activation notice. */
  prefix?: string;
  /** Optional follow-up guidance shown after the email notice. */
  suffix?: string;
  /** Visual variant suited for cards or compact toolbars. */
  variant?: 'default' | 'compact';
}

export const CONFIRMATION_NOTICE_EN =
  'Confirmation message has been sent to your email (after a safe domain service activation — Resend).';
export const CONFIRMATION_NOTICE_HI =
  'पुष्टिकरण संदेश आपके ईमेल पर भेजा गया है (सुरक्षित डोमेन सेवा सक्रियण के बाद — Resend)।';

/**
 * Displays the uniform NAGAR SETU email confirmation notice across Citizen,
 * Authority, and Admin workflows while external mail dispatch awaits safe domain activation.
 */
export const EmailNoticeBanner: React.FC<EmailNoticeBannerProps> = ({
  prefix,
  suffix,
  variant = 'default',
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const coreNotice = isHi ? CONFIRMATION_NOTICE_HI : CONFIRMATION_NOTICE_EN;

  return (
    <div
      role="status"
      className={`rounded-xl border border-[#8957FF]/30 bg-[#8957FF]/10 dark:bg-[#8957FF]/15 text-[var(--civic-text)] flex items-start gap-2.5 ${
        variant === 'compact' ? 'p-3 text-[11px]' : 'p-3.5 text-xs'
      }`}
    >
      <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--civic-primary)]" />
      <div className="space-y-0.5 leading-relaxed">
        <p>
          {prefix ? <strong className="mr-1">{prefix}</strong> : null}
          <span>{coreNotice}</span>
          {suffix ? <span className="ml-1 opacity-85">{suffix}</span> : null}
        </p>
      </div>
    </div>
  );
};
