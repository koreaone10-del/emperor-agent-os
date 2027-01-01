// Emperor Agent OS v5 — pure swarm-scaling & protected connector logic (no I/O, unit-tested).
// The honest scaling model: more users -> more shared cache hits, more
// anonymized task patterns, better model routing stats and ratings.
// No personal data is ever part of a cache key, pattern, or statistic.

export function normalizeTask(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic diacritics (tashkeel)
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[\u0300-\u036f]/g, '') // latin combining marks
    .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashString(str) {
  // FNV-1a 64-bit-ish (two 32-bit lanes) — stable across isolates.
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export function cacheKeyFor(task, mode, lang) {
  const norm = normalizeTask(task);
  return `${mode}:${lang}:${hashString(norm)}:${norm.length}`;
}

const PERSONAL_PATTERNS = [
  /[\w.+-]+@[\w-]+\.[\w.]+/, // email
  /(\+?\d[\s-]?){8,}\d/, // phone / long digit runs
  /\b(password|passwd|secret|token|api[- ]?key|otp|pin code)\b/i,
  /(كلمة المرور|كلمه المرور|حسابي|بريدي|رقمي|رقم هاتفي|عنواني|اسمي هو|بياناتي)/,
  /\b(my (name|email|phone|address|account|password|card|salary|age) is)\b/i,
  /(https?:\/\/\S*(token|key|auth|session)=\S+)/i,
  /\b\d{13,19}\b/, // card-like
];
const ACTION_PATTERNS = [
  /\b(post|publish|send|delete|pay|buy|book|upload|tweet|email|message)\b.*\b(to|on|for me)\b/i,
  /(انشر|أرسل|ارسل|احذف|ادفع|اشتري|احجز|ارفع).*(لي|على|إلى|الى|في حسابي)/,
];
export function isPersonalTask(text) {
  const t = String(text || '');
  return PERSONAL_PATTERNS.some(r => r.test(t)) || ACTION_PATTERNS.some(r => r.test(t));
}
export function isCacheable(text, history) {
  if (history && history.length) return false; // context-dependent answers are not shared
  const t = String(text || '').trim();
  if (t.length < 8 || t.length > 600) return false;
  return !isPersonalTask(t);
}

const CATEGORIES = [
  ['code', /(code|function|bug|برمجه|كود|داله|خطا برمجي|javascript|python|html|css|sql|api)/],
  ['plan', /(plan|strategy|roadmap|خطه|مشروع|استراتيجيه|دراسه جدوي|business)/],
  ['write', /(write|essay|letter|poem|story|اكتب|رساله|مقال|قصه|قصيده|محتوي|منشور)/],
  ['explain', /(explain|what is|how does|اشرح|ما هو|ما هي|كيف يعمل|لماذا|مفهوم)/],
  ['ideas', /(ideas|brainstorm|افكار|اقترح|اقتراحات|عمل حر|freelance)/],
  ['organize', /(organize|schedule|routine|نظم|جدول|اسبوعي|روتين|مهام)/],
  ['translate', /(translate|translation|ترجم|ترجمه)/],
  ['study', /(study|exam|lesson|مذاكره|امتحان|درس|تعلم|لغه)/],
];
export function classifyTask(text) {
  const norm = normalizeTask(text);
  let category = 'general';
  for (const [name, re] of CATEGORIES) if (re.test(norm)) { category = name; break; }
  const words = norm.split(' ').filter(Boolean);
  const complexHints = /(مفصل|شامل|كامل|خطوه بخطوه|detailed|complete|step by step|compare|قارن|حلل)/.test(norm);
  const complexity = (words.length <= 8 && !complexHints) ? 'simple' : (words.length > 45 || complexHints ? 'complex' : 'medium');
  return { category, complexity, wordCount: words.length };
}

const STOP = new Set('the a an and or to of in for me my i you please هل ما من في على الى ان أن يا لو سمحت اريد أريد ممكن كيف'.split(' '));
export function extractKeywords(text, max = 5) {
  const freq = new Map();
  for (const w of normalizeTask(text).split(' ')) {
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max).map(([w]) => w).sort();
}
export function patternKeyFor(text) {
  const { category } = classifyTask(text);
  const kw = extractKeywords(text, 4);
  return `${category}:${hashString(kw.join(' '))}`;
}

export const PATTERN_TEMPLATES = {
  plan: 'Structure: goal in one line, then ordered steps with time estimates, needed resources, risks, and a first action for today.',
  explain: 'Structure: simple definition first, a concrete everyday example, then the key points, ending with a one-line summary.',
  write: 'Structure: strong opening line, clear body in short paragraphs, warm closing with a call to action.',
  code: 'Structure: brief approach, complete runnable code block, then how to run/test it and common pitfalls.',
  ideas: 'Structure: 5-7 varied ideas, each with why it works and the first small step; end with the best pick.',
  organize: 'Structure: priorities first, a realistic schedule/table, buffers for rest, and a daily checklist.',
  translate: 'Structure: the translation only, preserving tone; note any idiom choices in one line if needed.',
  study: 'Structure: core concepts in order, memory hooks, a mini practice question with answer, and a review plan.',
  general: 'Structure: direct answer first, then supporting detail, ending with a practical next step.',
};
export function templateFor(category) { return PATTERN_TEMPLATES[category] || PATTERN_TEMPLATES.general; }

// Adaptive routing: score a model from observed success, latency and ratings.
export function modelScore(stat) {
  if (!stat || !stat.calls) return 0.5; // unknown models start neutral
  const okRate = stat.ok / stat.calls;
  const avgMs = stat.totalMs / Math.max(1, stat.ok || 1);
  const speed = 1 / (1 + avgMs / 4000); // 4s -> 0.5
  const rating = stat.ratingCount ? (stat.ratingSum / stat.ratingCount) * 0.5 + 0.5 : 0.5;
  return okRate * 0.55 + speed * 0.25 + rating * 0.20;
}
export function orderModels(models, statsByModel, preferredFirst) {
  const scored = models.map((m, i) => ({ m, i, s: modelScore(statsByModel?.[m]) }));
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  const ordered = scored.map(x => x.m);
  if (preferredFirst && ordered.includes(preferredFirst)) {
    const prefStat = statsByModel?.[preferredFirst];
    const prefBad = prefStat && ((prefStat.calls >= 5 && (prefStat.ok / prefStat.calls) < 0.5) || (prefStat.ok >= 2 && (prefStat.totalMs / prefStat.ok) > 9000));
    if (!prefBad) return [preferredFirst, ...ordered.filter(m => m !== preferredFirst)];
  }
  return ordered;
}

export function applyRating(current, rating) {
  const r = rating > 0 ? 1 : -1;
  return {
    ratingSum: (current?.ratingSum || 0) + r,
    ratingCount: (current?.ratingCount || 0) + 1,
  };
}
export function patternQuality(pattern) {
  if (!pattern) return 0;
  const ratingAvg = pattern.ratingCount ? pattern.ratingSum / pattern.ratingCount : 0;
  return Math.min(1, (pattern.hits || 0) / 20) * 0.5 + (ratingAvg * 0.5 + 0.5) * 0.5;
}
export function shouldEvictAnswer(answer) {
  return !!answer && answer.ratingCount >= 3 && (answer.ratingSum / answer.ratingCount) <= -0.34;
}

// Transparent swarm strength 0-100 from real counters only.
export function swarmScore(m) {
  const nodes = Math.min(1, Math.log10(1 + (m.activeNodes || 0)) / 2);
  const cache = Math.min(1, m.cacheHitRate || 0);
  const tasks = Math.min(1, Math.log10(1 + (m.tasksServed || 0)) / 4);
  const rating = m.ratingCount ? Math.min(1, Math.max(0, (m.ratingSum / m.ratingCount) * 0.5 + 0.5)) : 0;
  const latency = m.avgLatencyMs ? 1 / (1 + m.avgLatencyMs / 6000) : 0;
  const patterns = Math.min(1, Math.log10(1 + (m.patterns || 0)) / 2.5);
  return Math.round(100 * (nodes * 0.22 + cache * 0.24 + tasks * 0.18 + rating * 0.14 + latency * 0.10 + patterns * 0.12));
}

export function chooseExecution(mode, classification) {
  if (mode === 'swarm' && classification.complexity === 'simple' && classification.wordCount <= 6) {
    return { execution: 'fast', autoFast: true };
  }
  return { execution: mode === 'swarm' ? 'swarm' : 'fast', autoFast: false };
}

// ---- Protected connector security helpers (SSRF guard, PKCE S256, AES-256-GCM vault) ----
export function safePublicHttps(value) {
  try {
    const u = new URL(String(value || '').trim());
    if (u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h === '::1' || h === '0.0.0.0') return null;
    if (/^(0\.|10\.|127\.|169\.254\.|192\.168\.)/.test(h)) return null;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return null;
    if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h)) return null;
    if (/^(fc|fd|fe80|::ffff:)/i.test(h)) return null;
    if (!h.includes('.')) return null;
    return u;
  } catch {
    return null;
  }
}

