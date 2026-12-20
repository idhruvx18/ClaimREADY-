/**
 * Serverless LLM proxy (Vercel function).
 *
 * Security model:
 * - The provider API key lives ONLY in server-side env vars set in Vercel.
 *   It is never shipped to the browser and never committed to the repo.
 * - Request bodies are validated and size-capped; bodies are never logged.
 * - A 10 s upstream timeout and per-IP rate limiting protect the quota.
 * - All failures return typed error codes; the client falls back offline.
 *
 * Supported providers (first configured wins):
 *   DEEPSEEK_API_KEY -> api.deepseek.com  (model: deepseek-chat)
 *   OPENAI_API_KEY   -> api.openai.com    (model: gpt-4o-mini)
 */

/* Minimal structural types so no extra dependency (@vercel/node) is needed. */
interface Req {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}
interface Res {
  status(code: number): { json(payload: unknown): unknown };
}

interface ClarifyBody {
  prompt?: unknown;
  systemPrompt?: unknown;
}

const MAX_BODY_BYTES = 8 * 1024; // ~8 KB
const UPSTREAM_TIMEOUT_MS = 10_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const hitsByIp = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hitsByIp.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    hitsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  hitsByIp.set(ip, recent);
  return false;
}

function typedError(res: Res, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}

function providerConfig(): { url: string; key: string; model: string } | null {
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  if (deepseekKey) {
    return {
      url: 'https://api.deepseek.com/chat/completions',
      key: deepseekKey,
      model: process.env.LLM_MODEL || 'deepseek-chat',
    };
  }
  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      key: openaiKey,
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
    };
  }
  return null;
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') {
    return typedError(res, 405, 'METHOD_NOT_ALLOWED', 'Use POST.');
  }

  const ip =
    (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) {
    return typedError(res, 429, 'RATE_LIMITED', 'Too many AI requests. Please retry shortly.');
  }

  const provider = providerConfig();
  if (!provider) {
    return typedError(
      res,
      503,
      'AI_NOT_CONFIGURED',
      'No AI provider key configured on the server. The app remains usable in offline mode.'
    );
  }

  const rawBody: ClarifyBody | null =
    typeof req.body === 'object' && req.body !== null ? (req.body as ClarifyBody) : null;

  if (rawBody && JSON.stringify(rawBody).length > MAX_BODY_BYTES) {
    return typedError(res, 413, 'BODY_TOO_LARGE', 'Request body exceeds the size cap.');
  }

  const prompt = typeof rawBody?.prompt === 'string' ? rawBody.prompt : '';
  const systemPrompt =
    typeof rawBody?.systemPrompt === 'string' ? rawBody.systemPrompt : '';

  if (!prompt.trim() || prompt.length > 6000 || systemPrompt.length > 2000) {
    return typedError(res, 400, 'INVALID_INPUT', 'prompt is required and size-capped.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.key}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 500,
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      return typedError(res, 502, 'UPSTREAM_ERROR', `Provider responded with HTTP ${upstream.status}.`);
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };

    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return typedError(res, 502, 'EMPTY_COMPLETION', 'Provider returned no content.');
    }

    return res.status(200).json({ text, tokensUsed: data.usage?.total_tokens });
  } catch (err: unknown) {
    const code = err instanceof Error && err.name === 'AbortError' ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE';
    return typedError(res, 504, code, 'AI service could not be reached.');
  } finally {
    clearTimeout(timer);
  }
}
