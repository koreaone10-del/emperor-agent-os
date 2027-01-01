import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
import worker from '../src/worker.js';

function createMockD1() {
  const tables = { user_sessions: new Map(), user_memory: new Map(), user_tasks: new Map() };
  return {
    async batch() { return []; },
    prepare(sql) {
      let args = [];
      return {
        bind(...a) { args = a; return this; },
        async run() {
          if (sql.includes('INSERT INTO user_sessions')) {
            const [id, uid, title, messages, updated_at] = args;
            tables.user_sessions.set(id, { id, uid, title, messages, updated_at });
          } else if (sql.includes('DELETE FROM user_sessions')) {
            const [id, uid] = args;
            if (tables.user_sessions.get(id)?.uid === uid) tables.user_sessions.delete(id);
          } else if (sql.includes('INSERT INTO user_memory')) {
            const [id, uid, content, tag, created_at] = args;
            tables.user_memory.set(id, { id, uid, content, tag, created_at });
          }
          return { success: true };
        },
        async all() {
          if (sql.includes('FROM user_sessions')) {
            const uid = args[0];
            return { results: [...tables.user_sessions.values()].filter(r => r.uid === uid) };
          }
          if (sql.includes('FROM user_memory')) {
            const uid = args[0];
            return { results: [...tables.user_memory.values()].filter(r => r.uid === uid) };
          }
          return { results: [] };
        },
        async first() { return null; },
      };
    },
  };
}

function createMockAI() {
  const calls = [];
  return {
    calls,
    async run(model, input) {
      calls.push({ model, input });
      if (model.includes('flux')) return { image: 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' };
      return { response: 'Algerian military jet flying over Paris at sunset, cinematic realistic photography' };
    },
  };
}

test('e2e: /api/agent generates BOTH FLUX.1 and Pollinations images for "إعلان صورة لطائرة عسكرية جزائرية تحلق فوق مدينة باريس"', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const req = new Request('https://emperor-agent-os.koreaone10.workers.dev/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'إعلان صورة لطائرة عسكرية جزائرية تحلق فوق مدينة باريس',
      mode: 'swarm',
      lang: 'ar',
      history: [],
    }),
  });
  const res = await worker.fetch(req, env, { waitUntil() {} });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.mode, 'image-swarm');
  assert.equal(data.images.length, 2);
  assert.ok(data.images[0].url.startsWith('data:image/jpeg;base64,'));
  assert.ok(data.images[1].url.includes('image.pollinations.ai') && data.images[1].url.includes('nologo=true'));
  assert.ok(data.answer.length > 5);
});

test('e2e: /api/sessions saves, lists, and deletes user chat sessions with cookie isolation', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const saveReq = new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: 'chat_1',
      title: 'جلسة تجريبية',
      messages: [{ role: 'user', content: 'مرحبا' }, { role: 'assistant', content: 'أهلاً بك' }],
    }),
  });
  const saveRes = await worker.fetch(saveReq, env, { waitUntil() {} });
  assert.equal(saveRes.status, 200);
  const cookie = saveRes.headers.get('set-cookie').split(';')[0];
  assert.ok(cookie.startsWith('emperor_uid='));

  const listReq = new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions', {
    headers: { cookie },
  });
  const listData = await (await worker.fetch(listReq, env, { waitUntil() {} })).json();
  assert.equal(listData.items.length, 1);
  assert.equal(listData.items[0].title, 'جلسة تجريبية');
  assert.equal(listData.items[0].messages.length, 2);

  const delReq = new Request('https://emperor-agent-os.koreaone10.workers.dev/api/sessions?id=chat_1', {
    method: 'DELETE',
    headers: { cookie },
  });
  await worker.fetch(delReq, env, { waitUntil() {} });
  const afterDel = await (await worker.fetch(listReq, env, { waitUntil() {} })).json();
  assert.equal(afterDel.items.length, 0);
});

test('e2e: /api/health returns v8-sessions with freeOnly and version 5', async () => {
  const env = { DB: createMockD1(), AI: createMockAI() };
  const res = await worker.fetch(new Request('https://emperor-agent-os.koreaone10.workers.dev/api/health'), env, { waitUntil() {} });
  const d = await res.json();
  assert.equal(d.ok, true);
  assert.equal(d.release, 'v8-sessions');
  assert.equal(d.version, 5);
  assert.equal(d.freeOnly, true);
});
