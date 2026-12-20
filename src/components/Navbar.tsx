import React, { useState } from 'react';
import {
  Shield,
  Globe,
  Lock,
  RotateCcw,
  FolderKanban,
  MessageSquare,
  Home,
  FileText,
} from 'lucide-react';
import { Language } from '../types';
import { getTranslation } from '../translations';

interface NavbarProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  activeView: 'landing' | 'workspace' | 'wizard' | 'assistant';
  onNavigate: (view: 'landing' | 'workspace' | 'wizard' | 'assistant') => void;
  onOpenPrivacy: () => void;
  onReset: () => void;
  isDemoActive?: boolean;
}

const DOCK_COLLAPSED = 64;   // px — icon only
const DOCK_EXPANDED  = 200;  // px — icon + label

export const Navbar: React.FC<NavbarProps> = ({
  currentLang,
  onLanguageChange,
  activeView,
  onNavigate,
  onOpenPrivacy,
  onReset,
  isDemoActive,
}) => {
  const t = getTranslation(currentLang);
  const [hoveredId, setHoveredId]   = useState<string | null>(null);
  const [langOpen,  setLangOpen]    = useState(false);

  // Dock itself widens when anything is hovered
  const dockIsOpen = hoveredId !== null || langOpen;

  const navItems = [
    { id: 'landing',   label: t.nav.home,      icon: Home,          action: () => onNavigate('landing') },
    { id: 'workspace', label: t.nav.dashboard,  icon: FolderKanban,  action: () => onNavigate('workspace') },
    { id: 'wizard',    label: t.nav.newClaim,   icon: FileText,      action: () => onNavigate('wizard') },
    { id: 'assistant', label: t.nav.assistant,  icon: MessageSquare, action: () => onNavigate('assistant') },
  ];

  // Demo loading is intentionally NOT offered here; the demo is reachable from the
  // landing page hero button and the workspace empty state only.
  const utilItems: {
    id: string; label: string; icon: React.ElementType;
    action: () => void; danger?: boolean;
  }[] = [
    { id: 'privacy', label: t.nav.privacy,    icon: Lock,      action: onOpenPrivacy },
    { id: 'reset',   label: t.nav.reset,      icon: RotateCcw, action: onReset, danger: true },
  ];

  /* ── Shared item renderer ── */
  const DockItem = ({
    id, label, icon: Icon, action,
    isActive = false, danger = false,
  }: {
    id: string; label: string; icon: React.ElementType;
    action: () => void; isActive?: boolean; danger?: boolean;
  }) => {
    const hovered = hoveredId === id;

    // Background colour
    let bg = 'transparent';
    if (isActive)             bg = '#B9FF66';
    else if (hovered && danger) bg = 'rgba(239,68,68,0.15)';
    else if (hovered)         bg = 'rgba(255,255,255,0.09)';

    // Icon / label colour
    let color = 'rgba(255,255,255,0.4)';
    if (isActive)               color = '#191A23';
    else if (hovered && danger) color = '#f87171';
    else if (hovered)           color = '#fff';

    return (
      <button
        onMouseEnter={() => setHoveredId(id)}
        onMouseLeave={() => setHoveredId(null)}
        onClick={action}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          width: dockIsOpen ? DOCK_EXPANDED - 20 : 40,
          height: 40,
          padding: '0 11px',
          margin: '2px 12px',
          borderRadius: 12,
          border: 'none',
          cursor: 'pointer',
          background: bg,
          color,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          transition: 'width 0.25s cubic-bezier(0.34,1.2,0.64,1), background 0.18s, color 0.18s, transform 0.18s',
          transform: hovered ? 'scale(1.04)' : 'scale(1)',
          flexShrink: 0,
        }}
      >
        {/* Icon — always visible */}
        <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <Icon size={17} strokeWidth={isActive ? 2.5 : 2} />
        </span>

        {/* Label — fades in when dock is open */}
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            letterSpacing: '0.01em',
            opacity: dockIsOpen ? 1 : 0,
            transform: dockIsOpen ? 'translateX(0)' : 'translateX(-6px)',
            transition: 'opacity 0.2s ease 0.05s, transform 0.2s ease 0.05s',
            pointerEvents: 'none',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <>
      {/* ═══════════════════════════════
          LEFT DOCK  (desktop ≥ 769px)
      ═══════════════════════════════ */}
      <aside
        onMouseLeave={() => { setHoveredId(null); setLangOpen(false); }}
        role="navigation"
        aria-label="Main navigation"
        style={{
          position: 'fixed',
          left: 0, top: 0, bottom: 0,
          /* Dock itself expands so labels aren't clipped */
          width: dockIsOpen ? DOCK_EXPANDED : DOCK_COLLAPSED,
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          padding: '18px 0 22px',
          background: 'rgba(14,15,20,0.97)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(14px)',
          transition: 'width 0.25s cubic-bezier(0.34,1.2,0.64,1)',
          overflow: 'hidden',
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        {/* Logo */}
        <button
          onClick={() => onNavigate('landing')}
          aria-label="CLAIM MATE home"
          style={{
            position: 'relative',
            width: 36, height: 36,
            borderRadius: 10,
            background: '#B9FF66',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 14px 0',
            flexShrink: 0,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.transform = 'scale(1.08)';
            (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(185,255,102,0.3)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.transform = 'scale(1)';
            (e.currentTarget as HTMLElement).style.boxShadow = 'none';
          }}
        >
          <Shield size={18} color="#191A23" strokeWidth={2.5} />
          {isDemoActive && (
            <span style={{
              position: 'absolute', top: -3, right: -3,
              width: 9, height: 9, borderRadius: '50%',
              background: '#f59e0b', border: '2px solid #0e0f14',
              animation: 'crPulse 2s ease-in-out infinite',
            }} />
          )}
        </button>

        {/* Divider */}
        <div style={{ width: 32, height: 1, background: 'rgba(255,255,255,0.08)', margin: '12px 16px' }} />

        {/* Main nav */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
          {navItems.map(item => (
            <DockItem
              key={item.id}
              id={item.id}
              label={item.label}
              icon={item.icon}
              action={item.action}
              isActive={activeView === item.id}
            />
          ))}
        </nav>

        {/* Divider */}
        <div style={{ width: 32, height: 1, background: 'rgba(255,255,255,0.08)', margin: '10px 16px' }} />

        {/* Utility items */}
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>

          {/* Language picker */}
          <div style={{ position: 'relative' }}>
            <button
              onMouseEnter={() => { setHoveredId('lang'); setLangOpen(true); }}
              onMouseLeave={() => setHoveredId(null)}
              aria-label="Language"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: dockIsOpen ? DOCK_EXPANDED - 20 : 40,
                height: 40,
                padding: '0 11px',
                margin: '2px 12px',
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                background: hoveredId === 'lang' ? 'rgba(255,255,255,0.09)' : 'transparent',
                color: hoveredId === 'lang' ? '#fff' : 'rgba(255,255,255,0.4)',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                transition: 'width 0.25s cubic-bezier(0.34,1.2,0.64,1), background 0.18s, color 0.18s',
                flexShrink: 0,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <Globe size={16} strokeWidth={2} />
              </span>
              <span style={{
                fontSize: 12.5, fontWeight: 600,
                opacity: dockIsOpen ? 1 : 0,
                transform: dockIsOpen ? 'translateX(0)' : 'translateX(-6px)',
                transition: 'opacity 0.2s ease 0.05s, transform 0.2s ease 0.05s',
                pointerEvents: 'none',
              }}>
                {currentLang.toUpperCase()}
              </span>
            </button>

            {/* Language flyout */}
            {langOpen && (
              <div
                onMouseEnter={() => setLangOpen(true)}
                onMouseLeave={() => setLangOpen(false)}
                style={{
                  position: 'absolute',
                  left: DOCK_EXPANDED,
                  top: 0,
                  background: '#1a1b26',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  padding: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                  zIndex: 60,
                  minWidth: 130,
                }}
              >
                {([
                  { value: 'en' as Language, label: 'English' },
                  { value: 'hi' as Language, label: 'हिंदी' },
                  { value: 'pa' as Language, label: 'ਪੰਜਾਬੀ' },
                  { value: 'bn' as Language, label: 'বাংলা' },
                ]).map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { onLanguageChange(opt.value); setLangOpen(false); }}
                    style={{
                      padding: '7px 12px',
                      fontSize: 12,
                      fontWeight: 500,
                      borderRadius: 7,
                      border: 'none',
                      background: currentLang === opt.value ? 'rgba(185,255,102,0.12)' : 'transparent',
                      color: currentLang === opt.value ? '#B9FF66' : 'rgba(255,255,255,0.6)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      whiteSpace: 'nowrap',
                      transition: 'background 0.15s, color 0.15s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.background = 'rgba(185,255,102,0.12)';
                      (e.currentTarget as HTMLElement).style.color = '#B9FF66';
                    }}
                    onMouseLeave={e => {
                      if (currentLang !== opt.value) {
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                        (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)';
                      }
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {utilItems.map(item => (
            <DockItem
              key={item.id}
              id={item.id}
              label={item.label}
              icon={item.icon}
              action={item.action}
              danger={item.danger}
            />
          ))}
        </div>
      </aside>

      {/* Keyframe for demo dot pulse */}
      <style>{`
        @keyframes crPulse {
          0%,100% { opacity:1; transform:scale(1); }
          50%      { opacity:0.45; transform:scale(0.7); }
        }
        /* Mobile bottom bar */
        @media (max-width: 768px) {
          .cr-dock-aside { display: none !important; }
          .cr-mobile-bar { display: flex !important; }
        }
        .cr-mobile-bar {
          display: none;
          position: fixed;
          bottom: 0; left: 0; right: 0;
          height: 60px;
          background: rgba(14,15,20,0.97);
          border-top: 1px solid rgba(255,255,255,0.08);
          z-index: 50;
          align-items: center;
          justify-content: space-around;
          padding: 0 8px;
          backdrop-filter: blur(12px);
          font-family: 'Segoe UI', system-ui, sans-serif;
        }
        .cr-mb-btn {
          display: flex; flex-direction: column;
          align-items: center; gap: 2px;
          padding: 6px 14px; border-radius: 10px;
          border: none; background: transparent;
          cursor: pointer; color: rgba(255,255,255,0.4);
          font-size: 10px; font-weight: 600;
          min-height: 44px; min-width: 44px;
          transition: color 0.15s, background 0.15s;
        }
        .cr-mb-btn.active { color: #191A23; background: #B9FF66; border-radius: 12px; }
      `}</style>

      {/* ═══════════════════════════════
          MOBILE BOTTOM BAR
      ═══════════════════════════════ */}
      <div className="cr-mobile-bar" role="navigation" aria-label="Mobile navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              className={`cr-mb-btn${isActive ? ' active' : ''}`}
              onClick={item.action}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
};
