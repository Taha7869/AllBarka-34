import {publicStorefrontContent} from './src/lib/storefrontContent';
import {contentJournal} from './src/lib/contentPresentation';
import {readStorefrontContent,createStorefrontContentRouter} from './src/lib/storefrontContentRouter';
import { createStaffRouter } from './src/lib/staffAccess';
import { isCurrentAdministrator, requireCurrentAdministrator } from './src/lib/adminAuthentication';
import { getStorage } from 'firebase-admin/storage';
import firebaseAppletConfig from './firebase-applet-config.json';
import { isPreviewEnvironment, validatePreviewServerConfig, resolveStorageBucket } from './src/lib/environmentConfig';
import { createProductUploadRouter } from './src/lib/productUploadRouter';
import { createReviewsRouter } from './src/lib/reviewsRouter';
import { createPaymentDetailsRouter } from './src/lib/paymentDetailsRouter';
import { sanitizeFirestoreData } from './src/lib/firestoreData';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';

import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { ConciergeLanguage } from './src/lib/conciergeFallback';
import { commerceCors } from './src/lib/apiCors';
import { probeCommerceDatabase } from './src/lib/commerceReadiness';
import { readBuildInfo } from './src/lib/buildInfo';
import { routeMetadata, renderRouteDocument } from './src/lib/routeDocument';
import { PRODUCTS } from './src/data/products';
import type { Product } from './src/types';
import { STORE_CONFIG } from './src/config/store';
import { CONTACT_CONFIG, buildAutomatedOrderWhatsAppUrl, buildHumanSupportWhatsAppUrl } from './src/config/contacts';
import { getN8nOrderDispatchConfig } from './src/services/n8nOrderNotification';
import { startOrderOutboxWorker } from './src/services/orderOutboxWorker';
import { askN8nConsultant, getN8nAiConfig } from './src/services/n8nAIConsultant';
import { reserveGuestAiMessage, GuestTrialLimitError } from './src/lib/aiGuestTrial';
import { createAiChatRouter } from './src/lib/aiChatRouter';
import { REWARDS } from './src/data/rewards';
import { validateAndPriceOrder, validateCustomerDetails, ValidationError } from './src/lib/orderValidation';
import crypto from 'crypto';
import {
  createDurableOrder,
  claimGuestOrder,
  updateAdminOrderStatus,
  PersistenceUnavailableError,
  QuoteChangedError,
  IdempotencyConflictError
} from './src/lib/orderDatabase';
import { getPromo } from './src/lib/couponEngine';
import { firstOrderPromoContext } from './src/server/promoEligibility';
import { sanitizeOrderForCustomer, CanonicalOrder } from './src/lib/serverOrderService';
import { claimWelcomeVoucher } from './src/lib/welcomeCouponService';
import { authenticatePatronCredentials } from './src/lib/serverAuthentication';
import { createProductMediaRouter } from './src/lib/productMediaRouter';
import { createCatalogRouter } from './src/lib/catalogRouter';
import { readCatalogConfiguration, createCatalogConfigurationRouter } from './src/lib/catalogConfigurationRouter';
import { loadAuthoritativeCatalog, loadCatalogForItems, mergeAuthoritativeCatalog } from './src/lib/catalogStore';
import { buildWaProductRows, serializeWaProductsCsv } from './src/lib/waProductsExport';
import { CatalogError, unavailableProduct } from './src/lib/catalogSchema';
import { redeemPatronReward } from './src/lib/loyaltyRedemption';
import { quoteOrderForCustomer } from './src/lib/orderQuote';
import { createStoreUpdatesRouter } from './src/lib/storeUpdatesRouter';
import { createN8nCommerceRouter } from './src/lib/n8nCommerceRouter';
import { requireN8nIntegration } from './src/lib/integrationAuthentication';
import { calculateBulkTotals, scaleItemsForRecipients, validateRecipientList } from './src/lib/bulkGifting';
import {
  AdminOperationError, validateAdminOrderId, validateAdminStatusInput,
  parseAdminOrderFilters, listAdminOrders, getAdminOrder, sanitizeOrderForAdmin,
  addAdminOrderNote, updateAdminOrderPayment,
} from './src/lib/adminOperations';
import { createInquiriesRouter } from './src/lib/inquiriesRouter';
import { createDemandAnalyticsRouter, createDemandBuffer } from './src/lib/demandAnalytics';
import { createConsentRouter } from './src/lib/consentRouter';
import { createGiftRevealRouter } from './src/lib/giftRevealRouter';
import { sanitizeOrderForTracking, sanitizeOrderForReorder, verifyPhoneLast4 } from './src/lib/orderTrackingService';
import { calculateDaysRemaining, generateOccasionWhatsAppLink, type OccasionReminder, type UpcomingReminderAdminRow } from './src/lib/occasionReminders';
import { createWhatsAppWebhookRouter } from './src/lib/whatsappWebhook';
import { createAddonsRouter } from './src/lib/addonsRouter';
import { addonReceiptLines } from './src/lib/addonsCatalog';

// Load environment variables
if (process.env.ALLBARKA_SKIP_LOCAL_ENV !== 'true') {
  const envPath = process.env.ENV_FILE || (process.env.ALLBARKA_MODE === 'preview' || process.env.APP_ENV === 'preview' ? '.env.preview' : undefined);
  if (envPath) {
    dotenv.config({ path: envPath, quiet: true });
  } else {
    dotenv.config({ quiet: true });
  }
}

// Initialize Firebase Admin (Production or Emulator)
let db: any = null;
let adminAuth: any = null;
let firebaseAdminAuthAvailable = false;
let savedOrderVerifiedThisProcess = false;
let firebaseAdminMissingCredentialsMsg = 'Firebase Admin credentials (FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are not configured on the server. Please configure these environment variables.';
const isPreview = isPreviewEnvironment(process.env);

