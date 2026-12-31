import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface ChallengeData {
  mode: 'cloudflare-turnstile' | 'local-dev-challenge';
  siteKey?: string;
  challengeId?: string;
  prompt?: string;
  signature?: string;
  expiresAt?: number;
}

interface CaptchaWidgetProps {
  onTokenChange: (token: string) => void;
  refreshSignal?: number;
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id: string) => void;
    };
  }
}

export const CaptchaWidget: React.FC<CaptchaWidgetProps> = ({ onTokenChange, refreshSignal = 0 }) => {
  const { t, i18n } = useTranslation();
  const [challenge, setChallenge] = useState<ChallengeData | null>(null);
  const [answer, setAnswer] = useState('');
  const [verifiedLocal, setVerifiedLocal] = useState(false);
  const turnstileRef = useRef<HTMLDivElement | null>(null);

  const loadChallenge = useCallback(async () => {
    setVerifiedLocal(false);
    setAnswer('');
    onTokenChange('');
    try {
      const resp = await api.get('/auth/captcha-challenge');
      setChallenge(resp.data?.data);
    } catch {
      setChallenge(null);
    }
  }, [onTokenChange]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge, refreshSignal]);

  useEffect(() => {
    if (challenge?.mode !== 'cloudflare-turnstile' || !challenge.siteKey || !turnstileRef.current) return;
    const renderTurnstile = () => {
      if (window.turnstile && turnstileRef.current) {
        turnstileRef.current.innerHTML = '';
        window.turnstile.render(turnstileRef.current, {
          sitekey: challenge.siteKey,
          callback: (token: string) => onTokenChange(token),
          'expired-callback': () => onTokenChange(''),
        });
      }
    };
    if (window.turnstile) {
      renderTurnstile();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = renderTurnstile;
    document.body.appendChild(script);
  }, [challenge, onTokenChange]);

  const handleLocalChange = (val: string) => {
    setAnswer(val);
    if (!challenge || challenge.mode !== 'local-dev-challenge') return;
    const cleaned = val.trim();
    if (cleaned && /^\d+$/.test(cleaned)) {
      const token = `${challenge.challengeId}:${cleaned}:${challenge.expiresAt}:${challenge.signature}`;
      onTokenChange(token);
      setVerifiedLocal(true);
    } else {
      onTokenChange('');
      setVerifiedLocal(false);
    }
  };

  if (!challenge) {
    return (
      <div className="p-3 rounded-lg border border-dashed text-xs opacity-70">
        {i18n.language === 'hi' ? 'CAPTCHA लोड हो रहा है...' : 'Loading human verification...'}
      </div>
    );
  }

  if (challenge.mode === 'cloudflare-turnstile') {
    return (
      <div>
        <label className="block text-xs font-semibold mb-1.5">{t('auth.captchaLabel')}</label>
        <div ref={turnstileRef} />
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl border border-[var(--civic-border)] bg-[var(--civic-surface-2)]">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--civic-navy)]">
          <ShieldCheck className="w-4 h-4 text-[var(--civic-teal)]" />
          <span>{t('auth.captchaLabel')}</span>
        </div>
        <button
          type="button"
          onClick={loadChallenge}
          className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-75 hover:opacity-100"
        >
          <RefreshCw className="w-3 h-3" /> {i18n.language === 'hi' ? 'नया प्रश्न' : 'New'}
        </button>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="px-3 py-1.5 rounded-lg bg-[var(--civic-surface)] border border-[var(--civic-border)] font-mono font-bold text-sm">
          {challenge.prompt} = ?
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={answer}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={i18n.language === 'hi' ? 'उत्तर लिखें' : 'Enter answer'}
          aria-label="CAPTCHA answer"
          className="civic-input max-w-[130px] !py-1.5"
        />
        {verifiedLocal && (
          <span className="text-xs font-semibold text-[var(--civic-success)]">
            {i18n.language === 'hi' ? 'सत्यापित' : 'Ready'}
          </span>
        )}
      </div>
      <p className="text-[11px] opacity-65 mt-1.5">
        {i18n.language === 'hi'
          ? 'स्थानीय विकास सत्यापन मोड (प्रोडक्शन में Cloudflare Turnstile कुंजी से स्वतः सक्रिय होता है)।'
          : 'Local development verification mode (switches automatically to Cloudflare Turnstile when keys are configured).'}
      </p>
    </div>
  );
};