export function toBase64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function pkceChallenge(verifier) {
  const data = new TextEncoder().encode(String(verifier));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toBase64Url(new Uint8Array(digest));
}

async function deriveVaultKey(seed) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(seed || 'emperor-vault-v5')));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptVaultToken(seed, plaintext) {
  const key = await deriveVaultKey(seed);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(String(plaintext)));
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(ct))}`;
}

export async function decryptVaultToken(seed, payload) {
  const parts = String(payload || '').split('.');
  if (parts.length !== 2) return null;
  try {
    const key = await deriveVaultKey(seed);
    const iv = fromBase64Url(parts[0]);
    const ct = fromBase64Url(parts[1]);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

export function detectExternalAction(text) {
  const s = String(text || '').toLowerCase();
  const isAction = /(انشر|أرسل|ارسل|شارك|غرّد|غرد|بث|post|publish|send|share|tweet)/.test(s);
  if (!isAction) return null;
  const map = [
    ['whatsapp', /(واتساب|واتس|whatsapp)/],
    ['telegram', /(تيليغرام|تلغرام|تليجرام|telegram)/],
    ['x', /(تويتر|twitter|\bx\b|تغريدة|تغريده|غرّد|غرد)/],
    ['facebook', /(فيسبوك|فيس بوك|facebook)/],
    ['linkedin', /(لينكدإن|لينكدان|linkedin)/],
    ['slack', /(سلاك|slack)/],
    ['discord', /(ديسكورد|discord)/],
  ];
  for (const [provider, re] of map) {
    if (re.test(s)) return { provider, actionType: 'share_social' };
  }
  return null;
}