try {
  let projectId = process.env.FIREBASE_PROJECT_ID || 'allbarka-live';

  if (isPreview) {
    const validated = validatePreviewServerConfig(process.env, { requireCredentials: false });
    projectId = validated.projectId;
    console.log(`[Preview Mode] Validated isolated preview server for project '${projectId}' (bucket: '${validated.storageBucket}').`);
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (clientEmail && privateKey) {
    if (isPreview) {
      validatePreviewServerConfig(process.env, { requireCredentials: true });
    }
    const credentialOptions = cert({
      projectId,
      clientEmail: clientEmail.trim(),
      privateKey: privateKey.replace(/\\n/g, '\n'),
    });

    const adminApp = initializeApp({ credential: credentialOptions, projectId });
    adminAuth = getAuth(adminApp);
    firebaseAdminAuthAvailable = true;
    console.log(`[Firebase Admin] Authentication service initialized successfully for project '${projectId}'.`);

    if (process.env.FIRESTORE_EMULATOR_HOST) {
      const dbId = process.env.FIRESTORE_DATABASE_ID || '(default)';
      db = getFirestore(adminApp, dbId);
      console.log(`[Firestore] Connected via emulator host (${process.env.FIRESTORE_EMULATOR_HOST}).`);
    } else {
      const dbId = process.env.FIRESTORE_DATABASE_ID;
      db = dbId && dbId !== '(default)' ? getFirestore(adminApp, dbId) : getFirestore(adminApp);
      console.log(`[Firestore] Database initialized successfully for project '${projectId}'.`);
    }
  } else if (process.env.FIRESTORE_EMULATOR_HOST) {
    const adminApp = initializeApp({ projectId });
    adminAuth = getAuth(adminApp);
    firebaseAdminAuthAvailable = true;
    const dbId = process.env.FIRESTORE_DATABASE_ID || '(default)';
    db = getFirestore(adminApp, dbId);
    console.log(`[Firestore] Connected via emulator host (${process.env.FIRESTORE_EMULATOR_HOST}).`);
  } else {
    adminAuth = null;
    firebaseAdminAuthAvailable = false;
    console.warn(`[Firebase Admin] ${firebaseAdminMissingCredentialsMsg}`);
  }
  if (db) db.settings({ ignoreUndefinedProperties: true });
} catch (error: any) {
  adminAuth = null;
  firebaseAdminAuthAvailable = false;
  firebaseAdminMissingCredentialsMsg = error?.message || 'Firebase Admin could not initialize. Verify private credentials and project configuration on the API host.';
  console.error(`[Firebase Admin] FIREBASE_ADMIN_INITIALIZATION_FAILED: ${error?.message || error}`);
}

// Security & Authentication Middlewares
async function authenticateOptionalUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const sessionCookie = req.cookies.__session || '';
  const authHeader = req.headers.authorization;
  
  if (!sessionCookie && authHeader === undefined) {
    (req as any).user = null;
    return next();
  }

  if (!firebaseAdminAuthAvailable || !adminAuth) {
    return res.status(503).json({
      error: firebaseAdminMissingCredentialsMsg,
      code: 'AUTH_SERVICE_UNAVAILABLE'
    });
  }

  try {
    (req as any).user = await authenticatePatronCredentials(authHeader, sessionCookie, {
      verifyIdToken: (token, checkRevoked) => adminAuth.verifyIdToken(token, checkRevoked),
      verifySessionCookie: (cookie, checkRevoked) => adminAuth.verifySessionCookie(cookie, checkRevoked),
    });
    return next();
  } catch (err: any) {
    return res.status(401).json({
      error: 'Invalid or expired patron credentials. Please sign in again.',
      code: 'UNAUTHORIZED'
    });
  }
  
}

async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Missing Bearer token.',
      code: 'AUTHENTICATION_REQUIRED'
    });
  }
  await authenticateOptionalUser(req, res, () => {
    if (res.headersSent) return;
    if (!(req as any).user) {
      return res.status(401).json({
        error: 'Authentication credentials required.',
        code: 'AUTHENTICATION_REQUIRED'
      });
    }
    next();
  });
}

const currentAdministrator = requireCurrentAdministrator(() => adminAuth);
async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  await requireAuth(req, res, () => { void currentAdministrator(req, res, next); });
}

// In-memory claims for Guest -> Account linking (Order ID -> Claim Token)
const orderClaims = new Map<string, string>();

// Initialize Google Sheets Service Account Auth
let doc: GoogleSpreadsheet | null = null;
if (process.env.GOOGLE_SHEETS_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
  const serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEETS_ID, serviceAccountAuth);
}

const app = express();
const PORT = Number(process.env.PORT || 3000);
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer.');
}
app.set('trust proxy', trustProxyHops);

app.use((_req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(18).toString('base64');
  next();
});
app.use(helmet({
  // Firebase Google sign-in needs to communicate with its OAuth popup.
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        (_req, res) => `'nonce-${(res as express.Response).locals.cspNonce}'`,
        "'strict-dynamic'",
        "https:",
        ...(process.env.NODE_ENV !== 'production' ? ["'unsafe-inline'", "'unsafe-eval'"] : []),
        "https://apis.google.com",
        "https://*.firebaseapp.com",
        "https://*.googleapis.com",
        "https://*.gstatic.com"
      ],
      scriptSrcElem: [
        "'self'",
        (_req, res) => `'nonce-${(res as express.Response).locals.cspNonce}'`,
        "https:",
        ...(process.env.NODE_ENV !== 'production' ? ["'unsafe-inline'"] : []),
        "https://apis.google.com",
        "https://*.firebaseapp.com",
        "https://*.googleapis.com",
        "https://*.gstatic.com"
      ],
      frameSrc: ["'self'", "https://allbarka-live.firebaseapp.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://api.fontshare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.fontshare.com"],
      connectSrc: ["'self'", "https://*.firebaseio.com", "https://*.googleapis.com", "https://*.cloudfunctions.net", "https://*.firebaseapp.com"],
      imgSrc: ["'self'", "data:", "https:*"],
      mediaSrc: ["'self'", "https:"],
      manifestSrc: ["'self'"],
      workerSrc: ["'self'"],
    }
  }
}));

// Browser features the store never uses stay off; the microphone is kept for the voice concierge on this origin.
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self), interest-cohort=()');
  next();
});

app.use('/api', commerceCors(process.env.FRONTEND_ORIGINS));

// Live n8n wa_products Single Source of Truth Sync Endpoint (Mounted before n8nCommerceRouter catch-all)
app.get('/api/integrations/n8n/wa-products', requireN8nIntegration(), async (req, res) => {
  try {
    let authoritativeProducts = PRODUCTS;
    if (db) {
      try {
        const snapshot = await loadAuthoritativeCatalog(db);
        authoritativeProducts = mergeAuthoritativeCatalog(PRODUCTS, snapshot.products);
      } catch {
        authoritativeProducts = PRODUCTS;
      }
    }
    const rows = buildWaProductRows(authoritativeProducts);
    if (String(req.query.format || '').toLowerCase() === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(serializeWaProductsCsv(rows));
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      ok: true,
      count: rows.length,
      catalogCount: authoritativeProducts.length,
      products: rows,
    });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: 'Failed to export wa_products.', code: 'SERVER_ERROR' });
  }
});

