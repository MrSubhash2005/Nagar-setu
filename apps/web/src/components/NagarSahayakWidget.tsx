import React, { useMemo, useRef, useState } from 'react';
import { Bot, Languages, RefreshCw, RotateCcw, Send, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { api, extractErrorMessage } from '../lib/api';

interface ChatMsg {
  sender: 'user' | 'ai';
  text: string;
  draft?: {
    suggestedCategoryCode?: string;
    suggestedDepartmentCode?: string;
    suggestedPriority?: string;
  } | null;
  quickReplies?: string[];
}

interface NagarSahayakWidgetProps {
  onApplyDraft?: (draft: { suggestedCategoryCode?: string; suggestedPriority?: string }) => void;
}

export const NagarSahayakWidget: React.FC<NagarSahayakWidgetProps> = ({ onApplyDraft }) => {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [langMode, setLangMode] = useState<'auto' | 'en' | 'hi'>(i18n.language === 'hi' ? 'hi' : 'auto');
  const effectiveHi = langMode === 'hi' || (langMode === 'auto' && i18n.language === 'hi');

  const initialGreeting = useMemo<ChatMsg>(() => {
    const role = user?.primaryRole;
    if (role === 'AUTHORITY') {
      return {
        sender: 'ai',
        text: effectiveHi
          ? 'नमस्ते अधिकारी! मैं आपका कतार सारांश बता सकता हूँ, नागरिक उत्तर ड्राफ्ट कर सकता हूँ या शिकायत का संक्षिप्त विवरण तैयार कर सकता हूँ।'
          : 'Hello Officer! I can summarize your pending/overdue department queue, draft polite responses, or triage complaint descriptions.',
        quickReplies: effectiveHi
          ? ['लंबित शिकायतों का सारांश', 'आधिकारिक उत्तर ड्राफ्ट', 'अतिरिक्त जानकारी उत्तर ड्राफ्ट']
          : ['Summarize pending queue', 'Draft official response', 'Draft awaiting info reply'],
      };
    }
    if (role === 'SUPER_ADMIN' || role === 'DISTRICT_ADMIN') {
      return {
        sender: 'ai',
        text: effectiveHi
          ? 'नमस्ते एडमिन! सभी 10 जिलों के शिकायत रुझान, SLA जोखिम या अनआवंटित कतार विश्लेषण के लिए पूछें।'
          : 'Hello Admin! Ask about district-wise complaint trends, overdue SLA alerts, or unrouted queues across all 10 districts.',
        quickReplies: effectiveHi
          ? ['जिलावार रुझान दिखाएं', 'SLA चेतावनी सारांश']
          : ['District-wise trends', 'SLA & backlog alerts'],
      };
    }
    return {
      sender: 'ai',
      text: effectiveHi
        ? 'नमस्ते! मैं नगर सहायक AI हूँ। आप मुझसे शिकायत दर्ज करने के चरण, सही विभाग व श्रेणी सुझाव, या अपनी शिकायत स्थिति के बारे में पूछ सकते हैं।'
        : 'Hello! I am NAGAR SAHAYAK AI. Ask me how NAGAR SETU works, describe a civic issue for category & department suggestions, or check your complaint status.',
      quickReplies: effectiveHi
        ? ['नगर सेतु कैसे काम करता है?', 'शिकायत कैसे दर्ज करें?', 'शिकायत की स्थितियां समझें', 'मेरी शिकायत की स्थिति बताएं']
        : ['How does NAGAR SETU work?', 'How to register a complaint?', 'Explain complaint statuses', 'Check my complaint status'],
    };
  }, [user?.primaryRole, effectiveHi]);

  const [messages, setMessages] = useState<ChatMsg[]>([initialGreeting]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const dispatchQuery = async (textToSend: string, appendUserBubble = true) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setErrorBanner('');
    setLastFailedPrompt(null);
    if (appendUserBubble) {
      setMessages((prev) => [...prev, { sender: 'user', text: trimmed }]);
    }
    setInput('');
    setLoading(true);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);

    try {
      const resp = await api.post('/ai/chat', {
        message: trimmed,
        language: langMode,
      });
      const data = resp.data?.data;
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: data?.reply || 'Response received.',
          draft: data?.structured_draft || null,
          quickReplies: Array.isArray(data?.quick_replies) ? data.quick_replies : [],
        },
      ]);
    } catch (err) {
      setLastFailedPrompt(trimmed);
      setErrorBanner(extractErrorMessage(err, effectiveHi ? 'AI से संपर्क नहीं हो सका।' : 'Unable to reach AI assistant right now.'));
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void dispatchQuery(input, true);
  };

  const resetConversation = () => {
    setMessages([initialGreeting]);
    setErrorBanner('');
    setLastFailedPrompt(null);
    setInput('');
  };

  const quickTranslate = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setErrorBanner('');
    try {
      const target = /[\u0900-\u097F]/.test(trimmed) ? 'en' : 'hi';
      const resp = await api.post('/ai/translate-assist', {
        text: trimmed,
        targetLanguage: target,
      });
      const d = resp.data?.data;
      setMessages((prev) => [
        ...prev,
        { sender: 'user', text: `[Translate → ${target.toUpperCase()}]: ${trimmed}` },
        { sender: 'ai', text: `${d.translated_text}\n(${d.note})` },
      ]);
      setInput('');
    } catch (err) {
      setErrorBanner(extractErrorMessage(err, 'Translation unavailable right now.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="civic-card flex flex-col h-[500px] sm:h-[520px] max-h-[80vh] overflow-hidden">
      {/* Header with Language Mode Switcher & New Chat button */}
      <div className="px-3 sm:px-4 py-3 bg-[var(--civic-navy)] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-[#F4A340]" />
          <div>
            <div className="text-sm font-extrabold flex items-center gap-1.5">
              <span>NAGAR SAHAYAK AI</span>
              <Sparkles className="w-3.5 h-3.5 text-[#F4A340]" />
            </div>
            <div className="text-[11px] opacity-80">
              {effectiveHi ? 'सरल हिंदी व अंग्रेज़ी नागरिक सहायक' : 'Friendly Bilingual Guidance (EN / HI)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <div className="inline-flex rounded-lg bg-white/10 p-0.5" role="group" aria-label="AI Language Mode">
            {(['auto', 'en', 'hi'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setLangMode(m)}
                className={`px-2 py-1 rounded-md font-bold transition ${
                  langMode === m ? 'bg-[#8957FF] text-white' : 'text-white/80 hover:text-white'
                }`}
              >
                {m === 'auto' ? 'Auto' : m === 'en' ? 'EN' : 'हिन्दी'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetConversation}
            title={effectiveHi ? 'नई बातचीत शुरू करें' : 'Start New Conversation'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{effectiveHi ? 'नई चैट' : 'New Chat'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Message Thread */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 bg-[var(--civic-bg)]">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-line leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[var(--civic-primary)] text-white rounded-br-sm'
                  : 'bg-[var(--civic-surface)] border border-[var(--civic-border)] rounded-bl-sm'
              }`}
            >
              {m.text}
            </div>

            {m.draft && onApplyDraft && (
              <button
                type="button"
                onClick={() => onApplyDraft(m.draft!)}
                className="mt-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[#0F766E] text-white hover:opacity-90"
              >
                {effectiveHi ? 'सुझाव फ़ॉर्म में भरें' : 'Apply Suggestion to Complaint Form'}
              </button>
            )}

            {m.sender === 'ai' && idx === messages.length - 1 && m.quickReplies && m.quickReplies.length > 0 && !loading && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {m.quickReplies.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void dispatchQuery(chip, true)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[var(--civic-primary)]/40 bg-[var(--civic-surface)] text-[var(--civic-navy)] hover:bg-[var(--civic-primary)]/10 transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--civic-surface)] border border-[var(--civic-border)] text-xs opacity-80">
            <span className="inline-flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--civic-primary)] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--civic-primary)] animate-bounce [animation-delay:0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--civic-primary)] animate-bounce [animation-delay:0.3s]" />
            </span>
            <span>{effectiveHi ? 'नगर सहायक AI उत्तर तैयार कर रहा है...' : 'NAGAR SAHAYAK AI is thinking...'}</span>
          </div>
        )}

        {errorBanner && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2">
            <span>{errorBanner}</span>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void dispatchQuery(lastFailedPrompt, false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-700 text-white font-bold"
              >
                <RefreshCw className="w-3 h-3" /> {effectiveHi ? 'पुनः प्रयास' : 'Retry'}
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Composer */}
      <form onSubmit={handleSubmit} className="p-2.5 sm:p-3 border-t border-[var(--civic-border)] bg-[var(--civic-surface)] flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={effectiveHi ? 'अपना प्रश्न या समस्या सरल शब्दों में लिखें...' : 'Ask a question or describe an issue...'}
          className="civic-input flex-1 !py-2 text-xs sm:text-sm"
        />
        <button
          type="button"
          onClick={quickTranslate}
          title={effectiveHi ? 'हिंदी-अंग्रेज़ी अनुवाद सहायता' : 'Hindi-English Translate Assist'}
          className="px-2.5 py-2 rounded-lg border border-[var(--civic-border)] hover:bg-[var(--civic-surface-2)] shrink-0"
        >
          <Languages className="w-4 h-4 text-[var(--civic-teal)]" />
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-3.5 sm:px-4 py-2 rounded-lg btn-civic-primary disabled:opacity-50 inline-flex items-center gap-1 shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
