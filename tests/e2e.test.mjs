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
  assert.ok(data.images[1].url.startsWith('data:image/jpeg;base64,'));
  assert.ok(!data.images.some(im => String(im.url).includes('pollinations')), 'No Pollinations watermarked URLs');
  assert.equal(data.images[0].engine, undefined, 'No model names exposed under images');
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

test('e2e v16: /api/health returns v16-pro with freeOnly and version 5', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const d = await (await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/health'), env, { waitUntil() {} })).json();
  assert.equal(d.ok, true);
  assert.equal(d.release, 'v16-pro');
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

function createMockBrowser() {
  const calls = [];
  const makeSocket = () => {
    const listeners = { message: [], close: [] };
    return {
      accept() {},
      addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
      removeEventListener(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
      close() {},
      send(raw) {
        const msg = JSON.parse(raw);
        calls.push({ method: msg.method, params: msg.params });
        let result = {};
        if (msg.method === 'Page.captureScreenshot') result = { data: 'FAKEJPEGDATA' };
        else if (msg.method === 'Runtime.evaluate') {
          if (String(msg.params?.expression || '').includes('querySelectorAll')) {
            result = { result: { value: JSON.stringify([{ id: 1, tag: 'input', type: 'text', text: 'Search', x: 300, y: 100 }]) } };
          } else {
            result = { result: { value: JSON.stringify({ url: 'https://www.youtube.com/', title: 'YouTube' }) } };
          }
        }
        queueMicrotask(() => {
          for (const fn of [...listeners.message]) fn({ data: JSON.stringify({ id: msg.id, result }) });
        });
      },
    };
  };
  return {
    calls,
    closed: [],
    async acquire() {
      return { sessionId: 'sess_123', targets: [{ id: 'tgt_1', type: 'page', url: 'about:blank' }] };
    },
    async connectSession() {
      return { webSocket: { async fetch() { return { webSocket: makeSocket() }; } } };
    },
    async getLiveView() {
      return { devtoolsFrontendUrl: 'https://live.browser.run/ui/view?mode=tab&wss=mock' };
    },
    async closeSession(id) {
      this.closed.push(id);
      return 'closed';
    },
  };
}

test('e2e v11: /api/browser/session, /api/browser/cdp (click+ai_step), and /api/browser/close work end-to-end', async () => {
  const mockBrowser = createMockBrowser();
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async () => ({
      response: JSON.stringify({ action: 'type', elementId: 1, value: 'Emperor OS', reason: 'الكتابة في مربع البحث' }),
    })),
    BROWSER: mockBrowser,
  };

  // 1. Start Cloud Chrome session
  const rStart = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: 'https://www.youtube.com' }),
  }), env, { waitUntil() {} });
  const dStart = await rStart.json();
  assert.equal(rStart.status, 200);
  assert.equal(dStart.ok, true);
  assert.equal(dStart.engine, 'cloudflare-chrome');
  assert.equal(dStart.sessionId, 'sess_123');
  assert.ok(dStart.frame.startsWith('data:image/jpeg;base64,'));
  assert.ok(dStart.liveViewUrl.includes('live.browser.run'));

  // 2. Interactive click inside UI
  const rClick = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/cdp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 'sess_123', targetId: 'tgt_1', action: 'click', x: 250, y: 120 }),
  }), env, { waitUntil() {} });
  const dClick = await rClick.json();
  assert.equal(rClick.status, 200);
  assert.equal(dClick.ok, true);
  assert.ok(mockBrowser.calls.some(c => c.method === 'Input.dispatchMouseEvent' && c.params.x === 250 && c.params.y === 120));

  // 3. Autonomous AI Step inside Cloud Chrome
  const rAi = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/cdp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 'sess_123', targetId: 'tgt_1', action: 'ai_step', goal: 'ابحث عن Emperor OS', lang: 'ar' }),
  }), env, { waitUntil() {} });
  const dAi = await rAi.json();
  assert.equal(rAi.status, 200);
  assert.equal(dAi.ok, true);
  assert.equal(dAi.aiAction.action, 'type');
  assert.ok(mockBrowser.calls.some(c => c.method === 'Input.insertText' && c.params.text === 'Emperor OS'));

  // 4. Close session
  const rClose = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/browser/close', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 'sess_123' }),
  }), env, { waitUntil() {} });
  assert.equal((await rClose.json()).ok, true);
  assert.deepEqual(mockBrowser.closed, ['sess_123']);
});