// Authenticate private integrations before parsing their JSON. Their router owns
// payload limits and safe parse errors; customer/admin bearer guards remain separate.
app.use('/api/integrations/n8n', createN8nCommerceRouter({ getDb: () => db }));
app.use(cookieParser());
app.use(createProductUploadRouter({
  requireAdmin,
  getBucket: () => {
    if (!adminAuth) return null;
    const bucketName = resolveStorageBucket(process.env);
    if (!bucketName) return null;
    return getStorage().bucket(bucketName);
  }
}));
const reviewSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: { error: 'Too many review submissions, please try again shortly.', code: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(createReviewsRouter({
  getDb: () => db,
  getBucket: () => {
    if (!adminAuth) return null;
    const bucketName = resolveStorageBucket(process.env);
    if (!bucketName) return null;
    return getStorage().bucket(bucketName);
  },
  requireAdmin,
  submitLimiter: reviewSubmitLimiter,
}));
app.use(express.json({
  limit: '128kb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(createWhatsAppWebhookRouter());
app.use(createProductMediaRouter({ getDb: () => db, requireAdmin }));
app.use(createCatalogConfigurationRouter({ getDb: () => db, requireAdmin }));
app.use(createAddonsRouter({ getDb: () => db, requireAdmin }));
app.use(createCatalogRouter({ getDb: () => db, requireAdmin }));
app.use(createStaffRouter({ getDb: () => db, getAuth: () => adminAuth, requireAuth, requireAdmin }));
app.use(createStorefrontContentRouter({getDb:()=>db,requireAdmin}));
app.use(createPaymentDetailsRouter({ getDb: () => db }));
app.use(createStoreUpdatesRouter({ getDb: () => db, requireAuth, requireAdmin }));
app.use(createGiftRevealRouter({ getDb: () => db, getAuth: () => adminAuth, requireAuth, requireAdmin }));

const apiRateLimitResponse = { error: "Too many requests, please try again shortly" };
const aiRateLimitResponse = { error: 'AI_RATE_LIMITED', code: 'AI_RATE_LIMITED', available: false };
// Owner rule (16 Nov): each visitor gets 5 AI chat messages a minute; the window resets after 60 seconds.
const AI_MESSAGES_PER_MINUTE = 5;
const aiVisitorLimitResponse = { error: 'AI_VISITOR_LIMIT', code: 'AI_VISITOR_LIMIT', available: false, retryAfterSeconds: 60 };
const aiMessageLimiter = rateLimit({ windowMs: 60 * 1000, max: AI_MESSAGES_PER_MINUTE, message: aiVisitorLimitResponse, standardHeaders: true, legacyHeaders: false });
const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, message: aiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
const patronChatLimiter = rateLimit({ windowMs: 60 * 1000, max: AI_MESSAGES_PER_MINUTE, skip: req => !(req as any).user?.uid, keyGenerator: req => (req as any).user?.uid || 'guest', message: aiVisitorLimitResponse, standardHeaders: true, legacyHeaders: false });
const contactLimiter = rateLimit({ windowMs: 60 * 1000, max: 5, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
const ordersLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
const orderTrackLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
const authLimiter = rateLimit({ windowMs: 60 * 1000, max: 15, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
const couponLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });

// Auth & Session Endpoints
app.post('/api/auth/sessionLogin', authLimiter, async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== 'string' || idToken.length < 10 || idToken.length > 4096 || !adminAuth) {
      return res.status(401).send('UNAUTHORIZED_REQUEST');
    }

    const expiresIn = 60 * 60 * 24 * 7 * 1000; // 7 days
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
    const isProd = process.env.NODE_ENV === 'production';
    const options = { maxAge: expiresIn, httpOnly: true, secure: isProd, sameSite: 'lax' as const };
    
    res.cookie('__session', sessionCookie, options);
    res.json({ status: 'success' });
  } catch (error) {
    console.error('Session Login Error:', error);
    res.status(401).send('UNAUTHORIZED_REQUEST');
  }
});

app.post('/api/auth/sessionLogout', authLimiter, (req, res) => {
  res.clearCookie('__session');
  res.json({ status: 'success' });
});

app.use('/api/chat', aiMessageLimiter);
app.use('/api/concierge/chat', aiMessageLimiter);
app.use('/api/concierge', chatLimiter);
app.use('/api/ai', chatLimiter);
// First-party demand analytics: anonymous daily counts, flushed to Firestore once a minute.
const demandBuffer = createDemandBuffer({ getDb: () => db });
const countedDemandOrders = new Set<string>(); // an idempotent checkout replay must not count twice
const demandFlushTimer = setInterval(() => { void demandBuffer.flush(); }, 60 * 1000);
demandFlushTimer.unref();
app.use(createInquiriesRouter({
  getDb: () => db,
  requireAdmin,
  inquiryLimiter: contactLimiter,
  recordDemand: (type, productId) => demandBuffer.record(type, /^[a-z0-9][a-z0-9_-]{1,79}$/.test(productId) ? productId : null),
}));
const eventLimiter = rateLimit({ windowMs: 60 * 1000, max: 60, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
app.use(createDemandAnalyticsRouter({ getDb: () => db, requireAdmin, eventLimiter, buffer: demandBuffer }));
const consentLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, message: apiRateLimitResponse, standardHeaders: true, legacyHeaders: false });
app.use(createConsentRouter({ getDb: () => db, consentLimiter }));
app.post('/api/newsletter/subscribe', contactLimiter);
app.post('/api/orders', ordersLimiter);

// Order Database Mock (Google Sheets abstraction)
const ordersDb: any[] = [];

// 1. API: Health Check
let orderOutboxWorker: ReturnType<typeof startOrderOutboxWorker> | null = null;
const buildInfo = readBuildInfo();
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', apiActive: Boolean(getN8nAiConfig()), aiConfigured: Boolean(getN8nAiConfig()), aiProvider: 'n8n-groq', aiConnectivityVerified: false,
    outboxWorker: orderOutboxWorker?.getState() ?? null, build: buildInfo });
});

// 1.2 API: Commerce Persistence Readiness Status
let readinessProbe: Promise<{ connected: boolean; checked: boolean }> | null = null;
let readinessProbeExpiresAt = 0;
app.get('/api/commerce/readiness', async (_req, res) => {
  if (!readinessProbe || Date.now() >= readinessProbeExpiresAt) {
    readinessProbeExpiresAt = Date.now() + 30000;
    readinessProbe = probeCommerceDatabase(db);
  }
  const probe = await readinessProbe;
  res.json({
    status: 'ok',
    processRunning: true,
    authActive: Boolean(adminAuth),
    databaseInitialized: Boolean(db),
    databaseConnected: probe.connected,
    durablePersistenceReady: probe.connected && savedOrderVerifiedThisProcess,
    savedOrderVerifiedThisProcess,
    readinessBasis: 'read_only_database_probe_and_saved_order',
    connectivityVerified: probe.connected,
    aiConfigured: Boolean(getN8nAiConfig()),
    orderWebhookConfigured: getN8nOrderDispatchConfig().enabled,
    mode: !db ? 'containment_maintenance' : probe.connected && savedOrderVerifiedThisProcess ? 'verified_this_process' : 'configured_unverified',
    orderStore: Boolean(db) ? 'firestore' : 'none_in_memory_contained',
    notice: Boolean(db)
      ? 'Database access is checked read-only. Saved-order verification requires a durably accepted checkout in this process; authentication and n8n must be tested separately.'
      : 'The order database is not configured. Automated checkout is unavailable; use the existing WhatsApp concierge.'
  });
});

// 1.3 API: Authoritative Order Quote Calculation
app.post('/api/orders/quote', ordersLimiter, authenticateOptionalUser, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Request body must be a JSON object.', code: 'INVALID_PAYLOAD' });
    }
    res.set('Cache-Control', 'no-store').json(await quoteOrderForCustomer(db, req.body, (req as any).user));
  } catch (error: any) {
    if (error instanceof CatalogError) return res.status(error.httpStatus).json({ error: 'Current product pricing is temporarily unavailable.', code: error.code });
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message, code: error.code || 'VALIDATION_ERROR' });
    }
    if (error.code === 'PERSISTENCE_UNAVAILABLE') return res.status(503).json({ error: error.message, code: error.code });
    res.status(500).json({ error: 'Internal server error while calculating quote.', code: 'SERVER_ERROR' });
  }
});

