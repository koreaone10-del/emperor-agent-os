import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;

import {
  safePublicHttps, pkceChallenge, encryptVaultToken, decryptVaultToken, detectExternalAction
} from '../src/swarm-core.js';

test('SSRF sandbox blocks private, local, credentialed, and non-HTTPS URLs', () => {
  assert.equal(safePublicHttps('http://example.com'), null);
  assert.equal(safePublicHttps('https://localhost/admin'), null);
  assert.equal(safePublicHttps('https://127.0.0.1/secret'), null);
  assert.equal(safePublicHttps('https://169.254.169.254/latest/meta-data'), null);
  assert.equal(safePublicHttps('https://10.0.0.1/internal'), null);
  assert.equal(safePublicHttps('https://192.168.1.1/router'), null);
  assert.equal(safePublicHttps('https://[::1]/loop'), null);
  assert.equal(safePublicHttps('https://user:pass@example.com'), null);
  const ok = safePublicHttps('https://example.com/docs');
  assert.ok(ok && ok.hostname === 'example.com');
});

test('PKCE S256 challenge produces deterministic URL-safe base64 hash', async () => {
  const c1 = await pkceChallenge('emperor-test-verifier-1234567890');
  const c2 = await pkceChallenge('emperor-test-verifier-1234567890');
  assert.equal(c1, c2);
  assert.ok(/^[A-Za-z0-9_-]{43}$/.test(c1));
});

test('AES-256-GCM vault encrypts and decrypts tokens and rejects wrong seed', async () => {
  const enc = await encryptVaultToken('seed-user-1', 'secret-oauth-tok-999');
  assert.ok(!enc.includes('secret-oauth-tok-999'));
  const dec = await decryptVaultToken('seed-user-1', enc);
  assert.equal(dec, 'secret-oauth-tok-999');
  const wrong = await decryptVaultToken('seed-user-2', enc);
  assert.equal(wrong, null);
});

test('external social action detector catches Arabic and English publish/send intents', () => {
  assert.deepEqual(detectExternalAction('انشر هذا المنشور على تويتر'), { provider: 'x', actionType: 'share_social' });
  assert.deepEqual(detectExternalAction('أرسل الرسالة على واتساب'), { provider: 'whatsapp', actionType: 'share_social' });
  assert.deepEqual(detectExternalAction('share this update on telegram'), { provider: 'telegram', actionType: 'share_social' });
  assert.equal(detectExternalAction('اشرح لي الذكاء الاصطناعي'), null);
});
