import React from 'react';
import {
  FolderKanban, PlusCircle, Sparkles, FileText,
  CheckCircle2, AlertTriangle, AlertCircle, HelpCircle,
  Download, ArrowRight, RotateCcw, ShieldCheck,
} from 'lucide-react';
import { Language, ClaimReadinessSummary, PolicyData, MedicalDocument } from '../types';
import { getTranslation } from '../translations';

interface WorkspaceDashboardProps {
  currentLang: Language;
  summary: ClaimReadinessSummary | null;
  policy: PolicyData | null;
  documents: MedicalDocument[];
  onStartNewClaim: () => void;
  onLoadDemo: () => void;
  onContinueWorkflow: () => void;
  onDownloadReport: () => void;
  onReset: () => void;
}

/* ─── shared token ─── */
const INK   = '#191A23';
const LIME  = '#B9FF66';
const BG    = '#F3F3F3';
const WHITE = '#FFFFFF';
const MUTED = '#6C6C6C';
const FONT  = "'Segoe UI', system-ui, sans-serif";

const shadow = '4px 4px 0 ' + INK;
const shadowSm = '2px 2px 0 ' + INK;

export const WorkspaceDashboard: React.FC<WorkspaceDashboardProps> = ({
  currentLang, summary, policy, documents,
  onStartNewClaim, onLoadDemo, onContinueWorkflow, onDownloadReport, onReset,
}) => {
  const t = getTranslation(currentLang);

  /* ─── Empty state ─── */
  if (!summary && !policy && documents.length === 0) {
    return (
      <div
        style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: BG, fontFamily: FONT, padding: 24,
        }}
      >
        {/* no local bg blobs — global gradient handles this */}

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 480 }}>
          {/* Icon */}
          <div style={{
            width: 72, height: 72, borderRadius: 20,
            background: WHITE, border: `1px solid ${INK}`,
            boxShadow: shadow,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 24px',
          }}>
            <FolderKanban size={32} color={INK} strokeWidth={1.8} />
          </div>

          <h2 style={{ fontSize: 28, fontWeight: 900, color: INK, letterSpacing: -0.5, marginBottom: 10 }}>
            {t.dashboard.welcome}
          </h2>
          <p style={{ fontSize: 14, color: MUTED, lineHeight: 1.7, marginBottom: 32 }}>
            {t.dashboard.noClaimYet}
          </p>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={onStartNewClaim}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '14px 24px', borderRadius: 12, fontWeight: 700, fontSize: 13,
                background: INK, color: WHITE, border: `1px solid ${INK}`,
                boxShadow: `4px 4px 0 ${LIME}`, cursor: 'pointer',
                transition: 'transform .2s, box-shadow .2s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
            >
              <PlusCircle size={16} /> {t.dashboard.newClaimBtn}
            </button>

            <button
              onClick={onLoadDemo}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '14px 24px', borderRadius: 12, fontWeight: 700, fontSize: 13,
                background: WHITE, color: INK, border: `1px solid ${INK}`,
                boxShadow: shadow, cursor: 'pointer',
                transition: 'transform .2s, box-shadow .2s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
            >
              <Sparkles size={16} color="#7c3aed" /> {t.dashboard.sampleBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ─── Active claim ─── */
  const score = summary?.readinessScore ?? 70;
  const scoreColor = score >= 80 ? '#16a34a' : score >= 60 ? '#d97706' : '#dc2626';
  const scoreBg    = score >= 80 ? '#f0fdf4' : score >= 60 ? '#fffbeb' : '#fff1f2';
  const scoreBorder= score >= 80 ? '#bbf7d0' : score >= 60 ? '#fde68a' : '#fecdd3';

  return (
    <div style={{ background: 'transparent', minHeight: '100vh', fontFamily: FONT, padding: '32px 24px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>

        {/* ── Header ── */}
        <div style={{
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          gap: 16, marginBottom: 32, flexWrap: 'wrap',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
                background: LIME, color: INK, borderRadius: 6, padding: '2px 10px',
                border: `1px solid ${INK}`,
              }}>
                Active Claim Workspace
              </span>
              <span style={{ fontSize: 11, fontFamily: 'monospace', color: MUTED }}>
                {summary?.claimReference ?? 'CR-DRAFT'}
              </span>
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 900, color: INK, letterSpacing: -0.5, margin: 0 }}>
              {summary?.patientName ?? policy?.policyholderName ?? 'Claim In Progress'}
            </h1>
            <p style={{ fontSize: 13, color: MUTED, marginTop: 4 }}>
              {summary?.hospitalName ?? 'Hospital'} · {policy?.insurerName ?? 'Insurer'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={onDownloadReport}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '10px 18px', borderRadius: 10, fontSize: 12, fontWeight: 700,
                background: WHITE, color: INK, border: `1px solid ${INK}`, boxShadow: shadowSm,
                cursor: 'pointer', transition: 'transform .18s',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'}
            >
              <Download size={14} /> {t.dashboard.viewReport}
            </button>
            <button
              onClick={onContinueWorkflow}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '10px 18px', borderRadius: 10, fontSize: 12, fontWeight: 700,
                background: INK, color: WHITE, border: `1px solid ${INK}`,
                boxShadow: `3px 3px 0 ${LIME}`, cursor: 'pointer', transition: 'transform .18s',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'}
            >
              {t.dashboard.continueWorkflow} <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* ── KPI Grid ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 16, marginBottom: 24 }}>

          {/* Readiness Score */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED }}>
                {t.dashboard.readinessScore}
              </span>
              <span style={{
                fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 6,
                background: scoreBg, color: scoreColor, border: `1px solid ${scoreBorder}`,
              }}>
                {summary?.overallReadiness?.replace(/_/g, ' ') ?? 'REVIEW NEEDED'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 12 }}>
              <span style={{ fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1 }}>{score}</span>
              <span style={{ fontSize: 13, color: MUTED }}>/ 100</span>
            </div>
            <div style={{ height: 6, background: '#e5e7eb', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${score}%`, background: scoreColor, borderRadius: 99, transition: 'width .5s ease' }} />
            </div>
          </div>

          {/* Financial */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, display: 'block', marginBottom: 10 }}>
              Claimed vs Paid
            </span>
            <p style={{ fontSize: 28, fontWeight: 900, color: INK, margin: '0 0 4px' }}>
              ₹{(summary?.totalClaimedAmount ?? 0).toLocaleString('en-IN')}
            </p>
            <p style={{ fontSize: 12, color: '#16a34a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, margin: '0 0 12px' }}>
              <CheckCircle2 size={13} /> ₹{(summary?.totalReceiptsAmount ?? 0).toLocaleString('en-IN')} in payment slips
            </p>
            <p style={{ fontSize: 11, color: MUTED, borderTop: `1px solid #e5e7eb`, paddingTop: 10 }}>
              Sum Insured: {policy?.sumInsured ? `₹${policy.sumInsured.toLocaleString('en-IN')}` : 'Not detected'}
            </p>
          </div>

          {/* Documents */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, display: 'block', marginBottom: 10 }}>
              {t.dashboard.documentsUploaded}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
              <span style={{ fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1 }}>{documents.length}</span>
              <span style={{ fontSize: 13, color: MUTED }}>files</span>
            </div>
            <p style={{ fontSize: 11, color: MUTED, borderTop: `1px solid #e5e7eb`, paddingTop: 10 }}>
              All OCR &amp; extraction runs on your device
            </p>
          </div>

          {/* Status Breakdown */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, display: 'block', marginBottom: 12 }}>
              {t.dashboard.statusSummary}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
              {[
                { label: t.dashboard.evidenceFound, val: summary?.evidenceFoundCount ?? 0, bg: '#f0fdf4', c: '#166534' },
                { label: t.dashboard.notFound,       val: summary?.notFoundCount       ?? 0, bg: '#f8fafc', c: '#334155' },
                { label: t.dashboard.unclear,        val: summary?.unclearCount        ?? 0, bg: '#fffbeb', c: '#92400e' },
                { label: t.dashboard.conflict,       val: summary?.conflictCount       ?? 0, bg: '#fff1f2', c: '#9f1239' },
              ].map(s => (
                <div key={s.label} style={{
                  background: s.bg, borderRadius: 8, padding: '6px 10px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: 11, fontWeight: 700, color: s.c,
                }}>
                  <span>{s.label}</span><span style={{ fontSize: 16, lineHeight: 1 }}>{s.val}</span>
                </div>
              ))}
            </div>
            <button onClick={onContinueWorkflow}
              style={{ fontSize: 11, color: INK, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
              Inspect findings →
            </button>
          </div>
        </div>

        {/* ── Two-col lower section ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

          {/* Document inventory */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: INK }}>
                Document Inventory ({documents.length})
              </span>
              <button onClick={onContinueWorkflow}
                style={{ fontSize: 11, fontWeight: 600, color: INK, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
                Add +
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {documents.map(doc => (
                <div key={doc.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '10px 12px', borderRadius: 10,
                  background: BG, border: `1px solid #e5e7eb`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8, background: '#eff6ff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <FileText size={15} color="#2563eb" />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 12, fontWeight: 700, color: INK, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {doc.fileName}
                      </p>
                      <p style={{ fontSize: 10, color: '#2563eb', fontWeight: 600, margin: '1px 0 0' }}>
                        {doc.classifiedType.replace(/_/g, ' ')} · {Math.round(doc.confidence * 100)}%
                      </p>
                    </div>
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6, flexShrink: 0,
                    background: doc.manualReviewFlag ? '#fffbeb' : '#f0fdf4',
                    color:      doc.manualReviewFlag ? '#92400e'  : '#166534',
                    border: `1px solid ${doc.manualReviewFlag ? '#fde68a' : '#bbf7d0'}`,
                  }}>
                    {doc.manualReviewFlag ? 'Review' : 'OK'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Next Steps */}
          <div style={{ background: WHITE, border: `1px solid ${INK}`, borderRadius: 16, padding: 20, boxShadow: shadow, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: INK }}>
                {t.dashboard.recentActions}
              </span>
              <span style={{ fontSize: 11, color: MUTED }}>Prioritised by Engine</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {(summary?.nextSteps ?? [
                'Review itemized charges with hospital billing counter.',
                'Verify doctor signature and stamp on discharge card.',
                'Ensure payment slips match invoice totals before submission.',
              ]).map((step, idx) => (
                <div key={idx} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '10px 12px', borderRadius: 10,
                  background: BG, border: `1px solid #e5e7eb`,
                }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: '50%',
                    background: LIME, color: INK, fontSize: 10, fontWeight: 800,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    border: `1px solid ${INK}`,
                  }}>
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: 12, color: INK, lineHeight: 1.6 }}>{step}</span>
                </div>
              ))}
            </div>

            <button
              onClick={onDownloadReport}
              style={{
                marginTop: 16, width: '100%', padding: '12px 0', borderRadius: 10,
                fontSize: 12, fontWeight: 700,
                background: INK, color: WHITE, border: `1px solid ${INK}`,
                boxShadow: `3px 3px 0 ${LIME}`, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'transform .18s',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'}
            >
              <Download size={14} /> Download Claim Readiness PDF
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