// 1.5 API: Create Order (Durable, Idempotent, with Containment Readiness Gate)
app.post('/api/orders', authenticateOptionalUser, async (req, res) => {
  try {
    const authenticatedUser = (req as any).user;
    const verifiedUid = authenticatedUser?.uid || null;
    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body.idempotencyKey || null;
    const expectedFinalTotal = typeof req.body.expectedFinalTotal === 'number' ? req.body.expectedFinalTotal : null;

    // Wholesale check
    if (req.body.isWholesale && (!authenticatedUser || !authenticatedUser.wholesaleEligible)) {
      return res.status(403).json({
        error: 'Wholesale pricing requires approved account eligibility. Please contact our wholesale concierge.',
        code: 'FORBIDDEN_WHOLESALE'
      });
    }

    // When durable persistence (db) is not configured, do NOT create fake accepted orders
    if (!db) {
      const promoContext = await firstOrderPromoContext(null, verifiedUid, req.body.discountCode);
      const customer = validateCustomerDetails(req.body, getPromo(req.body.discountCode)?.type === 'quote');
      const offlineRecipients = req.body.isMultiRecipient ? validateRecipientList(req.body.recipients) : null;
      const validatedOrder = validateAndPriceOrder({
        items: offlineRecipients ? scaleItemsForRecipients(req.body.items, offlineRecipients.length) : req.body.items,
        city: customer.city,
        shippingMethodId: req.body.shippingMethodId,
        discountCode: req.body.discountCode,
        giftWrapping: Boolean(req.body.giftWrapping),
        isWholesale: Boolean(req.body.isWholesale && authenticatedUser?.wholesaleEligible),
        promoContext,
        selectedAddons: req.body.selectedAddons,
      });

      let totals = validatedOrder.summary;
      if (offlineRecipients) {
        totals = calculateBulkTotals({
          scaledSummary: validatedOrder.summary,
          recipients: offlineRecipients,
          shippingMethodId: req.body.shippingMethodId,
          giftWrapping: Boolean(req.body.giftWrapping),
        }).totals;
      }

      const currencyFormat = (num: number) => `Rs. ${num.toLocaleString()}`;
      let itemsStr = '';
      validatedOrder.items.forEach((item, index) => {
        itemsStr += `\n${index + 1}. *${item.name}* (${item.selectedWeight}) x ${item.quantity}${totals.isQuoteRequest ? '' : ` -> ${currencyFormat(item.price * item.quantity)}`}`;
      });

      const addonsLines = addonReceiptLines(validatedOrder.addons).map(l => `\n${l}`).join('');
      const deliveryPhoneLine = `\n*Delivery Phone (Pakistan):* ${customer.deliveryPhone}`;
      const standardReceiptMessage = `👑 *ALLBARKA LUXURY BOUTIQUE ORDER* 👑\n\n*Customer:* ${customer.name}\n*Phone:* ${customer.phone}${deliveryPhoneLine}\n*Delivery Address:* ${customer.address}, ${customer.city}\n*Delivery Slot:* ${customer.deliverySlot}\n\n*Selected Items:*${itemsStr}${addonsLines}\n\n*Subtotal:* ${currencyFormat(totals.subtotal)}${totals.discount > 0 ? `\n*Discount Applied:* -${currencyFormat(totals.discount)}` : ''}${customer.giftWrapping ? `\n*Gift Wrapping:* +${currencyFormat(totals.giftWrapFee)}` : ''}${totals.addonsFee ? `\n*Paid Add-ons:* +${currencyFormat(totals.addonsFee)}` : ''}\n*Shipping:* ${totals.shipping === 0 ? 'FREE' : currencyFormat(totals.shipping)}\n*Total Due:* *${currencyFormat(totals.total)}*\n*Payment Method:* ${customer.paymentMethod === 'bank' ? 'Bank Transfer' : 'Cash on Delivery'}`;

      const receiptMessage = totals.isQuoteRequest
        ? `*ALLBARKA QUOTE ENQUIRY*\n\n*Customer:* ${customer.name}\n*Phone:* ${customer.phone}${deliveryPhoneLine}\n*Delivery Address:* ${customer.address}, ${customer.city}\n\n*Selected Items:*${itemsStr}\n\nPROMO:CANCER: quote request\nOur team will contact you with your personalized rate.`
        : standardReceiptMessage;

      return res.status(503).json({
        success: false,
        code: 'PERSISTENCE_PENDING',
        durablePersistenceReady: false,
        error: 'Automated checkout is unavailable because the order database is not configured. Your bag and details are preserved; retry later or use the WhatsApp concierge.',
        supportAction: {
          type: 'whatsapp',
          label: 'Place Order via WhatsApp Concierge',
          whatsappUrl: buildAutomatedOrderWhatsAppUrl(receiptMessage)
        },
        totals,
        items: validatedOrder.items
      });
    }

    const result = await createDurableOrder({
      db,
      payload: req.body,
      uid: verifiedUid,
      idempotencyKey,
      expectedFinalTotal
    });
    savedOrderVerifiedThisProcess = true;
    if (!countedDemandOrders.has(result.orderId)) {
      if (countedDemandOrders.size > 5000) countedDemandOrders.clear();
      countedDemandOrders.add(result.orderId);
      demandBuffer.record('order_placed', null);
    }

    res.json({
      success: true,
      orderId: result.orderId,
      status: result.status,
      orderType: result.orderType,
      whatsappMessage: result.whatsappMessage,
      claimToken: result.claimToken,
      totals: result.totals,
      items: result.items,
      isDuplicate: result.isDuplicate,
      durablePersistenceReady: true,
      n8nNotification: { managedBy: 'durable-outbox', deliveryVerified: false }
    });
  } catch (error: any) {
    if (error.code === 'IDEMPOTENCY_PAYLOAD_MISMATCH') {
      return res.status(409).json({ error: error.message, code: error.code });
    }
    if (error.code === 'QUOTE_CHANGED') {
      return res.status(409).json({
        error: error.message,
        code: error.code,
        totals: error.totals,
        items: error.items,
      });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message, code: error.code || 'VALIDATION_ERROR' });
    }
    if (error instanceof PersistenceUnavailableError || error.code === 'PERSISTENCE_UNAVAILABLE') {
      return res.status(503).json({ error: error.message, code: error.code });
    }
    console.error('Order creation failed:', error);
    res.status(500).json({ error: error.message || 'Internal Server Error during checkout.', code: 'SERVER_ERROR' });
  }
});