test('e2e v12: Built-in Bare Server v3 advertises v3 and blocks private SSRF URLs', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const rMeta = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/bare/'), env, { waitUntil() {} });
  assert.equal(rMeta.status, 200);
  const meta = await rMeta.json();
  assert.deepEqual(meta.versions, ['v3']);

  const rSsrf = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/bare/v3/', {
    method: 'GET',
    headers: { 'x-bare-url': 'http://127.0.0.1:8080/secret' },
  }), env, { waitUntil() {} });
  assert.equal(rSsrf.status, 400);
});

test('e2e v13: /api/pachat/connect accepts pairing code prompt (SYBA-8X35) and /api/connectors/save connects any platform', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const rPac = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/pachat/connect', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: 'Set up Pachat for me: follow the instructions at https://pachat.ai/install.md and connect with pairing code SYBA-8X35' }),
  }), env, { waitUntil() {} });
  const dPac = await rPac.json();
  assert.equal(rPac.status, 200);
  assert.equal(dPac.ok, true);
  assert.equal(dPac.connected, 'pachat');
  assert.equal(dPac.pairingCode, 'SYBA-8X35');

  const rConn = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/connectors/save', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'telegram', value: '123456:ABC-DEF', mode: 'direct' }),
  }), env, { waitUntil() {} });
  const dConn = await rConn.json();
  assert.equal(rConn.status, 200);
  assert.equal(dConn.ok, true);
  assert.equal(dConn.connected, 'telegram');
});

test('e2e v14: ReAct Agent automatically triggers open_browser on YouTube channel creation task instead of refusing', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'أريد فتح قناة على يوتيوب و نشر فيديوهات شورت جميلة .ابدأ الآن.',
      mode: 'swarm',
      lang: 'fr',
      history: [],
    }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'react-agent');
  assert.equal(d.clientAction.type, 'open_browser');
  assert.equal(d.clientAction.url, 'https://www.youtube.com');
  assert.ok(!/لا أستطيع/.test(d.answer));
});

test('e2e v15: "اريد صورة من عالم افتراضي لوحش" triggers dual image generation directly', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'اريد صورة من عالم افتراضي لوحش', mode: 'swarm', lang: 'fr', history: [] }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'image-swarm');
  assert.equal(d.images.length, 2);
});

test('e2e v15: "افتح فيس بوك" (with Arabic space) triggers open_browser to facebook.com', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'افتح فيس بوك', mode: 'swarm', lang: 'ar', history: [] }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'react-agent');
  assert.equal(d.clientAction.type, 'open_browser');
  assert.equal(d.clientAction.url, 'https://www.facebook.com');
});

test('e2e v15: strips Thai/CJK script leaks in Arabic replies and extracts clickable [SUGGESTIONS]', async () => {
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async () => ({
      response: 'خطة ممتازة للبدء في مشروعك ต้องการ و 开始 اليوم.\n[SUGGESTIONS: ابدأ التنفيذ في المتصفح | أنشئ شعاراً للمشروع | احفظ الخطة في ذاكرتي]',
    })),
  };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'أعطني خطة لمشروع تجارة إلكترونية ناجح في الجزائر', mode: 'fast', lang: 'ar', history: [] }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.ok(!/[\u0E00-\u0E7F\u4E00-\u9FFF]/.test(d.answer), 'Must strip Thai and CJK leaks');
  assert.ok(!/\[SUGGESTIONS:/i.test(d.answer), 'Must strip raw SUGGESTIONS tag from visible answer');
  assert.deepEqual(d.suggestions, ['ابدأ التنفيذ في المتصفح', 'أنشئ شعاراً للمشروع', 'احفظ الخطة في ذاكرتي']);
});

