import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('public/index.html');
const css = read('public/styles.css');
const app = read('public/app.js');
const worker = read('src/worker.js');

test('one screen, one composer, no extra fields or clutter', () => {
  assert.equal((html.match(/<textarea/g) || []).length, 1);
  assert.equal((html.match(/<input/g) || []).length, 1, 'only the website-link input, inside the hidden sheet');
  assert.ok(!/<select/.test(html), 'no selectors');
  assert.ok(html.includes('id="connectDialog"') && html.includes('id="connectBtn"'), 'one discreet connect button + sheet');
  for (const clutter of ['chips', 'subtitle', 'swarmStrip'])
    assert.ok(!html.includes(clutter), `removed: ${clutter}`);
  assert.ok(html.includes('id="orb"') && html.includes('id="strength"'));
  assert.ok(html.includes('id="modeSwarm"') && html.includes('id="modeFast"'));
  assert.ok(html.includes('ماذا نُنجز؟'));
});

test('luxury art direction: obsidian, champagne gold, glass, mobile-safe', () => {
  assert.ok(css.includes('#050505') && css.includes('#d4af37') && css.includes('#ecd9a0'));
  assert.ok(css.includes('backdrop-filter') && css.includes('IBM Plex Sans Arabic'));
  assert.ok(css.includes('overflow-x:hidden'));
  assert.ok(css.includes('@media(max-width:560px)'));
  assert.ok(css.includes('prefers-reduced-motion'));
  assert.ok(html.includes('IBM+Plex+Sans+Arabic'));
});

test('no emoji icons in the interface', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  assert.ok(!emoji.test(html), 'html emoji-free');
  assert.ok(!emoji.test(app), 'app emoji-free');
});

test('everything free: no credential-based model providers anywhere', () => {
  const banned = /groq|gemini|openrouter|cerebras|_API_KEY|APP_ACCESS_TOKEN|ownerProvider/i;
  const scanDirs = ['src', 'public', 'docs', 'scripts', '.github'];
  for (const dir of scanDirs) {
    const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e =>
      e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    for (const file of walk(path.join(root, dir)))
      assert.ok(!banned.test(fs.readFileSync(file, 'utf8')), `clean: ${path.relative(root, file)}`);
  }
  for (const file of ['README.md', 'package.json', 'wrangler.jsonc'])
    assert.ok(!banned.test(read(file)), `clean: ${file}`);
  assert.ok(worker.includes('env.AI.run'), 'Workers AI is the model route');
  assert.ok(worker.includes('version:5') && worker.includes('freeOnly:true'));
});