// 1.6 API: Authenticated Patron Orders List (GET /api/me/orders & GET /api/orders/mine)
const handleGetMyOrders = async (req: express.Request, res: express.Response) => {
  try {
    const uid = (req as any).user.uid;
    if (!db) {
      return res.json({ success: true, orders: [] });
    }

    const snap = await db.collection('orders').where('uid', '==', uid).get();
    const orders = snap.docs.map((doc: any) => sanitizeOrderForCustomer(doc.data() as CanonicalOrder));
    orders.sort((a: any, b: any) => new Date(b.createdAt || b.createdAtMs || 0).getTime() - new Date(a.createdAt || a.createdAtMs || 0).getTime());

    res.json({ success: true, orders });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch patron orders.', code: 'SERVER_ERROR' });
  }
};

app.get('/api/me/orders', requireAuth, handleGetMyOrders);
app.get('/api/orders/mine', requireAuth, handleGetMyOrders);

// 1.7 API: Order Receipt Lookup (Owner, Admin, or Guest with Valid Claim Token)
app.get('/api/orders/:orderId', authenticateOptionalUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const user = (req as any).user;
    const guestClaimToken = (req.headers['x-guest-claim-token'] as string) || (req.query.claimToken as string) || null;

    if (!db) {
      return res.status(404).json({ error: 'Order not found.', code: 'ORDER_NOT_FOUND' });
    }

    const doc = await db.collection('orders').doc(orderId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Order not found.', code: 'ORDER_NOT_FOUND' });
    }

    const order = doc.data() as CanonicalOrder;
    const isOwner = user && order.uid && user.uid === order.uid;
    let isGuestAuthorized = false;

    if (guestClaimToken && order.claimTokenHash) {
      const hash = crypto.createHash('sha256').update(guestClaimToken.trim()).digest('hex');
      if (hash === order.claimTokenHash && (!order.claimTokenExpiry || Date.now() < order.claimTokenExpiry)) {
        isGuestAuthorized = true;
      }
    }

    const isAdmin = !isOwner && !isGuestAuthorized && await isCurrentAdministrator(adminAuth, user);
    if (!isOwner && !isAdmin && !isGuestAuthorized) {
      return res.status(404).json({ error: 'Order not found.', code: 'ORDER_NOT_FOUND' });
    }

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      success: true,
      order: { ...sanitizeOrderForCustomer(order), loyaltyPointsTotal: order.uid
        ? Number((await db.collection('users').doc(order.uid).get()).data()?.loyaltyPoints) || 0 : 0 },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Server error retrieving order.', code: 'SERVER_ERROR' });
  }
});

// 1.7b API: Public Order Tracking (Order ID + Phone Last 4 Digits)
app.post('/api/orders/track', orderTrackLimiter, async (req, res) => {
  try {
    const { orderId, phoneLast4 } = req.body || {};
    if (!orderId || typeof orderId !== 'string' || !phoneLast4 || typeof phoneLast4 !== 'string') {
      return res.status(400).json({ error: 'INVALID_INPUT', code: 'INVALID_INPUT' });
    }

    const trimmedOrderId = orderId.trim().toUpperCase();
    const trimmedPhoneLast4 = phoneLast4.trim();

    // Only real order ids (AB-YYYYMMDD-XXXXXX) reach Firestore; a '/' or junk id would otherwise throw.
    if (!/^AB-\d{8}-[0-9A-F]{6}$/.test(trimmedOrderId) || !/^\d{4}$/.test(trimmedPhoneLast4)) {
      return res.status(400).json({ error: 'INVALID_INPUT', code: 'INVALID_INPUT' });
    }

    if (!db) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    const doc = await db.collection('orders').doc(trimmedOrderId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    const order = doc.data() as any;
    const phone = String(order.customer?.phone || order.phone || order.shippingAddress?.phone || '');
    const deliveryPhone = String(order.customer?.deliveryPhone || '');
    if (!verifyPhoneLast4(phone, trimmedPhoneLast4) && !verifyPhoneLast4(deliveryPhone, trimmedPhoneLast4)) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.json(sanitizeOrderForTracking(order, trimmedOrderId));
  } catch (error: any) {
    res.status(500).json({ error: 'SERVER_ERROR', code: 'SERVER_ERROR' });
  }
});

// 1.7c API: Public Order Reorder Verification (Order ID + Phone Last 4 Digits)
// Validates identity without disclosing any customer PII.
// Evaluates items against the live authoritative catalog to return current prices and availability notices.
app.post('/api/orders/reorder-items', orderTrackLimiter, async (req, res) => {
  try {
    const { orderId, phoneLast4 } = req.body || {};
    if (!orderId || typeof orderId !== 'string' || !phoneLast4 || typeof phoneLast4 !== 'string') {
      return res.status(400).json({ error: 'INVALID_INPUT', code: 'INVALID_INPUT' });
    }

    const trimmedOrderId = orderId.trim().toUpperCase();
    const trimmedPhoneLast4 = phoneLast4.trim();

    if (!/^AB-\d{8}-[0-9A-F]{6}$/.test(trimmedOrderId) || !/^\d{4}$/.test(trimmedPhoneLast4)) {
      return res.status(400).json({ error: 'INVALID_INPUT', code: 'INVALID_INPUT' });
    }

    if (!db) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    const doc = await db.collection('orders').doc(trimmedOrderId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    const order = doc.data() as any;
    const phone = String(order.customer?.phone || order.phone || order.shippingAddress?.phone || '');
    const deliveryPhone = String(order.customer?.deliveryPhone || '');
    if (!verifyPhoneLast4(phone, trimmedPhoneLast4) && !verifyPhoneLast4(deliveryPhone, trimmedPhoneLast4)) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', code: 'ORDER_NOT_FOUND' });
    }

    let liveProducts = PRODUCTS;
    try {
      const snapshot = await loadAuthoritativeCatalog(db);
      liveProducts = mergeAuthoritativeCatalog(PRODUCTS, snapshot.products);
    } catch {
      liveProducts = PRODUCTS;
    }

    const pastItems = Array.isArray(order.items) ? order.items : [];
    const reorderData = sanitizeOrderForReorder(pastItems, liveProducts, trimmedOrderId);

    res.setHeader('Cache-Control', 'no-store');
    return res.json(reorderData);
  } catch (error: any) {
    res.status(500).json({ error: 'SERVER_ERROR', code: 'SERVER_ERROR' });
  }
});

// 1.8 API: Coupon Preview Endpoint (Rate-Limited, Non-Consuming)
app.post('/api/coupons/preview', couponLimiter, authenticateOptionalUser, async (req, res) => {
  try {
    const { code, items, city = 'Lahore', shippingMethodId = 'standard', giftWrapping, isWholesale } = req.body || {};
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ valid: false, error: 'Coupon code is required.' });
    }
    const cleanCode = code.trim().slice(0, 32);
    const promo = getPromo(cleanCode);
    if (!promo) throw new ValidationError('Promo code is required.', 'PROMO_REQUIRED');
    const user = (req as any).user;
    const promoContext = await firstOrderPromoContext(db, user?.uid || null, promo.code);
    const catalog = await loadCatalogForItems(db, items);
    const validated = validateAndPriceOrder({ items, city, shippingMethodId, discountCode: promo.code,
      giftWrapping: Boolean(giftWrapping), isWholesale: Boolean(isWholesale && user?.wholesaleEligible), promoContext,
      products: catalog.products, hamperBoxes: catalog.hamperBoxes });

    res.json({
      valid: true,
      code: promo.code,
      discount: validated.summary.discount,
      discountMode: promo.type,
      value: promo.value ?? null,
      totals: validated.summary,
    });
  } catch (e: any) {
    if (e instanceof CatalogError) return res.status(e.httpStatus).json({ valid: false, error: 'Current product pricing is temporarily unavailable.', code: e.code });
    if (e.name === 'ValidationError') return res.status(400).json({ valid: false, error: e.message, code: e.code });
    if (e.code === 'PERSISTENCE_UNAVAILABLE') return res.status(503).json({ valid: false, error: e.message, code: e.code });
    res.status(500).json({ valid: false, error: 'Failed to preview coupon.' });
  }
});

