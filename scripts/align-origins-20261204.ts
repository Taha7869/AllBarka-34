import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { hasAdminClaim } from '../src/lib/adminOperations';
import { ORIGIN_ALIGNMENT_IDS, SAFE_ORIGIN, planOriginAlignment } from '../src/lib/originAlignment20261204';

// Owner's PC only. Default is a read-only dry run that prints the exact count; nothing else is changed.
//   npx tsx scripts/align-origins-20261204.ts --dry-run --project=allbarka-live --database="(default)"
//   npx tsx scripts/align-origins-20261204.ts --execute --project=allbarka-live --database="(default)" --confirm-project=allbarka-live --actor-uid=<owner admin uid>
const args = process.argv.slice(2);
const execute = args.includes('--execute');
const dryRun = args.includes('--dry-run');
const value = (name: string) => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

async function main() {
  if (execute === dryRun) throw new Error('CHOOSE_EXACTLY_ONE_OF_DRY_RUN_OR_EXECUTE');
  const projectId = value('project');
  const databaseId = value('database');
  if (!projectId || !databaseId) throw new Error('EXPLICIT_PROJECT_AND_DATABASE_REQUIRED');
  if (execute && value('confirm-project') !== projectId) throw new Error('TARGET_PROJECT_CONFIRMATION_REQUIRED');
  const credential = process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
    ? cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(), privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') })
    : applicationDefault();
  const app = initializeApp({ projectId, credential });
  const db = getFirestore(app, databaseId);
  const actorUid = value('actor-uid');
  if (execute) {
    if (!actorUid) throw new Error('CURRENT_ADMIN_UID_REQUIRED');
    const account = await getAuth(app).getUser(actorUid);
    if (account.disabled || !hasAdminClaim(account.customClaims)) throw new Error('CURRENT_ADMIN_AUTHORITY_REQUIRED');
  }
  const refs = ORIGIN_ALIGNMENT_IDS.map(id => db.collection('products').doc(id));
  const snaps = await db.getAll(...refs);
  const live = new Map(snaps.map(snap => [snap.id, snap.exists ? snap.data() : undefined]));
  const plan = planOriginAlignment(live);
  console.log(JSON.stringify({ mode: execute ? 'execute' : 'dry-run', projectId, databaseId, ...plan }, null, 2));
  if (!execute || plan.toUpdate === 0) return;
  const batch = db.batch();
  for (const change of plan.changes) batch.update(db.collection('products').doc(change.id), { ...SAFE_ORIGIN, originAlignedAt: Date.now(), originAlignedBy: actorUid });
  await batch.commit();
  console.log(`ORIGINS_ALIGNED: ${plan.toUpdate} product docs updated (origin fields only).`);
}
main().catch(error => { console.error(`ORIGIN_ALIGNMENT_FAILED: ${error?.message || 'unknown'}; nothing was written unless ORIGINS_ALIGNED was printed.`); process.exitCode = 1; });
