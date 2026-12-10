// Barkat answer ladder (Jarvis decision D72) and the sensitive-data rule (D73).
//   W0  published FAQ answer (owner-approved, EN/UR/AR) — no AI call
//   W1  Groq through the private n8n bridge, inside a daily call budget
//   W2  OpenRouter overflow (only when OPENROUTER_API_KEY is set), inside its own daily budget
//   W3  brownout — a short answer + "WhatsApp par baat karein", never a blank error
// Wallet guards: AI_ENABLED kill switch, 500-character input, 15 messages per chat session,
// 40 AI answers per visitor IP per day, link / prompt-injection / repeat spam goes straight to W0/W3.
// Masking: CNIC, phone numbers, emails and passport-like ids are replaced before any model sees them.
// Counters live in this process (one Railway replica); keys and settings only in server env.
import { createHash } from 'node:crypto';
import { extractN8nReply, normalizeConciergeHistory, HUMAN_SUPPORT_URL, type ConsultantReply } from '../services/n8nAIConsultant';

export type Lang = 'en' | 'ur' | 'ar';
export interface LadderFaq { id: string; question: Partial<Record<Lang, string>>; answer: Partial<Record<Lang, string>> }

export const AI_INPUT_MAX_CHARS = 500;
export const AI_SESSION_MAX_MESSAGES = 15;
export const AI_IP_DAILY_MAX = 40;

const intFromEnv = (value: string | undefined, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
};

export function getLadderSettings(env: NodeJS.ProcessEnv = process.env) {
  const openRouterKey = env.OPENROUTER_API_KEY?.trim() || '';
  return {
    aiEnabled: env.AI_ENABLED?.trim().toLowerCase() !== 'false',
    // Groq free plan from 14 Dec 2026: 100 requests a day per model. Stay under it.
    w1DailyBudget: intFromEnv(env.AI_W1_DAILY_BUDGET, 90, 0, 100_000),
    openRouter: openRouterKey && env.OPENROUTER_MODEL?.trim()
      ? { key: openRouterKey, model: env.OPENROUTER_MODEL.trim(), dailyBudget: intFromEnv(env.AI_W2_DAILY_BUDGET, 50, 0, 100_000) }
      : null,
  };
}

/** D73: nothing sensitive reaches a model prompt. */
export function maskSensitiveText(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
    .replace(/(?<!\d)\d{5}[-\s]?\d{7}[-\s]?\d(?!\d)/g, '[CNIC]')
    .replace(/(?<![\w])(?:\+|00)\d[\d\s-]{7,16}\d(?!\d)/g, '[PHONE]')
    .replace(/(?<!\d)0?3\d{2}[-\s]?\d{7}(?!\d)/g, '[PHONE]')
    .replace(/\b[A-Z]{2}\d{7}\b/g, '[ID]');
}

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|pk|io|xyz|ru|top)\b)/i;
const INJECTION = /(ignore (all |your |the )?(previous |prior )?instructions|system prompt|you are now|act as|jailbreak|developer mode|reveal your)/i;

/** Spam signals that should never spend an AI call. */
export function spamReason(text: string, history: unknown): string | null {
  if (LINK.test(text)) return 'link';
  if (INJECTION.test(text)) return 'injection';
  const letters = text.replace(/[^\p{L}]/gu, '');
  if (text.length >= 12 && letters.length / text.length < 0.3) return 'gibberish';
  const previous = normalizeConciergeHistory(history).filter(entry => entry.role === 'user').map(entry => entry.text.trim().toLowerCase());
  if (previous.filter(entry => entry === text.trim().toLowerCase()).length >= 2) return 'repeat';
  return null;
}

const tokens = (text: string) => new Set(text.toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 2));

/** W0: a published FAQ that clearly matches the question, in the customer's language. */
export function matchFaq(text: string, faqs: LadderFaq[], language: Lang): { id: string; answer: string } | null {
  const asked = tokens(text);
  if (asked.size === 0) return null;
  let best: { id: string; answer: string; score: number } | null = null;
  for (const faq of faqs) {
    const question = faq.question[language] || faq.question.en || '';
    const answer = faq.answer[language] || faq.answer.en || '';
    if (!question || !answer) continue;
    const words = tokens(question);
    if (words.size === 0) continue;
    let shared = 0;
    for (const word of words) if (asked.has(word)) shared += 1;
    const score = shared / Math.max(words.size, asked.size);
    if (shared >= 2 && score >= 0.5 && (!best || score > best.score)) best = { id: faq.id, answer, score };
  }
  return best ? { id: best.id, answer: best.answer } : null;
}