// 1.9 API: Deterministic Welcome Voucher Claim
app.post('/api/coupons/welcome/claim', requireAuth, async (req, res) => {
  try {
    const uid = (req as any).user.uid;
    const result = await claimWelcomeVoucher(db, uid);
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ eligible: false, message: 'Server error processing welcome voucher.' });
  }
});

function adminOperationFailure(res: express.Response, error: any) {
  if (error instanceof AdminOperationError) {
    return res.status(error.httpStatus).json({ error: error.message, code: error.code });
  }
  if (error instanceof PersistenceUnavailableError || error?.code === 14) {
    return res.status(503).json({ error: 'Durable database unavailable.', code: 'DB_UNAVAILABLE' });
  }
  if (error?.name === 'ValidationError') {
    const status = error.code === 'ORDER_NOT_FOUND' ? 404 : ['STATUS_CONFLICT', 'ORDER_CONFLICT'].includes(error.code) ? 409 : 400;
    return res.status(status).json({ error: error.message, code: error.code });
  }
  console.error('[Admin orders] operation failed:', error?.message || error);
  return res.status(500).json({ error: 'The order operation failed. Please retry.', code: 'SERVER_ERROR' });
}

// Admin-only: Order status updater with optimistic concurrency & audit trail
app.post('/api/admin/orders/:orderId/status', requireAdmin, async (req, res) => {
  try {
    const orderId = validateAdminOrderId(req.params.orderId);
    const { status, reason, expectedStatus, expectedUpdatedAt } = validateAdminStatusInput(req.body);
    const user = (req as any).user;

    if (!db) {
      return res.status(503).json({ error: 'Durable database unavailable.', code: 'DB_UNAVAILABLE' });
    }

    const updated = await updateAdminOrderStatus({
      db,
      orderId,
      status,
      reason,
      expectedStatus,
      expectedUpdatedAt,
      actorUid: user.uid,
      actorEmail: user.email || 'admin',
    });

    res.json({ success: true, order: sanitizeOrderForAdmin(updated) });
  } catch (e: any) {
    adminOperationFailure(res, e);
  }
});

// Register export before the dynamic order ID route. The frontend handles CSV formatting.
app.get('/api/admin/orders/export', requireAdmin, async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await listAdminOrders(db, parseAdminOrderFilters(req.query), true));
  } catch (error) { adminOperationFailure(res, error); }
});

// Admin-only: newest-order bounded scan, matching-filter metrics, and pagination.
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await listAdminOrders(db, parseAdminOrderFilters(req.query)));
  } catch (error) { adminOperationFailure(res, error); }
});

// Admin-only: Single order details with audit trail
app.get('/api/admin/orders/:orderId', requireAdmin, async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, ...await getAdminOrder(db, req.params.orderId) });
  } catch (error) { adminOperationFailure(res, error); }
});

app.post('/api/admin/orders/:orderId/notes', requireAdmin, async (req, res) => {
  try {
    const user = (req as any).user;
    const order = await addAdminOrderNote({ db, orderId: req.params.orderId, note: req.body?.note,
      expectedUpdatedAt: req.body?.expectedUpdatedAt, actorUid: user.uid, actorEmail: user.email });
    res.json({ success: true, order });
  } catch (error) { adminOperationFailure(res, error); }
});

app.post('/api/admin/orders/:orderId/payment', requireAdmin, async (req, res) => {
  try {
    const user = (req as any).user;
    const order = await updateAdminOrderPayment({ db, orderId: req.params.orderId,
      paymentStatus: req.body?.paymentStatus, expectedPaymentStatus: req.body?.expectedPaymentStatus,
      reason: req.body?.reason, expectedUpdatedAt: req.body?.expectedUpdatedAt,
      actorUid: user.uid, actorEmail: user.email });
    res.json({ success: true, order });
  } catch (error) { adminOperationFailure(res, error); }
});

// --- Feature A: Occasion Reminders ("Meri Tareekhain") ---

// 1. Customer: List user's occasion reminders
app.get('/api/me/occasions', requireAuth, async (req, res) => {
  try {
    const uid = (req as any).user.uid;
    if (!db) {
      return res.status(503).json({ error: 'Database unavailable', code: 'DATABASE_UNAVAILABLE' });
    }
    const snap = await db.collection('users').doc(uid).collection('occasions').get();
    const occasions = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, occasions });
  } catch (error: any) {
    res.status(500).json({ error: 'Server error retrieving occasions', code: 'SERVER_ERROR' });
  }
});

// 2. Customer: Create or update an occasion reminder
app.post('/api/me/occasions', requireAuth, async (req, res) => {
  try {
    const uid = (req as any).user.uid;
    if (!db) {
      return res.status(503).json({ error: 'Database unavailable', code: 'DATABASE_UNAVAILABLE' });
    }
    const { id, recipientName, relationship, occasionType, customOccasion, date, notes } = req.body || {};

    if (!recipientName || typeof recipientName !== 'string' || !recipientName.trim()) {
      return res.status(400).json({ error: 'Recipient name is required', code: 'INVALID_INPUT' });
    }
    if (!date || typeof date !== 'string' || date.trim().length < 4) {
      return res.status(400).json({ error: 'Valid occasion date is required', code: 'INVALID_INPUT' });
    }

    // Hardening: known enums, real dates, safe ids, and a per-customer cap.
    const OCCASIONS = ['birthday', 'wedding_anniversary', 'eid', 'other'];
    const RELATIONS = ['parents', 'spouse', 'sibling', 'child', 'friend', 'relative', 'colleague', 'other'];
    if (!/^\d{4}-\d{2}-\d{2}$|^\d{2}-\d{2}$/.test(date.trim())) {
      return res.status(400).json({ error: 'Use a date like 2026-12-25', code: 'INVALID_INPUT' });
    }
    if (id !== undefined && (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id.trim()))) {
      return res.status(400).json({ error: 'Invalid reminder id', code: 'INVALID_INPUT' });
    }
    const docId = id && typeof id === 'string' && id.trim() ? id.trim() : crypto.randomUUID();
    if (!id) {
      const existing = await db.collection('users').doc(uid).collection('occasions').count().get();
      if (existing.data().count >= 50) return res.status(400).json({ error: 'You can save up to 50 dates.', code: 'OCCASION_LIMIT' });
    }
    const now = Date.now();

    const record: OccasionReminder = {
      id: docId,
      uid,
      recipientName: recipientName.trim().slice(0, 120),
      relationship: (RELATIONS.includes(relationship) ? relationship : 'other') as any,
      occasionType: (OCCASIONS.includes(occasionType) ? occasionType : 'other') as any,
      ...(customOccasion ? { customOccasion: String(customOccasion).trim().slice(0, 120) } : {}),
      date: date.trim(),
      ...(notes ? { notes: String(notes).trim().slice(0, 500) } : {}),
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('users').doc(uid).collection('occasions').doc(docId).set(record, { merge: true });
    res.json({ success: true, occasion: record });
  } catch (error: any) {
    res.status(500).json({ error: 'Server error saving occasion', code: 'SERVER_ERROR' });
  }
});

