import React, { useState, useEffect } from 'react';
import { Language, PolicyData, MedicalDocument, ClaimReadinessSummary } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './components/LandingPage';
import { WorkspaceDashboard } from './components/WorkspaceDashboard';
import { ClaimWizard } from './components/ClaimWizard/ClaimWizard';
import { AssistantDrawer } from './components/AssistantDrawer';
import { PrivacyModal } from './components/PrivacyModal';
import { samplePolicyData, sampleMedicalDocuments, sampleReadinessSummary } from './sampleData/fictionalClaim';
import { generateClaimReportPdf } from './services/reportGenerator';

export function App() {
  const [currentLang, setCurrentLang] = useState<Language>(() => {
    // Session-only persistence: the choice lives for the browser tab session and
    // is cleared when the tab closes (no durable storage of user state).
    try {
      return (sessionStorage.getItem('claimmate_lang') as Language) || 'en';
    } catch {
      return 'en';
    }
  });

  const [activeView, setActiveView] = useState<'landing' | 'workspace' | 'wizard' | 'assistant'>('landing');
  const [policy, setPolicy] = useState<PolicyData | null>(null);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [summary, setSummary] = useState<ClaimReadinessSummary | null>(null);
  const [isDemoActive, setIsDemoActive] = useState<boolean>(false);

  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  // Sync language with session storage (cleared on tab close)
  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    try {
      sessionStorage.setItem('claimmate_lang', lang);
    } catch {
      // Storage unavailable; in-memory preference still applies.
    }
  };

  // 1-Click Load Demo Sample Claim (Ravi Kumar)
  const handleLoadSample = () => {
    setPolicy(samplePolicyData);
    setDocuments(sampleMedicalDocuments);
    setSummary(sampleReadinessSummary);
    setIsDemoActive(true);
    setActiveView('wizard');
  };

  // Start a fresh claim
  const handleStartNewClaim = () => {
    setPolicy(null);
    setDocuments([]);
    setSummary(null);
    setIsDemoActive(false);
    setActiveView('wizard');
  };

  // Reset all session data: in-memory state, storage, and any caches.
  const handleResetAll = () => {
    setPolicy(null);
    setDocuments([]);
    setSummary(null);
    setIsDemoActive(false);
    setIsAssistantOpen(false);
    setIsPrivacyOpen(false);
    setActiveView('landing');
    try {
      sessionStorage.clear();
      localStorage.clear();
    } catch {
      // Storage may be unavailable (private mode); in-memory state is cleared above.
    }
    // Best-effort cache wipe (no service worker is registered by this app).
    if (typeof caches !== 'undefined') {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => undefined);
    }
  };

  // Download PDF Report
  const handleDownloadReport = () => {
    if (summary && policy) {
      const doc = generateClaimReportPdf(summary, policy, documents);
      doc.save(`CLAIMMATE_Dossier_${summary.claimReference}.pdf`);
    } else {
      // If no claim is active, load demo and download
      const doc = generateClaimReportPdf(sampleReadinessSummary, samplePolicyData, sampleMedicalDocuments);
      doc.save(`CLAIMMATE_Dossier_SAMPLE.pdf`);
    }
  };

  return (
    <div
      className="min-h-screen font-sans cr-app-root"
      style={{ background: '#f7fff0', position: 'relative' }}
    >
      {/* ── Animated light green gradient background ── */}
      <style>{`
        @keyframes crGradientShift {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .cr-bg-gradient {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background: linear-gradient(
            135deg,
            #ffffff 0%,
            #f2ffe8 18%,
            #eaffd6 35%,
            #f8fff4 50%,
            #f0ffe2 65%,
            #ffffff 82%,
            #ebffda 100%
          );
          background-size: 400% 400%;
          animation: crGradientShift 14s ease infinite;
        }
        /* Soft lime bloom that follows the cursor */
        .cr-bg-bloom {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background: radial-gradient(
            700px circle at var(--mx, 50%) var(--my, 40%),
            rgba(185,255,102,0.18) 0%,
            transparent 70%
          );
          transition: background 0.35s ease;
        }
        /* Content sits above bg layers */
        .cr-content-layer {
          position: relative;
          z-index: 1;
        }
      `}</style>

      <div className="cr-bg-gradient" />
      <div className="cr-bg-bloom" id="crBloom" />

      {/* Mouse-tracking bloom script — runs once on mount */}
      <script dangerouslySetInnerHTML={{ __html: `
        (function() {
          var bloom = document.getElementById('crBloom');
          if (!bloom) return;
          document.addEventListener('mousemove', function(e) {
            var x = (e.clientX / window.innerWidth * 100).toFixed(1) + '%';
            var y = (e.clientY / window.innerHeight * 100).toFixed(1) + '%';
            bloom.style.setProperty('--mx', x);
            bloom.style.setProperty('--my', y);
          });
        })();
      ` }} />

      <div className="cr-content-layer">
      {/* Left dock sidebar */}
      <Navbar
        currentLang={currentLang}
        onLanguageChange={handleLanguageChange}
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'assistant') {
            setIsAssistantOpen(true);
          } else {
            setActiveView(view);
          }
        }}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onReset={handleResetAll}
        isDemoActive={isDemoActive}
      />

      {/* Content area — offset right on desktop, offset bottom on mobile */}
      <div
        style={{
          marginLeft: 'var(--dock-offset, 64px)',
          paddingBottom: 'var(--mobile-bar-offset, 0)',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <style>{`
          @media (max-width: 768px) {
            :root {
              --dock-offset: 0px;
              --mobile-bar-offset: 60px;
            }
          }
          @media (min-width: 769px) {
            :root {
              --dock-offset: 64px;
              --mobile-bar-offset: 0px;
            }
          }
        `}</style>

      {/* Main View Router */}
      <main className="flex-1">
        {activeView === 'landing' && (
          <LandingPage
            currentLang={currentLang}
            onStartClaim={handleStartNewClaim}
            onLoadDemo={handleLoadSample}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
          />
        )}

        {activeView === 'workspace' && (
          <WorkspaceDashboard
            currentLang={currentLang}
            summary={summary}
            policy={policy}
            documents={documents}
            onStartNewClaim={handleStartNewClaim}
            onLoadDemo={handleLoadSample}
            onContinueWorkflow={() => setActiveView('wizard')}
            onDownloadReport={handleDownloadReport}
            onReset={handleResetAll}
          />
        )}

        {activeView === 'wizard' && (
          <ClaimWizard
            currentLang={currentLang}
            policy={policy}
            documents={documents}
            summary={summary}
            onPolicyChange={(p) => setPolicy(p)}
            onDocumentsChange={(docs) => setDocuments(docs)}
            onSummaryChange={(s) => setSummary(s)}
            onStartNewClaim={handleStartNewClaim}
            onGoToWorkspace={() => setActiveView('workspace')}
          />
        )}
      </main>

        {/* Persistent Footer */}
        <Footer
          currentLang={currentLang}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          onNavigate={(view) => {
            if (view === 'assistant') {
              setIsAssistantOpen(true);
            } else {
              setActiveView(view);
            }
          }}
        />
      </div>{/* end content wrapper */}

      {/* Grounded Assistant Drawer */}
      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        currentLang={currentLang}
        policy={policy}
        documents={documents}
        findings={summary?.findings || []}
      />

      {/* Privacy and Responsible AI Modal */}
      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        currentLang={currentLang}
      />

      </div>{/* end cr-content-layer */}
    </div>
  );
}

export default App;
