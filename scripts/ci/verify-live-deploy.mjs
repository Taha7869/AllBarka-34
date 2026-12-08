// Deploy guardrail, run by the live-deploy job in .github/workflows/offline-verification.yml after the gate.
//   node scripts/ci/verify-live-deploy.mjs <commit-sha> <ci-conclusion> [base-url]
// CI passed: wait (up to WAIT_MINUTES) until allbarka.com reports this commit in /api/health, then
//   smoke-test the pages and APIs a customer needs. Fails if the deploy never lands or a check fails.
// CI failed: if this commit nevertheless goes live (Railway "Wait for CI" off), fail loudly so the
//   owner gets GitHub's failure email; otherwise pass (nothing broken reached customers).
// Read-only: only GET requests, no credentials.
const [sha, conclusion = 'success', base = 'https://allbarka.com'] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/i.test(sha || '')) { console.error('usage: verify-live-deploy.mjs <40-char sha> <conclusion> [base-url]'); process.exit(2); }
const waitMinutes = Number(process.env.WAIT_MINUTES || (conclusion === 'success' ? 20 : 12));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function get(path, { json = false } = {}) {
  const started = Date.now();
  const response = await fetch(base + path, { headers: { 'User-Agent': 'AllBarka-deploy-verify', Accept: json ? 'application/json' : 'text/html,*/*' }, signal: AbortSignal.timeout(20000) });
  const body = json ? await response.json().catch(() => null) : await response.text();
  return { status: response.status, body, ms: Date.now() - started };
}

async function liveCommit() {
  try { const health = await get(`/api/health?verify=${Date.now()}`, { json: true }); return health.status === 200 ? health.body?.build?.commit || null : null; }
  catch { return null; }
}

let live = null;
const deadline = Date.now() + waitMinutes * 60_000;
while (Date.now() < deadline) {
  live = await liveCommit();
  if (process.env.VERIFY_ANY_COMMIT === '1' && live !== undefined) live = sha; // local dry run only
  if (live === sha) break;
  console.log(`live commit ${live ? live.slice(0, 7) : 'unknown'}; waiting for ${sha.slice(0, 7)}...`);
  await sleep(30_000);
}

if (conclusion !== 'success') {
  if (live === sha) {
    console.error(`::error::Commit ${sha.slice(0, 7)} FAILED CI but is LIVE on ${base}. Turn on Railway "Wait for CI" and roll back or fix now.`);
    process.exit(1);
  }
  console.log(`CI ${conclusion}; commit ${sha.slice(0, 7)} did not go live (live: ${live ? live.slice(0, 7) : 'unknown'}). Nothing to roll back.`);
  process.exit(0);
}
if (live !== sha) {
  console.error(`::error::CI passed but ${base} still serves ${live ? live.slice(0, 7) : 'an unknown build'} after ${waitMinutes} min. Check the Railway deploy.`);
  process.exit(1);
}

const failures = [];
const check = async (label, path, test, options) => {
  try {
    const result = await get(path, options);
    const problem = result.status !== 200 ? `HTTP ${result.status}` : test(result.body);
    console.log(`${problem ? 'FAIL' : 'ok  '} ${label.padEnd(22)} ${String(result.ms).padStart(5)} ms${problem ? '  ' + problem : ''}`);
    if (problem) failures.push(`${label}: ${problem}`);
    return result;
  } catch (error) {
    console.log(`FAIL ${label.padEnd(22)} ${error.name}`); failures.push(`${label}: ${error.name}`); return null;
  }
};
const home = await check('home page', '/', body => body.includes('id="root"') ? '' : 'no app root');
await check('shop page', '/shop', body => body.includes('id="root"') ? '' : 'no app root');
await check('product page', '/product/medjool-dates', body => body.includes('id="root"') ? '' : 'no app root');
await check('public catalogue', '/api/catalog', body => Array.isArray(body?.products) && body.products.length > 0 ? '' : 'no products', { json: true });
await check('storefront content', '/api/storefront-content', body => body && typeof body === 'object' ? '' : 'not JSON', { json: true });
for (const asset of (home?.body?.match(/\/assets\/[^"']+\.(?:js|css)/g) || []).slice(0, 6)) {
  await check(`asset ${asset.split('/').pop().slice(0, 14)}`, asset, () => '');
}
if (failures.length) { console.error('::error::Live smoke check failed: ' + failures.join('; ')); process.exit(1); }
console.log(`Live deploy verified: ${base} serves ${sha.slice(0, 7)} and the smoke checks passed.`);