// 3. Customer: Delete an occasion reminder
app.delete('/api/me/occasions/:id', requireAuth, async (req, res) => {
  try {
    const uid = (req as any).user.uid;
    const { id } = req.params;
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'ID is required', code: 'INVALID_INPUT' });
    }
    if (!db) {
      return res.status(503).json({ error: 'Database unavailable', code: 'DATABASE_UNAVAILABLE' });
    }

    await db.collection('users').doc(uid).collection('occasions').doc(id).delete();
    res.json({ success: true, id });
  } catch (error: any) {
    res.status(500).json({ error: 'Server error deleting occasion', code: 'SERVER_ERROR' });
  }
});

// 4. Admin: Get upcoming reminders this week (within 7 days) with prefilled WhatsApp concierge links
app.get('/api/admin/reminders/upcoming', requireAdmin, async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database unavailable', code: 'DATABASE_UNAVAILABLE' });
    }

    const publicOrigin = (process.env.PUBLIC_ORIGIN || 'https://allbarka.com').replace(/\/+$/, '');
    const snap = await db.collectionGroup('occasions').get();
    const rows: UpcomingReminderAdminRow[] = [];

    // Cache user profiles by uid to avoid redundant reads
    const userCache = new Map<string, { name: string; phone: string }>();

    for (const doc of snap.docs) {
      const data = doc.data() as OccasionReminder;
      const { daysRemaining, targetDateFormatted, isThisWeek } = calculateDaysRemaining(data.date);

      if (isThisWeek) {
        let userMeta = userCache.get(data.uid);
        if (!userMeta) {
          try {
            const userDoc = await db.collection('users').doc(data.uid).get();
            const userData = userDoc.data() || {};
            userMeta = {
              name: String(userData.name || 'Patron'),
              phone: String(userData.phone || ''),
            };
          } catch {
            userMeta = { name: 'Patron', phone: '' };
          }
          userCache.set(data.uid, userMeta);
        }

        const { waUrl, message, suggestions } = generateOccasionWhatsAppLink(
          userMeta.name,
          userMeta.phone,
          data.recipientName,
          data.relationship,
          data.occasionType,
          daysRemaining,
          targetDateFormatted,
          publicOrigin
        );

        rows.push({
          reminderId: doc.id,
          uid: data.uid,
          customerName: userMeta.name,
          customerPhone: userMeta.phone,
          recipientName: data.recipientName,
          relationship: data.relationship,
          occasionType: data.occasionType,
          customOccasion: data.customOccasion,
          rawDate: data.date,
          daysRemaining,
          targetDateFormatted,
          notes: data.notes,
          whatsAppUrl: waUrl,
          prefilledMessage: message,
          suggestions,
        });
      }
    }

    // Sort by soonest first
    rows.sort((a, b) => a.daysRemaining - b.daysRemaining);

    res.json({ success: true, count: rows.length, reminders: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Server error retrieving upcoming reminders', code: 'SERVER_ERROR' });
  }
});

// Authenticated customer loyalty profile
app.get('/api/loyalty/profile', requireAuth, async (req, res) => {
    try {
        const uid = (req as any).user.uid;
        if (!db) {
          return res.json({
            loyaltyPoints: 0,
            transactions: [],
            activeRewards: []
          });
        }

        const userDoc = await db.collection("users").doc(uid).get();
        const loyaltyPoints = userDoc.exists ? (userDoc.data()?.loyaltyPoints || 0) : 0;

        const txSnap = await db.collection("users").doc(uid).collection("loyaltyTransactions").orderBy("createdAt", "desc").limit(10).get();
        const transactions = txSnap.docs.map((d: any) => d.data());

        const arSnap = await db.collection("users").doc(uid).collection("activeRewards").where("status", "==", "ACTIVE").get();
        const activeRewards = arSnap.docs.map((d: any) => ({ ...d.data(), id: d.id }))
          .filter((reward: any) => Number.isFinite(reward.expiresAt) && reward.expiresAt > Date.now());

        res.set('Cache-Control', 'no-store').json({
            loyaltyPoints,
            transactions,
            activeRewards
        });
    } catch(err: any) {
        res.status(500).json({ error: err.message, code: 'SERVER_ERROR' });
    }
});

app.get('/api/loyalty/rewards', (req, res) => {
    res.json(REWARDS);
});

// Authenticated customer loyalty redeem
app.post('/api/loyalty/redeem', requireAuth, async (req, res) => {
    try {
        const result = await redeemPatronReward({ db, uid: (req as any).user.uid,
          rewardId: req.body?.rewardId, requestId: req.body?.requestId });
        res.set('Cache-Control', 'no-store').json(result);
    } catch(err: any) {
        res.status(err.code === 'PERSISTENCE_UNAVAILABLE' ? 503 : 400)
          .json({ error: err.code ? err.message : 'Reward redemption is temporarily unavailable.', code: err.code || 'REDEEM_FAILED' });
    }
});

// Authenticated guest order claim
app.post('/api/orders/claim', requireAuth, async (req, res) => {
  try {
    const uid = (req as any).user.uid;
    const { orderId, claimToken } = req.body;
    if (!orderId || !claimToken) {
      return res.status(400).json({ error: 'Missing required claim parameters.', code: 'MISSING_PARAMS' });
    }
    if (!db) {
      return res.status(503).json({ error: 'Durable order database is currently unavailable.', code: 'PERSISTENCE_UNAVAILABLE' });
    }

    const result = await claimGuestOrder({
      db,
      uid,
      orderId,
      claimToken,
    });

    res.json({
      success: true,
      message: result.message,
      order: sanitizeOrderForCustomer(result.order),
    });
  } catch (error: any) {
    if (error.name === 'ValidationError') {
      const statusCode = error.code === 'INVALID_CLAIM_TOKEN' ? 403 : error.code === 'ORDER_NOT_FOUND' ? 404 : 400;
      return res.status(statusCode).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: error.message || 'Server error claiming order.', code: 'SERVER_ERROR' });
  }
});