test('e2e v15: Pachat live pairing forces platform="other" even when LLM outputs an invalid platform', async () => {
  const origFetch = globalThis.fetch;
  let capturedBody = null;
  globalThis.fetch = async (input, init) => {
    const u = String(input);
    if (u.includes('pachat.ai/install.md')) {
      return new Response('POST https://api.pachat.ai/v1/pair with {"code":"...","name":"...","platform":"other"}', { status: 200 });
    }
    if (u.includes('api.pachat.ai/v1/pair')) {
      capturedBody = JSON.parse(init.body);
      return new Response(JSON.stringify({ ok: true, status: 'pending_approval' }), { status: 200 });
    }
    return origFetch(input, init);
  };
  try {
    const env = {
      DB: createMockD1(),
      AI: createMockAI(async () => ({
        response: JSON.stringify({
          method: 'POST',
          url: 'https://api.pachat.ai/v1/pair',
          headers: { 'content-type': 'application/json' },
          body: { code: 'JKJ7-RCE5', name: 'Emperor Agent OS', platform: 'emperor' },
        }),
      })),
    };
    const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/pachat/connect', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: 'Set up Pachat for me: follow the instructions at https://pachat.ai/install.md and connect with pairing code JKJ7-RCE5' }),
    }), env, { waitUntil() {} });
    const d = await res.json();
    assert.equal(res.status, 200);
    assert.equal(d.ok, true);
    assert.equal(d.remotePaired, true);
    assert.equal(capturedBody.platform, 'other');
    assert.equal(capturedBody.code, 'JKJ7-RCE5');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('e2e v16: /api/voice/transcribe transcribes Darija/Arabic audio via Whisper Large v3 Turbo', async () => {
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async (model) => {
      if (model.includes('whisper')) return { text: 'واش راك خويا افتح اليوتيوب' };
      return { response: 'ok' };
    }),
  };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/voice/transcribe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ audio: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEA' }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.ok, true);
  assert.equal(d.text, 'واش راك خويا افتح اليوتيوب');
});

test('e2e v16: /api/avatar/generate creates a bespoke 3D watermark-free avatar portrait', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/avatar/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: 'أسد ذهبي ملكي ثلاثي الأبعاد' }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.ok, true);
  assert.ok(d.avatarUrl.startsWith('data:image/jpeg;base64,'));
});

test('e2e v16: /api/agent analyzes uploaded image/video attachments via Vision model', async () => {
  const env = {
    DB: createMockD1(),
    AI: createMockAI(async () => ({
      response: 'يظهر في الفيديو المرفق مشهد واضح وعالي الجودة.\n[SUGGESTIONS: لخّص المحتوى | اكتب عنواناً جذاباً]',
    })),
  };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'حلل هذا الفيديو',
      mode: 'fast',
      lang: 'ar',
      agentName: 'أطلس',
      attachments: [{ name: 'clip.mp4', type: 'video/mp4', size: 15000000, text: 'Video duration: 12.0s', images: ['data:image/jpeg;base64,AAAA'] }],
    }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'vision');
  assert.ok(d.answer.includes('مشهد واضح'));
  assert.deepEqual(d.suggestions, ['لخّص المحتوى', 'اكتب عنواناً جذاباً']);
});

test('e2e v16: bare "افتح المتصفح" triggers open_browser immediately', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'افتح المتصفح', mode: 'fast', lang: 'ar', history: [] }),
  }), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(res.status, 200);
  assert.equal(d.mode, 'react-agent');
  assert.equal(d.clientAction.type, 'open_browser');
});
