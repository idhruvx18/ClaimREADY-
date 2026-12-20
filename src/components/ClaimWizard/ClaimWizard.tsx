import React, { useState } from 'react';
import { Language, PolicyData, MedicalDocument, ClaimReadinessSummary } from '../../types';
import { getTranslation } from '../../translations';
import { PolicyUploadStep } from './PolicyUploadStep';
import { DocumentUploadStep } from './DocumentUploadStep';
import { ReviewStep } from './ReviewStep';
import { EngineAnalysisView } from './EngineAnalysisView';
import { ReportStep } from './ReportStep';
import { runIntelligenceEngine } from '../../services/intelligenceEngine';

interface ClaimWizardProps {
  currentLang: Language;
  policy: PolicyData | null;
  documents: MedicalDocument[];
  summary: ClaimReadinessSummary | null;
  onPolicyChange: (policy: PolicyData) => void;
  onDocumentsChange: (docs: MedicalDocument[]) => void;
  onSummaryChange: (summary: ClaimReadinessSummary) => void;
  onStartNewClaim: () => void;
  onGoToWorkspace: () => void;
}

const INK  = '#191A23';
const LIME = '#B9FF66';
const BG   = '#F3F3F3';
const FONT = "'Segoe UI', system-ui, sans-serif";

export const ClaimWizard: React.FC<ClaimWizardProps> = ({
  currentLang, policy, documents, summary,
  onPolicyChange, onDocumentsChange, onSummaryChange,
  onStartNewClaim, onGoToWorkspace,
}) => {
  const t = getTranslation(currentLang);
  const [currentStep, setCurrentStep] = useState<number>(1);

  const handleRunEngine = () => {
    if (policy) {
      const generatedSummary = runIntelligenceEngine(policy, documents);
      onSummaryChange(generatedSummary);
      setCurrentStep(4);
    }
  };

  const steps = [
    { num: 1, label: t.wizard.step1 },
    { num: 2, label: t.wizard.step2 },
    { num: 3, label: t.wizard.step3 },
    { num: 4, label: t.wizard.step4 },
    { num: 5, label: t.wizard.step5 },
  ];

  return (
    <div style={{ background: 'transparent', minHeight: '100vh', fontFamily: FONT, padding: '28px 24px' }}>

      {/* no local bg blobs — global gradient in App.tsx */}

      <div style={{ maxWidth: 1000, margin: '0 auto', position: 'relative', zIndex: 1 }}>

        {/* ── Stepper ── */}
        <div style={{
          background: '#fff',
          border: `1px solid ${INK}`,
          borderRadius: 16,
          padding: '14px 20px',
          marginBottom: 28,
          boxShadow: `4px 4px 0 ${INK}`,
          overflowX: 'auto',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            minWidth: 520, gap: 0,
          }}>
            {steps.map((st, idx) => {
              const isActive    = currentStep === st.num;
              const isCompleted = currentStep > st.num;
              const canClick    = isCompleted || (st.num <= 3 && !!policy);

              /* Bubble colours */
              let bubbleBg    = '#e5e7eb';
              let bubbleColor = '#6b7280';
              let textColor   = '#9ca3af';
              if (isActive)    { bubbleBg = INK;   bubbleColor = LIME; textColor = INK; }
              if (isCompleted) { bubbleBg = LIME;  bubbleColor = INK;  textColor = INK; }

              return (
                <React.Fragment key={st.num}>
                  <button
                    onClick={() => canClick && setCurrentStep(st.num)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: 'none', border: 'none',
                      cursor: canClick ? 'pointer' : 'default',
                      padding: '4px 2px', flexShrink: 0,
                    }}
                  >
                    {/* Bubble */}
                    <span style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: bubbleBg, color: bubbleColor,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 800,
                      border: isActive ? `2px solid ${INK}` : isCompleted ? `1px solid ${INK}` : '1px solid #d1d5db',
                      boxShadow: isActive ? `2px 2px 0 ${LIME}` : 'none',
                      flexShrink: 0,
                      transition: 'all .2s',
                    }}>
                      {isCompleted ? '✓' : st.num}
                    </span>
                    {/* Label — hidden below 500 px via CSS */}
                    <span style={{
                      fontSize: 12, fontWeight: isActive ? 800 : 600,
                      color: textColor,
                      display: 'inline',
                      whiteSpace: 'nowrap',
                    }}
                      className="cr-step-label"
                    >
                      {st.label}
                    </span>
                  </button>

                  {/* Connector */}
                  {idx < steps.length - 1 && (
                    <div style={{
                      flex: 1, height: 2, margin: '0 6px',
                      background: currentStep > idx + 1 ? LIME : '#e5e7eb',
                      border: currentStep > idx + 1 ? `1px solid ${INK}` : 'none',
                      borderRadius: 99,
                      transition: 'background .3s',
                    }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* ── Step content ── */}
        <div style={{
          background: '#fff',
          border: `1px solid ${INK}`,
          borderRadius: 16,
          padding: '28px 28px',
          boxShadow: `4px 4px 0 ${INK}`,
        }}>
          {/* Guard: later steps are meaningless without an extracted policy. */}
          {!policy && currentStep > 1 ? (
            <div style={{ textAlign: 'center', padding: '32px 8px' }}>
              <p style={{ fontSize: 14, color: INK, marginBottom: 16 }}>{t.wizard.stepGuard}</p>
              <button
                onClick={() => setCurrentStep(1)}
                style={{
                  padding: '12px 24px', borderRadius: 12, fontSize: 13, fontWeight: 700,
                  background: INK, color: '#fff', border: `1px solid ${INK}`,
                  boxShadow: `3px 3px 0 ${LIME}`, cursor: 'pointer',
                }}
              >
                {t.wizard.step1}
              </button>
            </div>
          ) : (
            <>
          {currentStep === 1 && (
            <PolicyUploadStep
              currentLang={currentLang}
              policy={policy}
              onPolicyReady={onPolicyChange}
              onNext={() => setCurrentStep(2)}
            />
          )}
          {currentStep === 2 && (
            <DocumentUploadStep
              currentLang={currentLang}
              documents={documents}
              onDocumentsChange={onDocumentsChange}
              onNext={() => setCurrentStep(3)}
              onBack={() => setCurrentStep(1)}
            />
          )}
          {currentStep === 3 && policy && (
            <ReviewStep
              currentLang={currentLang}
              policy={policy}
              documents={documents}
              onNext={handleRunEngine}
              onBack={() => setCurrentStep(2)}
            />
          )}
          {currentStep === 4 && summary && (
            <EngineAnalysisView
              currentLang={currentLang}
              summary={summary}
              onNext={() => setCurrentStep(5)}
              onBack={() => setCurrentStep(3)}
            />
          )}
          {currentStep === 5 && summary && policy && (
            <ReportStep
              currentLang={currentLang}
              summary={summary}
              policy={policy}
              documents={documents}
              onStartNewClaim={onStartNewClaim}
              onGoToWorkspace={onGoToWorkspace}
            />
          )}
            </>
          )}
        </div>

      </div>
    </div>
  );
};