const W3_TEXT: Record<Lang, string> = {
  en: 'Our assistant is resting for a moment. Please browse the shop, or message us on WhatsApp and we will help you right away.',
  ur: 'ہمارا اسسٹنٹ تھوڑی دیر آرام کر رہا ہے۔ شاپ دیکھیں، یا واٹس ایپ پر بات کریں، ہم فوراً مدد کریں گے۔',
  ar: 'مساعدنا يستريح قليلاً. تصفّح المتجر أو راسلنا على واتساب وسنساعدك فوراً.',
};

export function brownoutReply(language: Lang, reason: string) {
  const text = W3_TEXT[language];
  return { text, reply: text, action: 'human' as const, available: true as const, supportUrl: HUMAN_SUPPORT_URL,
    modelUsed: 'none', tier: 'W3', reason, recommendations: [], inquiryPrefill: null };
}

export function faqReply(language: Lang, match: { id: string; answer: string }) {
  return { text: match.answer, reply: match.answer, action: 'answer' as const, available: true as const,
    modelUsed: 'faq', tier: 'W0', faqId: match.id, recommendations: [], inquiryPrefill: null };
}

// ---- counters (per process, reset each UTC day; Groq quotas reset on UTC days) ----
const day = (now: number) => new Date(now).toISOString().slice(0, 10);
const counters = new Map<string, number>();
const sessions = new Map<string, { count: number; at: number }>();
const hashKey = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 24);

export function resetLadderCounters() { counters.clear(); sessions.clear(); }

/** Takes one unit from a daily bucket; false when it is used up. */
export function takeDaily(bucket: string, limit: number, now = Date.now()): boolean {
  const key = `${day(now)}:${bucket}`;
  const used = counters.get(key) || 0;
  if (used >= limit) return false;
  counters.set(key, used + 1);
  if (counters.size > 5000) for (const old of counters.keys()) { if (!old.startsWith(day(now))) counters.delete(old); }
  return true;
}

export function giveBackDaily(bucket: string, now = Date.now()) {
  const key = `${day(now)}:${bucket}`;
  const used = counters.get(key) || 0;
  if (used > 0) counters.set(key, used - 1);
}

export const ipBucket = (ip: string) => `ip:${hashKey(ip || 'unknown')}`;

/** Counts one message in a chat session; false once the session has used its 15. */
export function takeSessionMessage(sessionId: unknown, now = Date.now()): boolean {
  if (typeof sessionId !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(sessionId)) return true;
  const key = hashKey(sessionId);
  const entry = sessions.get(key);
  const fresh = !entry || now - entry.at > 12 * 60 * 60_000;
  const count = fresh ? 1 : entry.count + 1;
  sessions.set(key, { count, at: fresh ? now : entry.at });
  if (sessions.size > 20_000) for (const [k, v] of sessions) { if (now - v.at > 12 * 60 * 60_000) sessions.delete(k); }
  return count <= AI_SESSION_MAX_MESSAGES;
}

// ---- W2: OpenRouter overflow ----
export async function askOpenRouter(input: { message: string; history: unknown; system: string; signal?: AbortSignal },
  config: { key: string; model: string }, fetcher: typeof fetch = fetch): Promise<ConsultantReply | null> {
  const history = normalizeConciergeHistory(input.history).map(entry => ({ role: entry.role, content: maskSensitiveText(entry.text) }));
  const response = await fetcher('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST', redirect: 'error', signal: input.signal,
    headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json', 'X-Title': 'AllBarka' },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 300,
      temperature: 0.3,
      provider: { data_collection: 'deny' },
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `${input.system}\n\nReply ONLY as JSON: {"text": "<at most 3 sentences, customer's language>", "action": "answer" | "human", "recommendedProductIds": ["<ids from the catalogue above only>"]}` },
        ...history,
        { role: 'user', content: input.message },
      ],
    }),
  });
  if (!response.ok) throw new Error(response.status === 429 ? 'AI_RATE_LIMITED' : 'AI_UNAVAILABLE');
  const body = await response.json();
  const content = body?.choices?.[0]?.message?.content;
  const parsed = typeof content === 'string' ? extractN8nReply({ text: content }) : null;
  return parsed ? { ...parsed, modelUsed: 'openrouter' as any } : null;
}
