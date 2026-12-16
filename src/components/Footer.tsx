import React from 'react';
import { Shield, Lock, FileCheck } from 'lucide-react';
import { Language } from '../types';
import { getTranslation } from '../translations';

interface FooterProps {
  currentLang: Language;
  onOpenPrivacy: () => void;
  onNavigate: (view: 'landing' | 'workspace' | 'wizard' | 'assistant') => void;
}

export const Footer: React.FC<FooterProps> = ({ currentLang, onOpenPrivacy, onNavigate }) => {
  const t = getTranslation(currentLang);

  return (
    <footer style={{ background: '#191A23', fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div className="max-w-6xl mx-auto px-4 py-14">

        {/* Top row */}
        <div
          className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-10"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}
        >
          {/* Brand */}
          <button
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: '#B9FF66' }}
            >
              <Shield className="w-5 h-5" style={{ color: '#191A23' }} />
            </div>
            <span className="font-black text-lg tracking-tight" style={{ color: '#fff' }}>
              CLAIM<span style={{ color: '#B9FF66' }}> MATE</span>
            </span>
          </button>

          {/* Nav links */}
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            {[
              { label: t.nav.home,      action: () => onNavigate('landing') },
              { label: t.nav.dashboard, action: () => onNavigate('workspace') },
              { label: 'Claim Wizard',  action: () => onNavigate('wizard') },
              { label: t.nav.assistant, action: () => onNavigate('assistant') },
              { label: t.nav.privacy,   action: onOpenPrivacy },
            ].map((l, i) => (
              <button
                key={i}
                onClick={l.action}
                className="text-sm font-medium transition"
                style={{ color: 'rgba(255,255,255,0.55)', background: 'none', border: 'none', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#B9FF66')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.55)')}
              >
                {l.label}
              </button>
            ))}
          </nav>

          {/* Privacy badge */}
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{ background: 'rgba(185,255,102,0.1)', border: '1px solid rgba(185,255,102,0.3)', color: '#B9FF66' }}
          >
            <Lock className="w-3.5 h-3.5" />
            100% Client-Side
          </div>
        </div>

        {/* Middle: 3 columns */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-10 py-10"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}
        >
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: '#B9FF66' }}>
              About
            </h4>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>
              {t.brand.tagline}
            </p>
            <p className="text-xs leading-relaxed mt-3" style={{ color: 'rgba(255,255,255,0.35)' }}>
              Designed for gig workers, rural families, and first-time policyholders under the{' '}
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>Micro-Insurance Claim Settlement Assistance</span> hackathon track.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: '#B9FF66' }}>
              Platform Features
            </h4>
            <ul className="flex flex-col gap-2.5">
              {[
                'Policy PDF Extraction',
                'Medical Document OCR',
                'Evidence-to-Policy Engine',
                'Multilingual Assistant',
                'Claim Readiness Report',
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-sm" style={{ color: 'rgba(255,255,255,0.55)' }}>
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#B9FF66' }}></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: '#B9FF66' }}>
              Responsible AI
            </h4>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>
              CLAIM MATE never invents policy clauses or fake findings. Uncertain information is flagged as <span style={{ color: '#fbbf24' }}>Unclear</span> for human review.
            </p>
            <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                Does NOT predict claim approval or replace official TPA assessment.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            © {new Date().getFullYear()} CLAIM MATE · Built with React, TypeScript & Tailwind CSS
          </p>
          <div className="flex items-center gap-4">
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
              English · हिंदी · ਪੰਜਾਬੀ · বাংলা
            </span>
            <button
              onClick={onOpenPrivacy}
              className="text-xs underline transition"
              style={{ color: 'rgba(255,255,255,0.35)', background: 'none', border: 'none', cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#B9FF66')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
            >
              Privacy & Safeguards
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
