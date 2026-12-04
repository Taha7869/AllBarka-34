import fs from 'node:fs';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getSecurityRules } from 'firebase-admin/security-rules';
import { hasAdminClaim } from '../src/lib/adminOperations';

// READ-ONLY access audit for the owner's PC. It never writes, deletes or changes anything.
//   npx tsx --env-file=.env scripts/audit-firebase-access.ts --project=allbarka-live
// Prints: every account with custom claims (admin/staff), staff order-readers, the last staff-access
// changes, whether the LIVE Firestore rules equal firestore.rules in this repo, the live Storage rules,
// and which paid add-ons are switched on. No keys, tokens or customer data are printed.
const args = process.argv.slice(2);
const projectId = args.find(arg => arg.startsWith('--project='))?.slice(10);
const normalise = (text: string) => text.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();

async function main() {
  if (!projectId) throw new Error('EXPLICIT_PROJECT_REQUIRED');
  const credential = process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
    ? cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(), privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') })
    : applicationDefault();
  const app = initializeApp({ projectId, credential });
  const auth = getAuth(app);
  const db = getFirestore(app, process.env.FIRESTORE_DATABASE_ID || '(default)');

  // 1. Accounts with any custom claim
  let total = 0;
  const privileged: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;
  do {
    const page = await auth.listUsers(1000, pageToken);
    total += page.users.length;
    for (const user of page.users) {
      if (user.customClaims && Object.keys(user.customClaims).length) {
        privileged.push({
          email: user.email || '(no email)', uid: user.uid, admin: hasAdminClaim(user.customClaims),
          claims: Object.keys(user.customClaims).join(','), disabled: user.disabled,
          providers: user.providerData.map(p => p.providerId).join(','),
          created: user.metadata.creationTime, lastSignIn: user.metadata.lastSignInTime,
        });
      }
    }
    pageToken = page.pageToken;
  } while (pageToken);
  console.log(`\n== 1. Accounts: ${total} total, ${privileged.length} with special claims`);
  console.table(privileged);

  // 2. Staff order-readers and recent staff access changes
  const staff = await db.collection('staffAccess').get();
  console.log(`\n== 2. Staff order-readers (staffAccess): ${staff.size}`);
  console.table(staff.docs.map(doc => ({ uid: doc.id, enabled: doc.get('enabled'), role: doc.get('role'), updatedAt: doc.get('updatedAt') })));
  const audits = await db.collection('staffAccessAudits').orderBy('updatedAt', 'desc').limit(10).get().catch(() => null);
  if (audits) console.table(audits.docs.map(doc => ({ action: doc.get('action'), targetUid: doc.get('targetUid'), by: doc.get('actorUid'), at: doc.get('updatedAt') })));

  // 3. Live security rules vs this repo
  const rules = getSecurityRules(app);
  const liveFirestore = await rules.getFirestoreRuleset().catch((error: any) => {
    console.log(`\n== 3. Firestore rules: could not read (${error?.code || error?.message}). Check them in the Firebase console instead.`);
    return null;
  });
  if (liveFirestore) {
  const liveText = liveFirestore.source.map(file => file.content).join('\n');
  const repoText = fs.readFileSync('firestore.rules', 'utf8');
  const same = normalise(liveText) === normalise(repoText);
  console.log(`\n== 3. Firestore rules: live ruleset ${liveFirestore.name} created ${liveFirestore.createTime}`);
  console.log(same ? 'MATCHES firestore.rules in this repo (good).' : 'DIFFERENT from firestore.rules in this repo. Send this section to Claude.');
  if (!same) {
    const live = normalise(liveText).split('\n');
    const repo = new Set(normalise(repoText).split('\n'));
    console.log('Lines live has that the repo does not (first 40):');
    live.filter(line => !repo.has(line)).slice(0, 40).forEach(line => console.log('  + ' + line));
  }
  // Public READ of content/** is intended; only flag rules that let anyone WRITE.
  if (/allow\s+(?:[a-z, ]*\b)?(write|create|update|delete)\b[a-z, ]*:\s*if\s+true/i.test(liveText)) console.log('WARNING: live Firestore rules let anyone WRITE somewhere (if true).');
  }
  const bucket = process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET;
  if (bucket) {
    try {
      const storage = await rules.getStorageRuleset(bucket);
      const text = storage.source.map(file => file.content).join('\n');
      console.log(`\n== 3b. Storage rules for ${bucket} (created ${storage.createTime}):\n${text}`);
      if (/allow\s+(write|read,\s*write)\s*:\s*if\s+true/i.test(text)) console.log('WARNING: anyone can upload to Storage.');
    } catch (error: any) { console.log(`\n== 3b. Storage rules: could not read (${error?.code || error?.message})`); }
  }

  // 4. Paid add-ons that are switched on
  const addons = await db.collection('catalogSettings').doc('addons').get();
  const list = (addons.get('addons') as Array<any>) || [];
  console.log(`\n== 4. Add-ons saved: ${list.length}; switched ON: ${list.filter(a => a?.active).map(a => `${a.id} (Rs ${a.price})`).join(', ') || 'none'}`);
  console.log('\nREAD-ONLY audit finished. Nothing was changed.');
}
main().catch(error => { console.error(`AUDIT_FAILED: ${error?.message || 'unknown'} (nothing was changed)`); process.exitCode = 1; });
