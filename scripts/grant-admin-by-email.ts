import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { hasAdminClaim } from '../src/lib/adminOperations';
import { mergeAdminClaims, normaliseAdminEmail } from '../src/lib/adminGrant';

// Owner's PC only. Gives website Admin-panel access to an account that has signed in to allbarka.com once.
//   npx tsx --env-file=.env scripts/grant-admin-by-email.ts --email=name@gmail.com --project=allbarka-live            (check only)
//   npx tsx --env-file=.env scripts/grant-admin-by-email.ts --email=name@gmail.com --project=allbarka-live --execute --confirm-project=allbarka-live
const args = process.argv.slice(2);
const value = (name: string) => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const execute = args.includes('--execute');

async function main() {
  const email = normaliseAdminEmail(value('email'));
  const projectId = value('project');
  if (!projectId) throw new Error('EXPLICIT_PROJECT_REQUIRED');
  if (execute && value('confirm-project') !== projectId) throw new Error('TARGET_PROJECT_CONFIRMATION_REQUIRED');
  const credential = process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
    ? cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(), privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') })
    : applicationDefault();
  const auth = getAuth(initializeApp({ projectId, credential }));
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    throw new Error(`NO_ACCOUNT_FOR_${email}: sign in once on allbarka.com with this email, then run again`);
  }
  const alreadyAdmin = hasAdminClaim(user.customClaims);
  console.log(JSON.stringify({ mode: execute ? 'execute' : 'check', projectId, email, uid: user.uid, disabled: user.disabled, alreadyAdmin }, null, 2));
  if (user.disabled) throw new Error('ACCOUNT_DISABLED');
  if (!execute || alreadyAdmin) {
    if (!execute) console.log('Check only. Add --execute --confirm-project=<project> to grant admin.');
    return;
  }
  await auth.setCustomUserClaims(user.uid, mergeAdminClaims(user.customClaims));
  console.log(`ADMIN_GRANTED: ${email} (${user.uid}). They must sign out and sign in again on allbarka.com.`);
}
main().catch(error => { console.error(`ADMIN_GRANT_FAILED: ${error?.message || 'unknown'}`); process.exitCode = 1; });
