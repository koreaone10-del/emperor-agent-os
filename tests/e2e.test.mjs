import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
import worker from '../src/worker.js';

function createMockD1() {
  const tables = {
    user_sessions: new Map(),
    user_memory: new Map(),
    user_tasks: new Map(),
    user_accounts: new Map(),
    referrals: new Map(),
  };
  return {
    async batch(stmts) {
      for (const st of stmts) if (st && st.run) await st.run();
      return [];
    },
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async run() {
          if (sql.includes('INSERT INTO user_sessions')) {
            const [id, uid, title, messages, updated_at] = args;
            tables.user_sessions.set(id, { id, uid, title, messages, updated_at });
          } else if (sql.includes('DELETE FROM user_sessions')) {
            const [id, uid] = args;
            if (tables.user_sessions.get(id)?.uid === uid) tables.user_sessions.delete(id);
          } else if (sql.includes('INSERT OR IGNORE INTO user_accounts')) {
            const [uid, ref_code, tokens_balance, invites_count, updated_at] = args;
            if (!tables.user_accounts.has(uid)) {
              tables.user_accounts.set(uid, { uid, ref_code, tokens_balance, invites_count, updated_at, email: '', name: '', picture: '' });
            }
          } else if (sql.includes('INSERT INTO referrals')) {
            const [invitee_uid, inviter_uid, reward_tokens, created_at] = args;
            tables.referrals.set(invitee_uid, { invitee_uid, inviter_uid, reward_tokens, created_at });
          } else if (sql.includes('UPDATE user_accounts SET tokens_balance=tokens_balance+?,invites_count=invites_count+1')) {
            const [reward, updated_at, uid] = args;
            const acc = tables.user_accounts.get(uid);
            if (acc) { acc.tokens_balance += reward; acc.invites_count += 1; acc.updated_at = updated_at; }
          } else if (sql.includes('UPDATE user_accounts SET referred_by=?')) {
            const [inviter, reward, updated_at, uid] = args;
            const acc = tables.user_accounts.get(uid);
            if (acc) { acc.referred_by = inviter; acc.tokens_balance += reward; acc.updated_at = updated_at; }
          }
          return { success: true };
        },
        async all() {
          if (sql.includes('FROM user_sessions')) {
            const uid = args[0];
            return { results: [...tables.user_sessions.values()].filter(r => r.uid === uid) };
          }
          return { results: [] };
        },
        async first() {
          if (sql.includes('FROM user_accounts WHERE uid=?')) return tables.user_accounts.get(args[0]) || null;
          if (sql.includes('FROM user_accounts WHERE ref_code=?')) {
            return [...tables.user_accounts.values()].find(a => a.ref_code === args[0]) || null;
          }
          if (sql.includes('FROM referrals WHERE invitee_uid=?')) return tables.referrals.get(args[0]) || null;
          return null;
        },
      };
      return stmt;
    },
  };
}

function createMockAI(customHandler) {
  return {
    async run(model, input) {
      if (customHandler) return customHandler(model, input);
      if (model.includes('flux')) return { image: 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' };
      return { response: 'Algerian military jet flying over Paris at sunset, realistic photography' };
    },
  };
}

test('e2e v10: "مرحبا" replies instantly in ARABIC even when UI lang is French, without leaking internal tools', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'مرحبا', mode: 'swarm', lang: 'fr', history: [] }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'instant');
  assert.ok(/[\u0600-\u06FF]/.test(d.answer), 'Must reply in Arabic');
  assert.ok(!/FLUX|Pollinations|Agent Browser|Bonjour/i.test(d.answer), 'Must not reply in French or leak internal tools');
});

test('e2e v10: /api/agent generates BOTH FLUX.1 and Pollinations images for Arabic ad prompt', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'إعلان صورة لطائرة عسكرية جزائرية تحلق فوق مدينة باريس',
      mode: 'swarm',
      lang: 'fr',
      history: [],
    }),
  }), env, { waitUntil() {} });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.images.length, 2);
  assert.ok(data.images[0].url.startsWith('data:image/jpeg;base64,'));
  assert.ok(data.images[1].url.includes('nologo=true'));
});

