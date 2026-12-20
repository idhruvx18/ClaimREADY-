import React, { useState } from 'react';
import {
  UploadCloud, FileText, CheckCircle2, Sparkles,
  Edit3, ArrowRight, Loader2, AlertCircle,
} from 'lucide-react';
import { Language, PolicyData } from '../../types';
import { getTranslation } from '../../translations';
import { extractTextFromPdf } from '../../services/pdfExtractor';
import { parsePolicyDocument } from '../../services/policyParser';
import { samplePolicyData } from '../../sampleData/fictionalClaim';
import { ExtractedReviewModal } from '../ExtractedReviewModal';

interface PolicyUploadStepProps {
  currentLang: Language;
  policy: PolicyData | null;
  onPolicyReady: (policy: PolicyData) => void;
  onNext: () => void;
}

const INK   = '#191A23';
const LIME  = '#B9FF66';
const BG    = '#F3F3F3';
const WHITE = '#FFFFFF';
const MUTED = '#6C6C6C';
const FONT  = "'Segoe UI', system-ui, sans-serif";

export const PolicyUploadStep: React.FC<PolicyUploadStepProps> = ({
  currentLang, policy, onPolicyReady, onNext,
}) => {
  const t = getTranslation(currentLang);
  const [isProcessing,    setIsProcessing]    = useState(false);
  const [errorMsg,        setErrorMsg]        = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [dragOver,        setDragOver]        = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please upload a PDF file for your policy schedule.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('This file is larger than 15 MB. Please upload a smaller PDF.');
      return;
    }
    try {
      setIsProcessing(true); setErrorMsg(null);
      const pdfResult = await extractTextFromPdf(file);
      onPolicyReady(parsePolicyDocument(pdfResult));
    } catch {
      setErrorMsg('Unable to parse this PDF. Try another file or use the sample policy.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = () => {
    setIsProcessing(true); setErrorMsg(null);
    setTimeout(() => { onPolicyReady(samplePolicyData); setIsProcessing(false); }, 400);
  };

  return (
    <div style={{ fontFamily: FONT }}>

      {/* Step header */}
      <h2 style={{ fontSize: 22, fontWeight: 900, color: INK, margin: '0 0 6px', letterSpacing: -0.4 }}>
        {t.policyStep.title}
      </h2>
      <p style={{ fontSize: 13, color: MUTED, margin: '0 0 28px', lineHeight: 1.6 }}>
        {t.policyStep.desc}
      </p>

      {/* Upload zone + demo card */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 mb-6">

        {/* Drop zone */}
        <label
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => {
            e.preventDefault(); setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) {
              const fakeEvent = { target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>;
              handleFileUpload(fakeEvent);
            }
          }}
          style={{
            position: 'relative',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            minHeight: 180, padding: 32, borderRadius: 14,
            border: `2px dashed ${dragOver ? INK : '#cbd5e1'}`,
            background: dragOver ? 'rgba(185,255,102,0.06)' : WHITE,
            cursor: 'pointer',
            transition: 'border-color .2s, background .2s',
          }}
        >
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileUpload}
            disabled={isProcessing}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
          />
          {isProcessing ? (
            <>
              <Loader2 size={36} color="#2563eb" style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ fontSize: 13, fontWeight: 700, color: INK, marginTop: 12 }}>{t.policyStep.analyzing}</p>
              <p style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>Extracting clauses in browser memory…</p>
            </>
          ) : (
            <>
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: BG, border: `1px solid #e2e8f0`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14,
              }}>
                <UploadCloud size={22} color="#2563eb" />
              </div>
              <p style={{ fontSize: 13, fontWeight: 700, color: INK, margin: 0 }}>
                {t.policyStep.dropzone}
              </p>
              <p style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                {t.policyStep.supportedFormats}
              </p>
            </>
          )}
        </label>

        {/* Demo card */}
        <div style={{
          borderRadius: 14, padding: 20,
          background: INK, border: `1px solid ${INK}`,
          boxShadow: `4px 4px 0 ${LIME}`,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sparkles size={13} color={LIME} />
              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', color: LIME, textTransform: 'uppercase' }}>
                Fictional Gig Worker Policy
              </span>
            </div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: WHITE, margin: '0 0 8px' }}>
              Star Micro Health Shield
            </h4>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 1.65, margin: 0 }}>
              Pre-loaded micro-insurance schedule for Ravi Kumar — ₹1,50,000 sum insured, 1% room rent limit, 24-month waiting periods.
            </p>
          </div>
          <button
            onClick={handleLoadSample}
            disabled={isProcessing}
            style={{
              marginTop: 18, width: '100%', padding: '11px 0',
              borderRadius: 10, fontSize: 12, fontWeight: 700,
              background: LIME, color: INK, border: `1px solid ${INK}`,
              cursor: 'pointer', textAlign: 'center',
              transition: 'transform .18s',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'}
          >
            {t.policyStep.loadDemoPolicy}
          </button>
        </div>
      </div>

      {/* Error */}
      {errorMsg && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 14px', borderRadius: 10, marginBottom: 16,
          background: '#fff1f2', border: '1px solid #fecdd3', fontSize: 12, color: '#9f1239',
        }}>
          <AlertCircle size={15} color="#e11d48" style={{ flexShrink: 0 }} />
          {errorMsg}
        </div>
      )}

      {/* Extracted results */}
      {policy && (
        <div style={{
          border: `1px solid ${INK}`, borderRadius: 14,
          background: WHITE, boxShadow: `4px 4px 0 ${INK}`,
          overflow: 'hidden',
        }}>
          {/* Result header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px', borderBottom: `1px solid #e5e7eb`,
            background: BG,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: '#f0fdf4', border: '1px solid #bbf7d0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <CheckCircle2 size={15} color="#16a34a" />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 800, color: INK, margin: 0 }}>{t.policyStep.extractedTitle}</p>
                <p style={{ fontSize: 11, color: MUTED, margin: 0 }}>{t.policyStep.extractedDesc}</p>
              </div>
            </div>
            <button
              onClick={() => setIsEditModalOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600,
                background: WHITE, color: INK, border: `1px solid ${INK}`,
                boxShadow: '2px 2px 0 #d1d5db', cursor: 'pointer',
              }}
            >
              <Edit3 size={12} /> {t.policyStep.editBtn}
            </button>
          </div>

          {/* Key terms grid */}
          <div style={{ padding: 20 }}>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10, marginBottom: 16,
            }}>
              {[
                { label: t.policyStep.holder,    val: policy.policyholderName,                       tag: '✓ Verified',       tagColor: '#16a34a' },
                { label: t.policyStep.policyNum, val: policy.policyNumber,                           tag: '✓ Page 1',         tagColor: '#16a34a', mono: true },
                { label: t.policyStep.sumInsured,val: policy.sumInsured > 0 ? `₹${policy.sumInsured.toLocaleString('en-IN')}` : 'Not detected', tag: policy.sumInsured > 0 ? 'Floater / Individual' : 'Please verify manually', tagColor: policy.sumInsured > 0 ? MUTED : '#d97706' },
                { label: t.policyStep.roomRent,  val: policy.roomRentLimit,                          tag: 'Sub-limit applies', tagColor: '#d97706' },
                { label: t.policyStep.icuLimit,  val: policy.icuLimit,                               tag: '',                 tagColor: MUTED },
                { label: t.policyStep.ambulance, val: policy.ambulanceCover,                         tag: '',                 tagColor: MUTED },
                { label: t.policyStep.period,    val: `${policy.policyPeriod.from} → ${policy.policyPeriod.to}`, tag: '', tagColor: MUTED, wide: true },
              ].map((f, i) => (
                <div
                  key={i}
                  style={{
                    padding: '10px 14px', borderRadius: 10,
                    background: BG, border: '1px solid #e5e7eb',
                    gridColumn: f.wide ? 'span 2' : undefined,
                  }}
                >
                  <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, display: 'block', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {f.label}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: INK, fontFamily: f.mono ? 'monospace' : undefined }}>
                    {f.val}
                  </span>
                  {f.tag && (
                    <span style={{ display: 'block', fontSize: 10, color: f.tagColor, fontWeight: 600, marginTop: 2 }}>
                      {f.tag}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Waiting periods + exclusions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
              <div style={{ padding: '12px 14px', borderRadius: 10, background: BG, border: '1px solid #e5e7eb' }}>
                <p style={{ fontSize: 11, fontWeight: 800, color: INK, textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 8px' }}>
                  {t.policyStep.waitingPeriods} ({policy.waitingPeriods.length})
                </p>
                {policy.waitingPeriods.map((wp, i) => (
                  <div key={i} style={{ display: 'flex', gap: 7, fontSize: 11, color: INK, lineHeight: 1.6, marginBottom: 3 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb', marginTop: 5, flexShrink: 0 }} />
                    <span><strong>{wp.condition}:</strong> {wp.periodMonths} month(s)</span>
                  </div>
                ))}
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 10, background: BG, border: '1px solid #e5e7eb' }}>
                <p style={{ fontSize: 11, fontWeight: 800, color: INK, textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 8px' }}>
                  {t.policyStep.exclusions} ({policy.exclusions.length})
                </p>
                {policy.exclusions.map((ex, i) => (
                  <div key={i} style={{ display: 'flex', gap: 7, fontSize: 11, color: INK, lineHeight: 1.6, marginBottom: 3 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#e11d48', marginTop: 5, flexShrink: 0 }} />
                    <span>{ex.description}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Continue */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={onNext}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '12px 24px', borderRadius: 10, fontSize: 13, fontWeight: 700,
                  background: INK, color: WHITE, border: `1px solid ${INK}`,
                  boxShadow: `3px 3px 0 ${LIME}`, cursor: 'pointer',
                  transition: 'transform .18s',
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'}
              >
                {t.policyStep.verifyBtn} <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spin keyframe for loader */}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      {policy && (
        <ExtractedReviewModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          policy={policy}
          onSave={(updated) => onPolicyReady(updated)}
        />
      )}
    </div>
  );
};
