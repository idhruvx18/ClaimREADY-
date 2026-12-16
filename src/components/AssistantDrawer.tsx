import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles, ShieldCheck, FileText, Bot } from 'lucide-react';
import { Language, PolicyData, MedicalDocument, IntelligenceFinding, AssistantMessage } from '../types';
import { getTranslation } from '../translations';
import { answerUserQuestion } from '../services/assistantService';

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  policy: PolicyData | null;
  documents: MedicalDocument[];
  findings: IntelligenceFinding[];
}

/* ── design tokens ── */
const INK   = '#191A23';
const LIME  = '#B9FF66';
const WHITE = '#FFFFFF';
const BG    = '#F3F3F3';
const MUTED = '#6C6C6C';
const FONT  = "'Segoe UI', system-ui, sans-serif";

export const AssistantDrawer: React.FC<AssistantDrawerProps> = ({
  isOpen, onClose, currentLang, policy, documents, findings,
}) => {
  if (!isOpen) return null;

  const t = getTranslation(currentLang);
  const bottomRef = useRef<HTMLDivElement>(null);

  const welcomeText =
    !policy
      ? currentLang === 'hi'
        ? 'कृपया पहले अपनी पॉलिसी और मेडिकल दस्तावेज़ अपलोड करें। उसके बाद मैं आपके दस्तावेज़ों के आधार पर सवालों के जवाब दे सकता हूँ।'
        : currentLang === 'pa'
        ? 'ਕਿਰਪਾ ਕਰਕੇ ਪਹਿਲਾਂ ਆਪਣੀ ਪਾਲਿਸੀ ਅਤੇ ਮੈਡੀਕਲ ਦਸਤਾਵੇਜ਼ ਅਪਲੋਡ ਕਰੋ। ਫਿਰ ਮੈਂ ਤੁਹਾਡੇ ਦਸਤਾਵੇਜ਼ਾਂ ਦੇ ਆਧਾਰ ਤੇ ਜਵਾਬ ਦੇ ਸਕਦਾ ਹਾਂ।'
        : currentLang === 'bn'
        ? 'অনুগ্রহ করে প্রথমে আপনার পলিসি এবং মেডিকেল নথি আপলোড করুন। তারপর আমি আপনার নথির ভিত্তিতে প্রশ্নের উত্তর দিতে পারব।'
        : 'Please upload your policy and medical documents first. Once uploaded, I can answer questions strictly grounded in your records.'
      : currentLang === 'hi' ? 'नमस्ते! मैं आपका CLAIM MATE सहायक हूँ। पॉलिसी शर्तों, बिलों या गायब दस्तावेजों के बारे में पूछें।'
      : currentLang === 'pa' ? 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ CLAIM MATE ਸਹਾਇਕ ਹਾਂ।'
      : currentLang === 'bn' ? 'নমস্কার! আমি আপনার CLAIM MATE সহকারী।'
      : 'Hello! I am your CLAIM MATE assistant. I can answer questions about your policy clauses, hospital bills, date inconsistencies, or missing documents — strictly grounded in your uploaded records.';

  const initialWelcome: AssistantMessage = {
    id: 'welcome',
    sender: 'assistant',
    text: welcomeText,
    timestamp: 'Just now',
    suggestedQuestions: [t.assistant.chip1, t.assistant.chip2, t.assistant.chip3, t.assistant.chip4, t.assistant.chip5],
  };

  const [messages, setMessages] = useState<AssistantMessage[]>([initialWelcome]);
  const [inputText, setInputText] = useState('');

  /* Auto-scroll to bottom on new message */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (textToSend?: string) => {
    const question = (textToSend ?? inputText).trim();
    if (!question) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: question,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const reply = answerUserQuestion(question, policy, documents, findings, currentLang);
    setMessages(prev => [...prev, userMsg, reply]);
    setInputText('');
  };

  return (
    <>
      <style>{`
        @keyframes crSlideIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        .cr-drawer-panel {
          animation: crSlideIn 0.28s cubic-bezier(0.34,1.1,0.64,1) both;
        }
        .cr-msg-scroll::-webkit-scrollbar { width: 4px; }
        .cr-msg-scroll::-webkit-scrollbar-track { background: transparent; }
        .cr-msg-scroll::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 99px; }
        .cr-chip-btn {
          padding: 5px 11px;
          border-radius: 8px;
          font-size: 11px;
          font-weight: 600;
          border: 1px solid ${INK};
          background: ${WHITE};
          color: ${INK};
          cursor: pointer;
          box-shadow: 2px 2px 0 ${INK};
          transition: transform .15s, box-shadow .15s;
          text-align: left;
          line-height: 1.4;
          font-family: ${FONT};
        }
        .cr-chip-btn:hover {
          transform: translateY(-1px);
          box-shadow: 3px 4px 0 ${INK};
          background: ${LIME};
        }
        .cr-send-btn {
          width: 38px; height: 38px;
          border-radius: 10px;
          border: 1px solid ${INK};
          background: ${INK};
          color: ${WHITE};
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          box-shadow: 2px 2px 0 ${LIME};
          transition: transform .15s, box-shadow .15s;
          flex-shrink: 0;
        }
        .cr-send-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 3px 4px 0 ${LIME};
        }
        .cr-send-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .cr-input {
          flex: 1;
          padding: 9px 14px;
          border-radius: 10px;
          border: 1px solid ${INK};
          font-size: 12px;
          font-family: ${FONT};
          color: ${INK};
          background: ${WHITE};
          outline: none;
          box-shadow: 2px 2px 0 #d1d5db;
          transition: box-shadow .15s;
        }
        .cr-input:focus {
          box-shadow: 2px 2px 0 ${INK};
        }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 50,
          background: 'rgba(14,15,20,0.45)',
          backdropFilter: 'blur(3px)',
        }}
      />

      {/* Panel */}
      <div
        className="cr-drawer-panel"
        style={{
          position: 'fixed', right: 0, top: 0, bottom: 0,
          width: '100%', maxWidth: 420,
          zIndex: 51,
          display: 'flex', flexDirection: 'column',
          background: BG,
          borderLeft: `1px solid ${INK}`,
          boxShadow: `-6px 0 0 ${LIME}`,
          fontFamily: FONT,
        }}
      >
        {/* ── Header ── */}
        <div style={{
          background: INK, padding: '14px 18px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Logo badge */}
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: LIME, border: `1px solid rgba(255,255,255,0.15)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Bot size={18} color={INK} strokeWidth={2.2} />
            </div>
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 800, color: WHITE, margin: 0, letterSpacing: -0.3 }}>
                {t.assistant.title}
              </h3>
              <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', margin: 0 }}>
                Grounded in your policy & documents
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: 30, height: 30, borderRadius: 8,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: 'rgba(255,255,255,0.6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', flexShrink: 0,
              transition: 'background .15s, color .15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.15)'; (e.currentTarget as HTMLElement).style.color = WHITE; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)'; }}
            aria-label="Close assistant"
          >
            <X size={15} />
          </button>
        </div>

        {/* ── Grounded AI notice ── */}
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 8,
          padding: '9px 16px',
          background: 'rgba(185,255,102,0.1)',
          borderBottom: `1px solid rgba(185,255,102,0.3)`,
          flexShrink: 0,
        }}>
          <ShieldCheck size={14} color={LIME} style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 11, color: INK, margin: 0, lineHeight: 1.55, fontWeight: 500 }}>
            {t.assistant.noHallucinationNote}
          </p>
        </div>

        {/* ── Messages ── */}
        <div
          className="cr-msg-scroll"
          style={{
            flex: 1, overflowY: 'auto',
            padding: '16px 14px',
            display: 'flex', flexDirection: 'column', gap: 16,
          }}
        >
          {messages.map(msg => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              {/* Bubble */}
              <div style={{
                maxWidth: '88%',
                padding: '11px 14px',
                borderRadius: msg.sender === 'user' ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                fontSize: 12.5,
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
                ...(msg.sender === 'user'
                  ? {
                      background: INK,
                      color: WHITE,
                      border: `1px solid ${INK}`,
                      boxShadow: `3px 3px 0 ${LIME}`,
                    }
                  : {
                      background: WHITE,
                      color: INK,
                      border: `1px solid ${INK}`,
                      boxShadow: `3px 3px 0 #d1d5db`,
                    }),
              }}>
                {msg.text}

                {/* Grounded sources */}
                {msg.groundedSources && msg.groundedSources.length > 0 && (
                  <div style={{
                    marginTop: 10, paddingTop: 8,
                    borderTop: '1px solid rgba(25,26,35,0.12)',
                  }}>
                    <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', color: MUTED, textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>
                      Grounded citations:
                    </span>
                    {msg.groundedSources.map((src, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 5, fontSize: 10, color: MUTED, marginBottom: 3 }}>
                        <FileText size={10} style={{ flexShrink: 0, marginTop: 1 }} />
                        <span style={{ fontFamily: 'monospace', lineHeight: 1.5 }}>
                          {src.documentName}: {src.pageOrExcerpt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Timestamp */}
              <span style={{ fontSize: 10, color: MUTED, marginTop: 4, paddingLeft: 2 }}>
                {msg.timestamp}
              </span>

              {/* Suggested chips */}
              {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                <div style={{ marginTop: 10, width: '100%' }}>
                  <span style={{
                    fontSize: 9, fontWeight: 800, letterSpacing: '0.08em',
                    color: MUTED, textTransform: 'uppercase', display: 'block', marginBottom: 6,
                  }}>
                    Suggested questions:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {msg.suggestedQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(q)}
                        className="cr-chip-btn"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* ── Input bar ── */}
        <div style={{
          padding: '12px 14px',
          borderTop: `1px solid ${INK}`,
          background: WHITE,
          flexShrink: 0,
        }}>
          <form
            onSubmit={e => { e.preventDefault(); handleSend(); }}
            style={{ display: 'flex', gap: 8, alignItems: 'center' }}
          >
            <input
              className="cr-input"
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={t.assistant.inputPlaceholder}
              autoFocus
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="cr-send-btn"
              aria-label="Send"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
};
