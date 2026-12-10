import { createVoiceRouter } from './voiceRouter';
import { Router, type RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import type { Product } from '../types';
import { PRODUCTS } from '../data/products';
import { loadAuthoritativeCatalog, mergeAuthoritativeCatalog } from './catalogStore';
import { askN8nConsultant, getN8nAiConfig } from '../services/n8nAIConsultant';
import {
  AI_INPUT_MAX_CHARS, AI_IP_DAILY_MAX, askOpenRouter, brownoutReply, faqReply, getLadderSettings, giveBackDaily, ipBucket,
  maskSensitiveText, matchFaq, spamReason, takeDaily, takeSessionMessage, type LadderFaq,
} from './aiLadder';
import { cachedPublicRead, PUBLIC_SETTINGS_CACHE_MS } from './publicReadCache';
import { readStorefrontContent } from './storefrontContentRouter';
import { reserveGuestAiMessage, releaseGuestAiMessage, GuestTrialLimitError } from './aiGuestTrial';
import {
  buildBuddySystemInstruction,
  validateAiRecommendations,
  validateInquiryPrefill,
  validateAndSanitizeAssistantReply,
  renderDeterministicCommercialAnswer,
  sanitizeBuddyPrompt,
  getCustomerVisibleCatalog,
} from './aiBuddyResolution';

export interface AiChatDiagnostic {
  requestId: string;
  status: number;
  outcome: 'completed' | 'timeout' | 'cancelled';
  /** Error code sent to the browser (e.g. AI_RATE_LIMITED from the provider, AI_GUEST_TRIAL_EXHAUSTED), or null on success. */
  code: string | null;
  totalMs: number;
  catalogMs: number | null;
  providerMs: number | null;
}

export interface AiChatRouterOptions {
  getDb: () => Firestore | null;
  getCatalog?: () => Product[] | Promise<Product[]>;
  askConsultant?: (params: { message: string; history?: unknown; system: string; signal?: AbortSignal }) => Promise<any>;
  reserveGuestTrial?: (ip: string, userAgent: string) => Promise<number | null>;
  releaseGuestTrial?: (ip: string, userAgent: string) => Promise<void>;
  authenticateOptionalUser?: RequestHandler;
  patronChatLimiter?: RequestHandler;
  /** Anonymous demand counter; called once per answered chat message. */
  onReply?: () => void;
  timeoutMs?: number;
  recordDiagnostic?: (event: AiChatDiagnostic) => void;
  /** Published FAQs for the W0 tier (defaults to the live storefront content). */
  getFaqs?: () => LadderFaq[] | Promise<LadderFaq[]>;
  /** W2 overflow provider (defaults to OpenRouter when OPENROUTER_API_KEY and OPENROUTER_MODEL are set). */
  askOverflow?: (params: { message: string; history?: unknown; system: string; signal?: AbortSignal }) => Promise<any>;
  ladderEnv?: NodeJS.ProcessEnv;
}

export function createAiChatRouter(options: AiChatRouterOptions) {
  const router = Router();
  const authMiddleware = options.authenticateOptionalUser || ((_req, _res, next) => next());
  const limiterMiddleware = options.patronChatLimiter || ((_req, _res, next) => next());
  const timeoutMs = options.timeoutMs ?? 22000;
  router.use(createVoiceRouter({ authenticateOptionalUser: authMiddleware, limiter: limiterMiddleware }));

  router.post(['/api/chat', '/api/concierge/chat'], authMiddleware, limiterMiddleware, async (req, res) => {
    const requestStartTime = Date.now();
    const requestId = randomUUID();
    const controller = new AbortController();
    let outcome: AiChatDiagnostic['outcome'] = 'completed';
    let catalogMs: number | null = null;
    let providerMs: number | null = null;
    let recorded = false;
    let responseCode: string | null = null;
    const sendJson = res.json.bind(res);
    res.json = (body: any) => { if (body && typeof body.code === 'string') responseCode = body.code; return sendJson(body); };
    const record = () => {
      if (recorded) return;
      recorded = true;
      const event: AiChatDiagnostic = {
        requestId, status: res.statusCode, outcome, code: responseCode,
        totalMs: Date.now() - requestStartTime, catalogMs, providerMs,
      };
      // Fixed metadata allowlist: never log prompts, history, identities, provider payloads or secrets.
      try {
        if (options.recordDiagnostic) options.recordDiagnostic(event);
        else console.info('AI_CHAT_DIAGNOSTIC', JSON.stringify(event));
      } catch { /* Diagnostics must not affect the customer response. */ }
    };
    const cancel = () => { outcome = 'cancelled'; controller.abort(); };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-AllBarka-Request-Id', requestId);
    req.once('aborted', cancel);
    res.once('finish', record);
    res.once('close', () => {
      req.removeListener('aborted', cancel);
      if (!res.writableEnded) cancel();
      record();
    });
    const userText = req.body?.userText ?? req.body?.message;
    const rawLang = req.body?.language;
    const language: 'en' | 'ur' | 'ar' = ['ur', 'ar'].includes(rawLang) ? rawLang : 'en';
    const messages = req.body?.messages ?? req.body?.history;

    if (typeof userText !== 'string' || !userText.trim() || userText.length > 1000) {
      return res.status(400).json({ error: 'INVALID_MESSAGE', code: 'INVALID_MESSAGE', available: false });
    }

    const consultant = options.askConsultant ?? askN8nConsultant;
    const ladder = getLadderSettings(options.ladderEnv);
    const overflow = options.askOverflow
      ?? (ladder.openRouter ? (params: any) => askOpenRouter(params, ladder.openRouter!) : null);
    const w1Configured = Boolean(options.askConsultant || getN8nAiConfig());

    // W0: an owner-approved FAQ answer costs no AI call and no guest-trial message.
    let faqs: LadderFaq[] = [];
    try {
      if (options.getFaqs) faqs = await options.getFaqs();
      else {
        const db = options.getDb();
        const content = await cachedPublicRead(db, 'storefrontContent', PUBLIC_SETTINGS_CACHE_MS, () => readStorefrontContent(db));
        faqs = ((content as any)?.live?.faqs || []).filter((faq: any) => faq?.visible);
      }
    } catch { faqs = []; }
    const faq = matchFaq(userText, faqs, language);
    if (faq) {
      options.onReply?.();
      return res.json(faqReply(language, faq));
    }

    // Guards before any paid or quota-limited call; each falls back to W3, never a blank error.
    const clientIpForLimits = req.ip || req.socket?.remoteAddress || '';
    const blocked = !ladder.aiEnabled ? 'disabled'
      : (!w1Configured && !overflow) ? 'unconfigured'
      : spamReason(userText, messages)
        || (!takeSessionMessage(req.body?.sessionId) ? 'session_limit' : null)
        || (!takeDaily(ipBucket(clientIpForLimits), AI_IP_DAILY_MAX) ? 'ip_daily_limit' : null);
    if (blocked) return res.json(brownoutReply(language, blocked));

    const deadline = setTimeout(() => {
      outcome = 'timeout';
      controller.abort();
      if (!res.headersSent) res.json(brownoutReply(language, 'timeout'));
    }, timeoutMs);

    let guestReserved = false;
    const clientIp = req.ip || req.socket?.remoteAddress || '';
    const clientAgent = String(req.headers['user-agent'] || '');
    const releaseGuest = async () => {
      if (!guestReserved) return;
      guestReserved = false;
      try {
        if (options.releaseGuestTrial) await options.releaseGuestTrial(clientIp, clientAgent);
        else if (!options.reserveGuestTrial) await releaseGuestAiMessage(options.getDb(), clientIp, clientAgent, process.env.AI_GUEST_HASH_SECRET || '');
      } catch { /* A failed refund must not change the customer's error response. */ }
    };
    try {
      const isGooglePatron = (req as any).user?.firebase?.sign_in_provider === 'google.com';
      let guestMessagesRemaining: number | null = null;

      if (!isGooglePatron) {
        try {
          if (options.reserveGuestTrial) {
            guestMessagesRemaining = await options.reserveGuestTrial(
              req.ip || req.socket?.remoteAddress || '',
              String(req.headers['user-agent'] || '')
            );
          } else {
            const db = options.getDb();
            guestMessagesRemaining = await reserveGuestAiMessage(
              db,
              req.ip || req.socket?.remoteAddress || '',
              String(req.headers['user-agent'] || ''),
              process.env.AI_GUEST_HASH_SECRET || ''
            );
          }
          guestReserved = true;
        } catch (error) {
          if (res.headersSent) return;
          if (error instanceof GuestTrialLimitError) {
            return res.status(429).json({
              error: 'AI_GUEST_TRIAL_EXHAUSTED',
              code: 'AI_GUEST_TRIAL_EXHAUSTED',
              available: false,
              guestMessagesRemaining: 0,
            });
          }
          return res.status(503).json({
            error: 'AI_UNAVAILABLE',
            code: 'AI_GUEST_TRIAL_UNAVAILABLE',
            available: false,
          });
        }
      }

      if (res.headersSent) return;

      // Authoritative catalog resolution
      let mergedProducts: Product[] = [];
      let isCatalogFailure = false;

      try {
        const catalogStarted = Date.now();
        if (options.getCatalog) {
          mergedProducts = await options.getCatalog();
        } else {
          const db = options.getDb();
          if (!db) {
            throw new Error('DATABASE_OFFLINE');
          }
          const snapshot = await loadAuthoritativeCatalog(db); // display only: cached catalogue saves ~260 reads per chat message
          mergedProducts = mergeAuthoritativeCatalog(PRODUCTS, snapshot.products);
        }
        catalogMs = Date.now() - catalogStarted;
      } catch (catErr) {
        isCatalogFailure = true;
        mergedProducts = [];
      }

      // A slow catalog must not start a billable provider call after the HTTP deadline or disconnect.
      if (res.headersSent || controller.signal.aborted) return;

      // Public catalog restriction: filter out drafts, archived, and unpublished items
      const publicCatalog = getCustomerVisibleCatalog(mergedProducts);

      const systemInstruction = buildBuddySystemInstruction({
        catalog: publicCatalog,
        language,
        isCatalogFailure,
        // Keeps the prompt within the AI provider's per-minute token budget (a full catalogue does not fit).
        query: [userText, ...(Array.isArray(messages) ? messages.slice(-2).map((m: any) => String(m?.text ?? m?.content ?? '')) : [])].join(' '),
      });

      // D73: CNIC, phone, email and passport-like ids never reach a model; input capped at 500 characters.
      const sanitizedMessage = maskSensitiveText(sanitizeBuddyPrompt(userText).slice(0, AI_INPUT_MAX_CHARS));
      const maskedHistory = Array.isArray(messages)
        ? messages.slice(-6).map((entry: any) => ({ role: entry?.role, text: maskSensitiveText(String(entry?.text ?? entry?.content ?? '')) }))
        : [];
      const providerStarted = Date.now();
      const request = { message: sanitizedMessage, history: maskedHistory, system: systemInstruction, signal: controller.signal };
      let answer: any = null;
      let tier: 'W1' | 'W2' = 'W1';
      // W1: Groq via n8n, inside its daily budget (free plan: 100 a day per model from 14 Dec 2026).
      if (w1Configured && takeDaily('w1', ladder.w1DailyBudget)) {
        try { answer = await consultant(request); } catch (error) {
          if (controller.signal.aborted) throw error;
        }
      }
      // W2: OpenRouter overflow on a 429, an empty answer, an error or a used-up W1 budget.
      if (!answer && !controller.signal.aborted && overflow && takeDaily('w2', ladder.openRouter?.dailyBudget ?? 50)) {
        tier = 'W2';
        try { answer = await overflow(request); } catch (error) {
          if (controller.signal.aborted) throw error;
        }
      }
      providerMs = Date.now() - providerStarted;

      if (res.headersSent || controller.signal.aborted) return;
      if (!answer) {
        await releaseGuest();
        giveBackDaily(ipBucket(clientIpForLimits));
        return res.json(brownoutReply(language, 'providers_unavailable'));
      }

      // Deterministic validation of recommendations & prefill using public catalog
      const candidateProductIds = [
        ...(Array.isArray(answer.selectedProducts) ? answer.selectedProducts.map((p: any) => p?.productId) : []),
        ...(Array.isArray(answer.recommendedProductIds) ? answer.recommendedProductIds : []),
        ...(answer.inquiryPrefill?.productId ? [answer.inquiryPrefill.productId] : []),
      ].filter(Boolean);
      const recommendations = validateAiRecommendations(publicCatalog, candidateProductIds);
      const inquiryPrefill = validateInquiryPrefill(publicCatalog, answer.inquiryPrefill);

      // Render deterministic commercial answer from structured references & public catalog
      const deterministicReply = renderDeterministicCommercialAnswer({
        answer,
        catalog: publicCatalog,
        recommendations,
        inquiryPrefill,
        isCatalogFailure,
        userText,
        language,
      });

      const totalElapsedMs = Date.now() - requestStartTime;

      options.onReply?.();
      return res.json({
        ...answer,
        tier,
        reply: deterministicReply,
        text: deterministicReply,
        recommendations,
        inquiryPrefill,
        guestMessagesRemaining,
        timing: {
          bridgeMs: (answer as any).latencyMs ?? null,
          totalMs: totalElapsedMs,
          catalogMs,
          providerMs,
        },
      });
    } catch (error) {
      if (res.headersSent || controller.signal.aborted) return;
      await releaseGuest();
      return res.json(brownoutReply(language, 'error'));
    } finally {
      clearTimeout(deadline);
      req.removeListener('aborted', cancel);
    }
  });

  return router;
}
