import { IntelligenceFinding } from '../types';

/**
 * Provider-neutral LLM client.
 *
 * Security model:
 * - The browser NEVER holds an API key and never calls an external LLM provider
 *   directly. All AI requests go to our own same-origin serverless endpoint
 *   (/api/clarify), which holds the key in a server-only env var on Vercel.
 * - Every failure path resolves to the deterministic offline fallback, so the
 *   app stays fully usable when the AI service is unreachable.
 */

export interface AIExplanationResult {
  text: string;
  source: 'ai-proxy' | 'offline-fallback';
  tokensUsed?: number;
  error?: string;
}

interface ClarifyProxyRequest {
  prompt: string;
  systemPrompt: string;
}

interface ClarifyProxyResponse {
  text?: string;
  tokensUsed?: number;
  error?: { code: string; message: string };
}

const PROXY_TIMEOUT_MS = 10000;

/**
 * Calls the same-origin serverless proxy. Throws typed errors only; callers
 * are expected to fall back offline.
 */
async function sendLlmCompletion(
  prompt: string,
  systemPrompt: string
): Promise<{ text: string; tokensUsed?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

  try {
    const response = await fetch('/api/clarify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, systemPrompt } satisfies ClarifyProxyRequest),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as ClarifyProxyResponse | null;

    if (!response.ok || !data || data.error || !data.text) {
      const code = data?.error?.code ?? `HTTP_${response.status}`;
      throw new Error(`LLM proxy error (${code})`);
    }

    return { text: data.text, tokensUsed: data.tokensUsed };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('LLM proxy request timed out after 10s');
    }
    throw err instanceof Error ? err : new Error('LLM proxy request failed');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Summarizes an insurance policy clause into simple, claimant-friendly
 * language. Falls back to deterministic rule text if the proxy is unavailable.
 */
export async function summarizePolicyCondition(
  policyCondition: string,
  category?: string
): Promise<AIExplanationResult> {
  const prompt = `Explain the following health insurance policy condition in 1-2 simple, consumer-friendly sentences. Highlight any financial implications (such as deductions, limits, or mandatory proofs):
Condition: "${policyCondition}"
${category ? `Category: ${category}` : ''}
Keep the response under 60 words, strictly factual, and direct.`;

  try {
    const result = await sendLlmCompletion(
      prompt,
      'You are a transparent health insurance claim advisor helping Indian policyholders understand clause wording clearly.'
    );
    return { text: result.text, source: 'ai-proxy', tokensUsed: result.tokensUsed };
  } catch (error: unknown) {
    return {
      text: getDeterministicConditionSummary(policyCondition, category),
      source: 'offline-fallback',
      error: error instanceof Error ? error.message : 'AI service unreachable',
    };
  }
}

/**
 * Explains an unclear or conflicting finding and suggests how to resolve it.
 * Falls back to deterministic medical claim rules if the proxy is unavailable.
 */
export async function explainUnclearEntry(
  finding: IntelligenceFinding,
  documentSnippet?: string
): Promise<AIExplanationResult> {
  const prompt = `A health insurance claim check was flagged as "${finding.status}".
Requirement: ${finding.requirement}
Policy Clause: ${finding.policyCondition}
Supporting Evidence Recorded: ${finding.supportingEvidence}
Document Name: ${finding.documentName}
Document Excerpt / Note: ${documentSnippet || finding.pageOrExcerpt}

Explain in 2-3 crisp bullet points:
1. What exact detail or verification is missing/ambiguous.
2. What specific document or endorsement should the patient request from the hospital or insurer to clear this gap.`;

  try {
    const result = await sendLlmCompletion(
      prompt,
      'You are an expert TPA claim auditor explaining documentation discrepancies with actionable guidance.'
    );
    return { text: result.text, source: 'ai-proxy', tokensUsed: result.tokensUsed };
  } catch (error: unknown) {
    return {
      text: getDeterministicUnclearExplanation(finding),
      source: 'offline-fallback',
      error: error instanceof Error ? error.message : 'AI service unreachable',
    };
  }
}

/** Deterministic fallback for policy condition summaries. */
function getDeterministicConditionSummary(condition: string, category?: string): string {
  const c = condition.toLowerCase();

  if (c.includes('room') && (c.includes('rent') || c.includes('1%') || c.includes('sub-limit'))) {
    return 'Room Rent Cap: Daily room charges must stay within the stated policy limit. Any excess room rate triggers proportional deductions across all associated medical expenses in the hospital bill.';
  }
  if (c.includes('waiting period') || c.includes('pre-existing') || c.includes('24 month') || c.includes('48 month')) {
    return 'Waiting Period Rule: Treatment for specified conditions (e.g. joint replacement, cataract, gallbladder) is covered only after the mandatory waiting period has concluded.';
  }
  if (c.includes('admission') || c.includes('inpatient') || c.includes('24 hour') || c.includes('bedside')) {
    return 'Hospitalization Requirement: The claim requires formal admission with minimum 24 hours inpatient stay, unless listed under approved daycare surgical procedures.';
  }
  if (c.includes('prescription') || c.includes('diagnostic') || c.includes('investigation')) {
    return 'Supporting Records Rule: Every claimed lab test, scan, and pharmacy expense must correspond to a signed prescription and official test report from the treating doctor.';
  }
  if (category === 'FINANCIAL' || c.includes('receipt') || c.includes('payment')) {
    return 'Payment Reconciliation Rule: All billed line items must be supported by numbered, stamped hospital receipts showing zero balance or exact settlement.';
  }
  return `Policy Guideline: ${condition}. Ensure all submitted medical records explicitly reference and substantiate this requirement before TPA filing.`;
}

/** Deterministic fallback for unclear / conflicting findings. */
function getDeterministicUnclearExplanation(finding: IntelligenceFinding): string {
  switch (finding.category) {
    case 'IDENTITY':
      return '• Patient Identity Verification: Patient name on hospital papers does not match primary policyholder records.\n• Recommended Solution: Attach family relation proof (Aadhaar or ration card) and the insurer policy schedule listing covered family dependents.';
    case 'HOSPITALIZATION':
      return '• Hospitalization Timeline: Admission and discharge timestamps are incomplete or ambiguous across submitted sheets.\n• Recommended Solution: Obtain a stamped Inpatient Admission & Discharge Certificate from the hospital medical records desk.';
    case 'FINANCIAL':
      return '• Billing Discrepancy: Total bill charges exceed documented payment receipts.\n• Recommended Solution: Collect the final detailed bill breakdown and numbered payment receipts showing zero pending balance.';
    case 'POLICY_LIMITS':
      return '• Sub-limit Assessment: Billed item charges appear to exceed the allowable clause limits.\n• Recommended Solution: Review tariff itemization or request a written breakdown from billing counter to mitigate proportional deductions.';
    case 'DOCUMENTATION':
    case 'MEDICAL_NECESSITY':
    default:
      return `• Missing Documentation: Evidence for '${finding.requirement}' could not be definitively verified in current uploads.\n• Recommended Solution: ${finding.recommendedAction || 'Upload original signed physician prescriptions and diagnostic reports.'}`;
  }
}
