import React, { useEffect, useRef } from 'react';
import {
  Shield,
  ArrowRight,
  Sparkles,
  Lock,
  FileSearch,
  Scale,
  Clock,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  UserCheck,
  FileText,
  Download,
  ChevronRight,
} from 'lucide-react';
import { Language } from '../types';
import { getTranslation } from '../translations';

interface LandingPageProps {
  currentLang: Language;
  onStartClaim: () => void;
  onLoadDemo: () => void;
  onOpenPrivacy: () => void;
}

/* ── Scroll-reveal hook ── */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.cr-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('cr-visible');
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentLang,
  onStartClaim,
  onLoadDemo,
  onOpenPrivacy,
}) => {
  const t = getTranslation(currentLang);
  useReveal();

  return (
    <>
      {/* ── Inject scroll-reveal + float keyframes once ── */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .cr-reveal {
            opacity: 0;
            transform: translateY(22px);
            transition: opacity 0.55s ease, transform 0.55s ease;
          }
          .cr-reveal.cr-visible {
            opacity: 1;
            transform: translateY(0);
          }
          .cr-delay-1 { transition-delay: 0.1s; }
          .cr-delay-2 { transition-delay: 0.2s; }
          .cr-delay-3 { transition-delay: 0.3s; }
          .cr-delay-4 { transition-delay: 0.4s; }
          @keyframes cr-float {
            0%, 100% { transform: translateY(0); }
            50%       { transform: translateY(-8px); }
          }
          .cr-float  { animation: cr-float 3.5s ease-in-out infinite; }
          .cr-float2 { animation: cr-float 4s   ease-in-out infinite; animation-delay: -1.2s; }
          .cr-float3 { animation: cr-float 3.2s ease-in-out infinite; animation-delay: -2s; }
          @keyframes cr-spin {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
          .cr-spin { animation: cr-spin 10s linear infinite; }
        }
        .cr-btn-dark {
          background: #191A23; color: #fff;
          border: 1px solid #191A23;
          box-shadow: 4px 4px 0 #191A23;
          transition: transform .25s ease, box-shadow .25s ease;
        }
        .cr-btn-dark:hover {
          transform: translateY(-2px);
          box-shadow: 6px 8px 0 rgba(25,26,35,.35);
        }
        .cr-btn-outline {
          background: transparent; color: #191A23;
          border: 1px solid #191A23;
          box-shadow: 3px 3px 0 #191A23;
          transition: transform .25s ease, box-shadow .25s ease;
        }
        .cr-btn-outline:hover {
          transform: translateY(-2px);
          box-shadow: 5px 7px 0 rgba(25,26,35,.3);
        }
        .cr-card {
          border: 1px solid #191A23;
          box-shadow: 4px 4px 0 #191A23;
          transition: transform .25s ease, box-shadow .25s ease;
        }
        .cr-card:hover {
          transform: translateY(-4px);
          box-shadow: 6px 8px 0 #191A23;
        }
        .cr-pill {
          background: #B9FF66;
          border-radius: 6px;
          padding: 2px 10px;
          font-weight: 700;
          font-size: 13px;
          color: #191A23;
          display: inline-block;
        }
      `}</style>

      <div className="pb-24" style={{ background: 'transparent', fontFamily: "'Segoe UI', system-ui, sans-serif", position: 'relative' }}>

        {/* bg overlays handled by App.tsx global gradient */}

        {/* Everything else sits above the bg layer */}
        <div style={{ position: 'relative', zIndex: 1, color: '#191A23' }}>

        {/* ════════════ HERO ════════════ */}
        <section className="pt-16 pb-14 px-4">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

            {/* Left */}
            <div className="cr-reveal">
              <span className="cr-pill mb-5">
                🛡️ &nbsp;{t.hero.badge}
              </span>
              <h1
                className="font-black leading-none tracking-tight mt-4 mb-6"
                style={{ fontSize: 'clamp(36px,5vw,62px)', color: '#191A23', lineHeight: 1.07 }}
              >
                {t.hero.title.includes('insurance') || t.hero.title.includes('Insurance') ? (
                  <>
                    Your insurance<br />
                    <span style={{ background: '#B9FF66', borderRadius: 6, padding: '0 8px' }}>
                      claim, prepared
                    </span>
                    <br />with confidence.
                  </>
                ) : (
                  <>
                    {t.hero.title.split(' ').slice(0, 3).join(' ')}<br />
                    <span style={{ background: '#B9FF66', borderRadius: 6, padding: '0 8px' }}>
                      {t.hero.title.split(' ').slice(3, 6).join(' ')}
                    </span>
                  </>
                )}
              </h1>
              <p className="mb-8 text-base leading-relaxed" style={{ color: '#6C6C6C', maxWidth: 420 }}>
                {t.hero.subtitle}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={onStartClaim}
                  className="cr-btn-dark px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2"
                >
                  {t.hero.startBtn} <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onLoadDemo}
                  className="cr-btn-outline px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> {t.hero.demoBtn}
                </button>
              </div>
            </div>

            {/* Right — illustration */}
            <div className="cr-reveal cr-delay-2 relative flex justify-center items-center">
              <div
                className="relative rounded-3xl p-8 flex items-center justify-center"
                style={{ background: '#191A23', border: '1px solid #191A23', boxShadow: '6px 6px 0 #B9FF66', minHeight: 320 }}
              >
                {/* Central icon */}
                <div className="flex flex-col items-center gap-4">
                  <div
                    className="w-24 h-24 rounded-2xl flex items-center justify-center cr-float"
                    style={{ background: '#B9FF66', border: '2px solid #fff' }}
                  >
                    <Shield className="w-14 h-14" style={{ color: '#191A23' }} />
                  </div>
                  <span className="font-black text-white text-xl tracking-tight">CLAIM MATE</span>
                  <span className="text-xs" style={{ color: '#B9FF66' }}>Evidence-to-Policy Engine</span>
                </div>

                {/* Floating status badges */}
                <div
                  className="cr-float2 absolute -top-4 -left-4 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5"
                  style={{ background: '#fff', border: '1px solid #191A23', boxShadow: '3px 3px 0 #191A23', color: '#191A23' }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: '#10b981' }} /> Evidence Found
                </div>
                <div
                  className="cr-float3 absolute -top-3 -right-5 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5"
                  style={{ background: '#B9FF66', border: '1px solid #191A23', boxShadow: '3px 3px 0 #191A23', color: '#191A23' }}
                >
                  <FileText className="w-3.5 h-3.5" /> Policy Parsed
                </div>
                <div
                  className="cr-float absolute -bottom-4 -left-5 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5"
                  style={{ background: '#fff', border: '1px solid #191A23', boxShadow: '3px 3px 0 #191A23', color: '#191A23' }}
                >
                  <Download className="w-3.5 h-3.5" style={{ color: '#6366f1' }} /> PDF Ready
                </div>
                <div
                  className="cr-float2 absolute -bottom-3 -right-5 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5"
                  style={{ background: '#fff', border: '1px solid #191A23', boxShadow: '3px 3px 0 #191A23', color: '#ef4444' }}
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Possible mismatch — verify
                </div>

                {/* Spinning star deco */}
                <span
                  className="cr-spin absolute top-6 right-6 text-2xl select-none pointer-events-none"
                  style={{ color: '#B9FF66' }}
                >✦</span>
              </div>
            </div>
          </div>

          {/* Trust strip */}
          <div className="max-w-6xl mx-auto mt-12 cr-reveal cr-delay-3">
            <div
              className="rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4"
              style={{ background: '#fff', border: '1px solid #191A23', boxShadow: '4px 4px 0 #191A23' }}
            >
              {[
                { icon: <Lock className="w-5 h-5" />, label: t.hero.stat1, sub: t.hero.stat1Label, bg: '#dcfce7', color: '#16a34a' },
                { icon: <UserCheck className="w-5 h-5" />, label: t.hero.stat2, sub: t.hero.stat2Label, bg: '#eff6ff', color: '#2563eb' },
                { icon: <Scale className="w-5 h-5" />, label: t.hero.stat3, sub: t.hero.stat3Label, bg: '#f5f3ff', color: '#7c3aed' },
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: s.bg, color: s.color }}>
                    {s.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: '#191A23' }}>{s.label}</p>
                    <p className="text-xs" style={{ color: '#6C6C6C' }}>{s.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════════ PROBLEM ════════════ */}
        <section className="py-16 px-4 max-w-6xl mx-auto">
          <div className="cr-reveal text-center mb-12">
            <span className="cr-pill">{t.problemSection.tag}</span>
            <h2 className="font-black mt-4 mb-3" style={{ fontSize: 'clamp(26px,3.5vw,42px)', color: '#191A23' }}>
              {t.problemSection.title}
            </h2>
            <p className="text-sm max-w-xl mx-auto" style={{ color: '#6C6C6C', lineHeight: 1.7 }}>
              {t.problemSection.desc}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <FileSearch className="w-6 h-6" />,
                iconBg: '#fef9c3', iconColor: '#854d0e',
                title: t.problemSection.item1Title,
                desc: t.problemSection.item1Desc,
                delay: '',
              },
              {
                icon: <AlertCircle className="w-6 h-6" />,
                iconBg: '#fee2e2', iconColor: '#b91c1c',
                title: t.problemSection.item2Title,
                desc: t.problemSection.item2Desc,
                delay: 'cr-delay-1',
              },
              {
                icon: <Clock className="w-6 h-6" />,
                iconBg: '#eff6ff', iconColor: '#1d4ed8',
                title: t.problemSection.item3Title,
                desc: t.problemSection.item3Desc,
                delay: 'cr-delay-2',
              },
            ].map((card, i) => (
              <div
                key={i}
                className={`cr-card cr-reveal ${card.delay} rounded-2xl p-6`}
                style={{ background: '#fff' }}
              >
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                  style={{ background: card.iconBg, color: card.iconColor }}>
                  {card.icon}
                </div>
                <h3 className="font-bold text-base mb-2" style={{ color: '#191A23' }}>{card.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: '#6C6C6C' }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ════════════ HOW IT WORKS ════════════ */}
        <section className="py-16 px-4" style={{ background: '#191A23' }}>
          <div className="max-w-6xl mx-auto">
            <div className="cr-reveal text-center mb-14">
              <span className="cr-pill">{t.howItWorks.tag}</span>
              <h2 className="font-black mt-4" style={{ fontSize: 'clamp(26px,3.5vw,42px)', color: '#fff' }}>
                {t.howItWorks.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { num: '01', title: t.howItWorks.step1Title, desc: t.howItWorks.step1Desc, accent: '#B9FF66', delay: '' },
                { num: '02', title: t.howItWorks.step2Title, desc: t.howItWorks.step2Desc, accent: '#a78bfa', delay: 'cr-delay-1' },
                { num: '03', title: t.howItWorks.step3Title, desc: t.howItWorks.step3Desc, accent: '#34d399', delay: 'cr-delay-2' },
                { num: '04', title: t.howItWorks.step4Title, desc: t.howItWorks.step4Desc, accent: '#f472b6', delay: 'cr-delay-3' },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`cr-reveal ${s.delay} rounded-2xl p-6`}
                  style={{ background: '#23242f', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  <span className="font-black text-3xl block mb-3" style={{ color: s.accent }}>{s.num}</span>
                  <h3 className="font-bold text-sm text-white mb-2">{s.title}</h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════════ 4 STATUS CARDS ════════════ */}
        <section className="py-16 px-4 max-w-6xl mx-auto">
          <div className="cr-reveal text-center mb-12">
            <span className="cr-pill">{t.features.tag}</span>
            <h2 className="font-black mt-4 mb-3" style={{ fontSize: 'clamp(26px,3.5vw,42px)', color: '#191A23' }}>
              {t.features.title}
            </h2>
            <p className="text-sm max-w-xl mx-auto" style={{ color: '#6C6C6C' }}>
              Every finding is classified into one of four clear, explainable statuses — no guesswork.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
            {[
              {
                icon: <CheckCircle2 className="w-5 h-5" />,
                label: 'EVIDENCE FOUND',
                desc: 'Supporting information clearly identified in your uploaded documents.',
                bg: '#f0fdf4', border: '#bbf7d0', text: '#166534', accent: '#16a34a',
                delay: '',
              },
              {
                icon: <AlertCircle className="w-5 h-5" />,
                label: 'NOT FOUND',
                desc: 'Required document absent from reviewed records — not a rejection.',
                bg: '#f8fafc', border: '#cbd5e1', text: '#334155', accent: '#64748b',
                delay: 'cr-delay-1',
              },
              {
                icon: <HelpCircle className="w-5 h-5" />,
                label: 'UNCLEAR / REVIEW',
                desc: 'Information present but incomplete or requires human verification.',
                bg: '#fffbeb', border: '#fde68a', text: '#92400e', accent: '#d97706',
                delay: 'cr-delay-2',
              },
              {
                icon: <AlertTriangle className="w-5 h-5" />,
                label: 'CONFLICT',
                desc: 'Two records contradict each other or a policy limit is exceeded.',
                bg: '#fff1f2', border: '#fecdd3', text: '#9f1239', accent: '#e11d48',
                delay: 'cr-delay-3',
              },
            ].map((s, i) => (
              <div
                key={i}
                className={`cr-reveal ${s.delay} rounded-2xl p-5`}
                style={{ background: s.bg, border: `1px solid ${s.border}`, boxShadow: `4px 4px 0 ${s.border}` }}
              >
                <div className="flex items-center gap-2 font-bold text-xs uppercase mb-3" style={{ color: s.accent }}>
                  {s.icon} {s.label}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: s.text }}>{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Feature grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { dot: '#3b82f6', title: t.features.f1Title, desc: t.features.f1Desc, delay: '' },
              { dot: '#f59e0b', title: t.features.f2Title, desc: t.features.f2Desc, delay: 'cr-delay-1' },
              { dot: '#10b981', title: t.features.f3Title, desc: t.features.f3Desc, delay: 'cr-delay-2' },
              { dot: '#ef4444', title: t.features.f4Title, desc: t.features.f4Desc, delay: '' },
              { dot: '#8b5cf6', title: t.features.f5Title, desc: t.features.f5Desc, delay: 'cr-delay-1' },
            ].map((f, i) => (
              <div key={i} className={`cr-card cr-reveal ${f.delay} rounded-2xl p-6 bg-white`}>
                <h4 className="text-sm font-bold mb-2 flex items-center gap-2" style={{ color: '#191A23' }}>
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: f.dot }}></span>
                  {f.title}
                </h4>
                <p className="text-xs leading-relaxed" style={{ color: '#6C6C6C' }}>{f.desc}</p>
              </div>
            ))}

            {/* Demo CTA card */}
            <div
              className="cr-reveal cr-delay-2 rounded-2xl p-6 flex flex-col justify-between"
              style={{ background: '#B9FF66', border: '1px solid #191A23', boxShadow: '4px 4px 0 #191A23' }}
            >
              <div>
                <h4 className="text-sm font-black mb-2" style={{ color: '#191A23' }}>1-Click Demo Case</h4>
                <p className="text-xs leading-relaxed mb-4" style={{ color: '#374151' }}>
                  Test the full pipeline instantly with the gig worker case of Ravi Kumar & Shanti Devi.
                </p>
              </div>
              <button
                onClick={onLoadDemo}
                className="px-4 py-2 rounded-xl text-xs font-bold w-full flex items-center justify-center gap-2 cr-btn-dark"
              >
                <Sparkles className="w-3.5 h-3.5" /> Load Demo Now
              </button>
            </div>
          </div>
        </section>

        {/* ════════════ SAMPLE STORY ════════════ */}
        <section className="py-6 px-4 max-w-6xl mx-auto">
          <div
            className="cr-reveal rounded-3xl p-8 sm:p-12 relative overflow-hidden"
            style={{ background: '#191A23', border: '1px solid #191A23', boxShadow: '6px 6px 0 #B9FF66' }}
          >
            <span className="cr-pill text-xs mb-4 block w-fit">SAMPLE CASE STORY</span>
            <h3 className="font-black text-white mb-3" style={{ fontSize: 'clamp(20px,2.5vw,32px)' }}>
              Ravi Kumar's Mother's Hospitalization
            </h3>
            <p className="text-sm mb-6 max-w-xl" style={{ color: 'rgba(255,255,255,0.65)', lineHeight: 1.7 }}>
              Ravi is a food delivery gig worker covered under Star Micro Health Shield (₹1.5 Lakh). His 58-year-old mother Shanti Devi underwent emergency cholecystectomy at Sanjeevani Community Hospital.
            </p>
            <div className="flex flex-col gap-2.5 mb-8 text-sm">
              {[
                { icon: <CheckCircle2 className="w-4 h-4" style={{ color: '#34d399' }} />, text: 'Billed ₹57,100 • Paid ₹57,100 (Advance + Final UPI)' },
                { icon: <AlertTriangle className="w-4 h-4" style={{ color: '#fbbf24' }} />, text: 'Room rent capping: ₹2,200 charged vs ₹1,500 allowed/day' },
                { icon: <HelpCircle className="w-4 h-4" style={{ color: '#f87171' }} />, text: 'Date mismatch: 15-Oct discharge vs 16-Oct billing receipt' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {item.icon} {item.text}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={onLoadDemo} className="cr-btn-dark px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2"
                style={{ background: '#B9FF66', color: '#191A23', borderColor: '#B9FF66', boxShadow: '3px 3px 0 rgba(255,255,255,0.3)' }}>
                <ChevronRight className="w-4 h-4" /> Inspect This Case
              </button>
              <button onClick={onStartClaim}
                className="px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition hover:-translate-y-0.5"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
                Upload Your Own Docs
              </button>
            </div>

            {/* Deco star */}
            <span className="cr-spin absolute top-8 right-10 text-4xl select-none pointer-events-none" style={{ color: '#B9FF66', opacity: 0.5 }}>✦</span>
          </div>
        </section>

        {/* ════════════ FINAL CTA ════════════ */}
        <section className="py-14 px-4 max-w-6xl mx-auto text-center">
          <div className="cr-reveal">
            <h3 className="font-black mb-3" style={{ fontSize: 'clamp(24px,3vw,38px)', color: '#191A23' }}>
              Ready to Prepare Your Insurance Claim?
            </h3>
            <p className="text-sm mb-8 max-w-md mx-auto" style={{ color: '#6C6C6C', lineHeight: 1.7 }}>
              Upload your policy and hospital papers. See clear findings, verify documents, and download your preparation dossier.
            </p>
            <button
              onClick={onStartClaim}
              className="cr-btn-dark px-8 py-4 rounded-xl text-sm font-bold inline-flex items-center gap-2"
            >
              Start Claim Preparation Now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        </div>{/* end zIndex wrapper */}
      </div>
    </>
  );
};