// Newsletter Subscription API
app.post('/api/newsletter/subscribe', async (req, res) => {
  try {
    const { contact, email, phone, consent } = req.body;
    const target = (email || phone || contact || '').trim();

    if (!target) {
      return res.status(400).json({
        error: 'Please provide a valid email address or Pakistani mobile number.',
        code: 'MISSING_CONTACT'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(\+92|0)?3[0-9]{9}$/;

    const isEmail = emailRegex.test(target);
    const isPhone = phoneRegex.test(target.replace(/[\s-]/g, ''));

    if (!isEmail && !isPhone) {
      return res.status(400).json({
        error: 'Please provide a valid email format (e.g. patron@domain.com) or Pakistan phone number (03XX-XXXXXXX).',
        code: 'INVALID_FORMAT'
      });
    }

    const normalized = isEmail ? target.toLowerCase() : target.replace(/[\s-]/g, '');

    if (!db) return res.status(503).json({ error: 'Newsletter is temporarily unavailable.', code: 'PERSISTENCE_UNAVAILABLE' });
    {
      try {
        const subDoc = db.collection('subscribers').doc(Buffer.from(normalized).toString('base64url'));
        await subDoc.set(sanitizeFirestoreData({
          contact: normalized,
          type: isEmail ? 'email' : 'phone',
          consent: Boolean(consent),
          createdAt: new Date().toISOString(),
          status: 'ACTIVE',
          tags: ['harvest-alerts', 'seasonal-reserves']
        }), { merge: true });
      } catch (dbErr) {
        console.warn('Firestore subscription failed:', dbErr);
        return res.status(503).json({ error: 'Newsletter is temporarily unavailable.', code: 'PERSISTENCE_UNAVAILABLE' });
      }
    }

    res.json({
      success: true,
      message: 'Welcome to the AllBarka Private Reserve list. You will receive seasonal harvest drop alerts, private previews, and boutique reserve arrivals.',
      contact: normalized,
      type: isEmail ? 'email' : 'phone'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Subscription failed.', code: 'SERVER_ERROR' });
  }
});


// 3. API: Private n8n/Groq concierge; no simulated assistant responses.
app.use(createAiChatRouter({
  getDb: () => db,
  authenticateOptionalUser,
  patronChatLimiter,
  onReply: () => demandBuffer.record('ai_chat', null),
}));

// Vite Middleware & Static Asset pipeline integration
async function startServer() {
  let closeDevelopmentServer: (() => Promise<void>) | undefined;
  // API failures must never fall through to the SPA document.
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' }));
  if (process.env.NODE_ENV !== 'production') {
    console.time('[dev] Vite middleware');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom'
    });
    closeDevelopmentServer = () => vite.close();
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      // Missing media/modules must retain a real 404 instead of an HTML SPA
      // response; Vite has already handled assets that exist.
      if (req.path.startsWith('/assets/') || path.extname(req.path)) {
        return res.status(404).type('text/plain').send('Asset not found');
      }
      try {
        const template = readFileSync(path.resolve('index.html'), 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        // Helmet's nonce disables unsafe-inline in modern browsers. Vite's
        // refresh preamble needs that same request nonce, just like our scripts.
        res.type('html').send(html.replace(/<script\b/g, () => `<script nonce="${res.locals.cspNonce}"`));
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        next(error);
      }
    });
    console.timeEnd('[dev] Vite middleware');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    const publicOrigin = new URL(process.env.APP_URL || (process.env.RAILWAY_PUBLIC_DOMAIN
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${PORT}`)).origin;
    const html = readFileSync(path.join(distPath, 'index.html'), 'utf8')
      .replaceAll('https://allbarka.com', publicOrigin)
      .replaceAll('content="/images/generated/og-image.jpg"', `content="${publicOrigin}/images/generated/og-image.jpg"`);
    const pageCatalog = async () => {
      try {
        const snap = await loadAuthoritativeCatalog(db);
        return mergeAuthoritativeCatalog(PRODUCTS, snap.products);
      }
      catch { return PRODUCTS.map(unavailableProduct); }
    };
    const pageContent=async()=>{try{return publicStorefrontContent((await readStorefrontContent(db)).live);}catch{return undefined;}};
    const pageTaxonomy=async()=>{try{return (await readCatalogConfiguration(db)).taxonomy.filter(x=>x.visible);}catch{return [];}};
    app.get('/robots.txt', (_req, res) => res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /checkout\nDisallow: /cart\nDisallow: /success\nDisallow: /admin\nDisallow: /staff\nSitemap: ${publicOrigin}/sitemap.xml\n`
    ));
    app.get('/sitemap.xml', async (_req, res) => {
      const products = await pageCatalog();
      const publishedContent=await pageContent();
      const routes = [...new Set([
        ...(publishedContent?contentJournal(publishedContent,'en').map(x=>`/journal/${x.slug}`):[]),
        ...(await pageTaxonomy()).filter(x=>x.type!=='occasion').map(x=>`/shop/${x.id}`),
        '/', '/shop', '/gifting', '/wholesale', '/occasions', '/packaging', '/journal', '/faq', '/story', '/contact',
        '/policies', '/policies/shipping', '/policies/refund', '/policies/privacy', '/policies/terms', '/policies/cookies',
        ...products.filter(product => product.active !== false).map(product => `/product/${encodeURIComponent(product.id)}`),
      ])];
      res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(route => `<url><loc>${publicOrigin}${route}</loc></url>`).join('')}</urlset>`);
    });
    app.get('/index.html', async (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.type('html').send(renderRouteDocument(html, routeMetadata('/', publicOrigin, await pageCatalog()), publicOrigin, res.locals.cspNonce));
    });
    app.use(express.static(distPath, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.endsWith('sw.js')) {
          res.setHeader('Service-Worker-Allowed', '/');
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else if (filePath.endsWith('.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=86400');
        } else {
          res.setHeader('Cache-Control', filePath.startsWith(path.join(distPath, 'assets') + path.sep)
            ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
        }
      },
    }));
    // Assets that do not exist on disk must immediately return 404, never falling through to SPA index.html
    app.use('/assets', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.get('*', async (req, res) => {
      if (req.path.startsWith('/assets/') || path.extname(req.path)) {
        return res.status(404).type('text/plain').send('Not found');
      }
      const metadata = routeMetadata(req.path, publicOrigin, await pageCatalog(), await pageTaxonomy(),await pageContent());
      if (metadata.noindex || isPreview) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.status(metadata.status).type('html').send(renderRouteDocument(html, metadata, publicOrigin, res.locals.cspNonce));
    });
  }

  const worker = startOrderOutboxWorker({ getDb: () => db, logger: (message, metadata) => {
    const line = `[Order outbox] ${message} ${JSON.stringify(metadata || {})}`;
    if (message === 'ORDER_OUTBOX_WORKER_ERROR') console.error(line);
    else console.info(line);
  } });
  orderOutboxWorker = worker;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AllBarka Fullstack Server] booting success, running on port ${PORT}`);
  });
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    const timer = setTimeout(() => process.exit(1), 40000);
    timer.unref();
    await worker.stop();
    await demandBuffer.flush().catch(() => 0);
    await closeDevelopmentServer?.();
    server.close(() => { clearTimeout(timer); process.exitCode = 0; });
    server.closeIdleConnections();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((error) => {
  console.error('[AllBarka] startup failed:', error.message);
  process.exitCode = 1;
});