test('e2e v10: Referral system credits +1B (1,000,000,000) tokens per verified invite and blocks duplicates', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const r1 = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/me'), env, { waitUntil() {} });
  const inviterCookie = r1.headers.get('set-cookie').split(';')[0];
  const inviter = await r1.json();
  assert.equal(inviter.tokensBalance, 1000000000);
  assert.ok(inviter.inviteUrl.includes('?ref=' + inviter.refCode));

  // New friend claims referral
  const rClaim = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/referral/claim', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refCode: inviter.refCode }),
  }), env, { waitUntil() {} });
  const friendCookie = rClaim.headers.get('set-cookie').split(';')[0];
  const claimData = await rClaim.json();
  assert.equal(claimData.ok, true);
  assert.equal(claimData.rewardTokens, 1000000000);

  // Inviter now has 2B tokens and 1 invite
  const r1After = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/me', {
    headers: { cookie: inviterCookie },
  }), env, { waitUntil() {} });
  const inviterAfter = await r1After.json();
  assert.equal(inviterAfter.tokensBalance, 2000000000);
  assert.equal(inviterAfter.invitesCount, 1);

  // Duplicate claim by same friend is rejected
  const rDup = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/referral/claim', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: friendCookie },
    body: JSON.stringify({ refCode: inviter.refCode }),
  }), env, { waitUntil() {} });
  const dupData = await rDup.json();
  assert.equal(dupData.ok, false);
  assert.equal(dupData.reason, 'already_claimed');
});

test('e2e v10: /api/sessions saves, lists, and deletes user chat sessions', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const saveRes = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 'chat_1', title: 'جلسة 1', messages: [{ role: 'user', content: 'مرحبا' }] }),
  }), env, { waitUntil() {} });
  const cookie = saveRes.headers.get('set-cookie').split(';')[0];
  const listRes = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions', { headers: { cookie } }), env, { waitUntil() {} });
  assert.equal((await listRes.json()).items.length, 1);
  await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions?id=chat_1', { method: 'DELETE', headers: { cookie } }), env, { waitUntil() {} });
  const afterRes = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions', { headers: { cookie } }), env, { waitUntil() {} });
  assert.equal((await afterRes.json()).items.length, 0);
});

test('e2e v10: /api/health returns v10-agent with freeOnly and version 5', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const d = await (await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/health'), env, { waitUntil() {} })).json();
  assert.equal(d.ok, true);
  assert.equal(d.release, 'v10-agent');
  assert.equal(d.version, 5);
  assert.equal(d.freeOnly, true);
});

test('e2e v10: /api/browser/act returns structured DOM action with CORS headers', async () => {
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async () => ({
      response: JSON.stringify({ action: 'type', elementId: 2, value: 'Emperor OS', reason: 'الكتابة في خانة البحث' }),
    })),
  };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/act', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      goal: 'ابحث عن Emperor OS في يوتيوب',
      url: 'https://www.youtube.com/',
      title: 'YouTube',
      elements: [{ id: 1, tag: 'button', type: 'button', text: 'Home' }, { id: 2, tag: 'input', type: 'text', text: 'Search' }],
      steps: [],
      lang: 'ar',
    }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.equal(d.ok, true);
  assert.equal(d.action, 'type');
  assert.equal(d.elementId, 2);
  assert.equal(d.value, 'Emperor OS');
});

test('e2e v10: /api/browser/act hard safety gate forces ask_user on password inputs', async () => {
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async () => ({
      response: JSON.stringify({ action: 'type', elementId: 5, value: 'secret123', reason: 'إدخال كلمة المرور' }),
    })),
  };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/act', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      goal: 'سجل الدخول لحسابي',
      url: 'https://github.com/login',
      title: 'Sign in',
      elements: [{ id: 5, tag: 'input', type: 'password', text: 'Password' }],
      steps: [],
      lang: 'ar',
    }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.ok, true);
  assert.equal(d.action, 'ask_user');
  assert.equal(d.elementId, 5);
  assert.equal(d.value, null);
});
