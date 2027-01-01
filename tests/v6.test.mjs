import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageIntent,
  detectMemoryIntent,
  detectTaskIntent,
  parseHtmlForAgent,
} from '../src/swarm-core.js';

test('v6: detects Arabic and English image generation prompts', () => {
  assert.equal(detectImageIntent('ارسم صورة أسد ذهبي في الفضاء'), 'أسد ذهبي في الفضاء');
  assert.equal(detectImageIntent('generate an image of a futuristic city'), 'of a futuristic city');
  assert.equal(detectImageIntent('ما هي عاصمة الجزائر؟'), null);
});

test('v6: detects memory and scheduled task intents', () => {
  assert.equal(detectMemoryIntent('تذكر أنني أستخدم Termux على الهاتف'), 'أستخدم Termux على الهاتف');
  assert.equal(detectMemoryIntent('تذكر أن اسمي لطفي'), 'اسمي لطفي');
  assert.equal(detectTaskIntent('برمج مهمة نشر ملخص تقني يومي'), 'نشر ملخص تقني يومي');
  assert.equal(detectTaskIntent('schedule task daily github summary'), 'daily github summary');
});

test('v6: parseHtmlForAgent extracts title, visible form fields, buttons, links, and sanitized excerpt', () => {
  const html = `
    <html><head>
      <title>Demo Portal</title>
      <meta name="description" content="Portal for testing">
      <style>body{color:red}</style>
    </head><body>
      <script>alert('x')</script>
      <form>
        <input type="hidden" name="csrf" value="123">
        <input type="email" name="email" placeholder="Your email">
        <textarea name="bio" aria-label="Biography"></textarea>
        <button type="submit">Sign In</button>
      </form>
      <a href="/docs">Documentation</a>
      <a href="javascript:void(0)">Ignore</a>
    </body></html>`;
  const parsed = parseHtmlForAgent(html, 'https://example.com');
  assert.equal(parsed.title, 'Demo Portal');
  assert.equal(parsed.description, 'Portal for testing');
  assert.equal(parsed.fields.length, 2);
  assert.equal(parsed.fields[0].name, 'email');
  assert.equal(parsed.fields[1].tag, 'textarea');
  assert.deepEqual(parsed.buttons, ['Sign In']);
  assert.equal(parsed.links.length, 1);
  assert.equal(parsed.links[0].href, 'https://example.com/docs');
  assert.ok(!parsed.excerpt.includes('alert'));
});

import { detectVisitIntent } from '../src/swarm-core.js';

test('v7: detectVisitIntent catches Arabic & English bare domains and known sites inline', () => {
  assert.equal(detectVisitIntent('قم بزيارة google.com')?.url, 'https://google.com');
  assert.equal(detectVisitIntent('افتح github.com وسجل الدخول')?.url, 'https://github.com');
  assert.equal(detectVisitIntent('ادخل على يوتيوب')?.url, 'https://www.youtube.com');
  assert.equal(detectVisitIntent('ما هي أفضل لغة برمجة؟'), null);
});
