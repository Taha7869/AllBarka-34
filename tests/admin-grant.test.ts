import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeAdminClaims, normaliseAdminEmail } from '../src/lib/adminGrant';
import { hasAdminClaim } from '../src/lib/adminOperations';

test('admin grant keeps existing claims and passes the server admin check', () => {
  const merged = mergeAdminClaims({ staff: true, tier: 'gold' });
  assert.deepEqual(merged, { staff: true, tier: 'gold', admin: true, role: 'admin' });
  assert.equal(hasAdminClaim(merged), true);
  assert.equal(hasAdminClaim(mergeAdminClaims(undefined)), true);
});

test('admin grant needs a real-looking email', () => {
  assert.equal(normaliseAdminEmail('  AllBarkaPakistan@Gmail.com '), 'allbarkapakistan@gmail.com');
  assert.throws(() => normaliseAdminEmail('allbarkapakistan@gmail'), /VALID_EMAIL_REQUIRED/);
  assert.throws(() => normaliseAdminEmail(''), /VALID_EMAIL_REQUIRED/);
});
