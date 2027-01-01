// Emperor Agent OS v6 — pure swarm-scaling, protected connector, and browser-DOM logic (unit-tested).
// The honest scaling model: more users -> more shared cache hits, more
// anonymized task patterns, better model routing stats and ratings.
// No personal data is ever part of a cache key, pattern, or statistic.

export function normalizeTask(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashString(str) {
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
  /[\w.+-]+@[\w-]+\.[\w.]+/,
  /(\+?\d[\s-]?){8,}\d/,
  /\b(password|passwd|secret|token|api[- ]?key|otp|pin code)\b/i,
  /(كلمة المرور|كلمه المرور|حسابي|بريدي|رقمي|رقم هاتفي|عنواني|اسمي هو|بياناتي)/,
  /\b(my (name|email|phone|address|account|password|card|salary|age) is)\b/i,
  /(https?:\/\/\S*(token|key|auth|session)=\S+)/i,
  /\b\d{13,19}\b/,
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
  if (history && history.length) return false;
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

export function modelScore(stat) {
  if (!stat || !stat.calls) return 0.5;
  const okRate = stat.ok / stat.calls;
  const avgMs = stat.totalMs / Math.max(1, stat.ok || 1);
  const speed = 1 / (1 + avgMs / 4000);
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
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(seed || 'emperor-vault-v6')));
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

// ---- v6 Agentic Intents (Image Gen, Memory, Scheduled Tasks, Browser DOM Inspector) ----
export function detectImageIntent(text) {
  const s = String(text || '').trim();
  if (!s || /^(ما هي|ما هو|اشرح|كيف أعمل|what is|explain)/i.test(s)) return null;
  const re = /^(ارسم|ولّد|ولد|صمم|اصنع|أنشئ|انشئ|اعمل|سوي|أعطني|اعطني|اعطيني|أريد|اريد|أبغى|ابغى|عايز|بدي|إعلان|اعلان|generate|create|draw|make|give\s+me|i\s+want)\s+(لي\s+)?(توليد\s+)?(صورة|صوره|تصميم|شعار|غلاف|بوستر|رسمة|an?\s+image|a\s+photo|a\s+picture|picture|logo|poster)/i;
  if (re.test(s)) return s.replace(re, '').replace(/^(لـ|ل|عن|من|of|for)\s*/i, '').trim() || s;
  if (/^(صورة|صوره|بوستر|شعار|غلاف)\s+(.{3,})/i.test(s)) {
    return s.replace(/^(صورة|صوره|بوستر|شعار|غلاف)\s+(لـ|ل|عن|من)?\s*/i, '').trim() || s;
  }
  if (/(إعلان صورة|اعلان صورة|توليد صورة|توليد صوره|أريد صورة|اريد صورة|أريد صوره|اريد صوره|ابغى صورة|عايز صورة|مع صورة|مع صوره|ولد لي صورة|ارسم لي|صمم لي|image of|draw me|with an? image|generate an? image|want an? image)/i.test(s)) {
    return s;
  }
  return null;
}

export function detectMemoryIntent(text) {
  const s = String(text || '').trim();
  const m = s.match(/^(?:تذكر أنني|تذكر انني|تذكر أن|تذكر ان|احفظ في ذاكرتي|احفظ أن|احفظ ان|remember that|save to memory:?)\s+(.{4,500})/i);
  return m ? m[1].trim() : null;
}

export function detectTaskIntent(text) {
  const s = String(text || '').trim();
  const m = s.match(/^(?:برمج مهمة|جدول مهمة|أضف مهمة|اضف مهمة|schedule task:?|create task:?)\s+(.{4,400})/i);
  return m ? m[1].trim() : null;
}

export function detectVisitIntent(text) {
  const s = String(text || '').trim();
  const verb = /(قم بزيارة|زيارة|زور|زر|ادخل|إفتح|افتح|تصفح|افحص|اذهب إلى|اذهب الى|visit|open|browse|go to|inspect|navigate to)/i;
  const urlMatch = s.match(/https?:\/\/[^\s]+/i);
  if (urlMatch && (verb.test(s) || s.trim() === urlMatch[0])) {
    return { url: urlMatch[0].replace(/[.,،؛!?)]+$/, ''), goal: s };
  }
  const domMatch = s.match(/\b((?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|ai|app|co|dz|fr|gg|me|tv|space|cloud|pages\.dev|workers\.dev)(?:\/[^\s]*)?)/i);
  if (domMatch && (verb.test(s) || s.split(/\s+/).length <= 3)) {
    const clean = domMatch[1].replace(/[.,،؛!?)]+$/, '');
    return { url: 'https://' + clean, goal: s };
  }
  const known = [
    [/youtube|يو\s*تيوب/i, 'https://www.youtube.com'],
    [/google|جو\s*جل|قو\s*قل/i, 'https://www.google.com'],
    [/github|جيت\s*هاب|غيت\s*هاب/i, 'https://github.com'],
    [/cloudflare|كلاود\s*فلير/i, 'https://dash.cloudflare.com'],
    [/facebook|فيس\s*بوك|الفيس\s*بوك/i, 'https://www.facebook.com'],
    [/instagram|انست[غق]رام|إنست[غق]رام/i, 'https://www.instagram.com'],
    [/tiktok|تيك\s*توك/i, 'https://www.tiktok.com'],
    [/twitter|تويتر|\bx\.com\b/i, 'https://x.com'],
    [/whatsapp|واتس\s*اب/i, 'https://web.whatsapp.com'],
    [/telegram|تي?لي\s*غرام|تلجرام/i, 'https://web.telegram.org'],
    [/wikipedia|ويكيبيديا/i, 'https://ar.wikipedia.org'],
  ];
  if (verb.test(s)) {
    for (const [re, u] of known) {
      if (re.test(s)) return { url: u, goal: s };
    }
  }
  return null;
}

export function parseHtmlForAgent(html, baseUrl) {
  const raw = String(html || '').slice(0, 260000);
  const title = (raw.match(/<title[^>]*>([\s\S]{1,200}?)<\/title>/i) || [])[1]?.replace(/\s+/g, ' ').trim() || baseUrl;
  const desc = (raw.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i) || [])[1]?.trim() || '';
  const ogRaw = (raw.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']{1,500})["']/i)
    || raw.match(/<meta[^>]+content=["']([^"']{1,500})["'][^>]+property=["']og:image["']/i) || [])[1]?.trim() || '';
  let ogImage = '';
  if (ogRaw) {
    try {
      const u = new URL(ogRaw, baseUrl).href;
      if (u.startsWith('https://')) ogImage = u;
    } catch {}
  }
  let domain = '';
  let favicon = '';
  try {
    const b = new URL(baseUrl);
    domain = b.hostname.replace(/^www\./, '');
    favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(b.hostname)}&sz=128`;
  } catch {}

  const fields = [];
  const inputRe = /<(input|textarea|select)\b([^>]*)>/gi;
  let m;
  while ((m = inputRe.exec(raw)) && fields.length < 25) {
    const tag = m[1].toLowerCase();
    const attrs = m[2];
    const type = (attrs.match(/\btype=["']([^"']+)["']/i) || [])[1] || (tag === 'input' ? 'text' : tag);
    if (type === 'hidden') continue;
    const name = (attrs.match(/\bname=["']([^"']+)["']/i) || [])[1] || '';
    const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1] || '';
    const placeholder = (attrs.match(/\bplaceholder=["']([^"']+)["']/i) || [])[1] || '';
    const aria = (attrs.match(/\baria-label=["']([^"']+)["']/i) || [])[1] || '';
    fields.push({ tag, type, name: name || id || 'field', label: placeholder || aria || name || id || type });
  }

  const buttons = [];
  const btnRe = /<button\b[^>]*>([\s\S]{1,120}?)<\/button>/gi;
  while ((m = btnRe.exec(raw)) && buttons.length < 15) {
    const txt = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (txt) buttons.push(txt);
  }

  const links = [];
  const linkRe = /<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]{1,120}?)<\/a>/gi;
  while ((m = linkRe.exec(raw)) && links.length < 15) {
    const txt = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    try {
      const abs = new URL(m[1], baseUrl).href;
      if (abs.startsWith('https://') && txt) links.push({ text: txt.slice(0, 80), href: abs });
    } catch {}
  }

  const excerpt = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);

  return { title, description: desc, ogImage, favicon, domain, fields, buttons, links, excerpt };
}

// ---- v9 Smart Language Matching & Instant Greetings ----
export function detectMessageLang(text, fallback = 'ar') {
  const s = String(text || '').trim();
  if (/[\u0600-\u06FF]/.test(s)) return 'ar';
  if (/\b(bonjour|salut|merci|comment|pourquoi|avec|pour|je|vous|mon|mes|ouvrir|créer|faire)\b/i.test(s)) return 'fr';
  if (/\b(hola|gracias|como|para|por favor|buenos|quiero|abrir|crear)\b/i.test(s)) return 'es';
  if (/\b(hello|hi|hey|please|create|open|build|help|what|how|why|can you)\b/i.test(s)) return 'en';
  return ['ar', 'en', 'fr', 'es'].includes(fallback) ? fallback : 'ar';
}

export function instantGreetingReply(text, lang) {
  const s = String(text || '').trim().toLowerCase().replace(/[!؟?.,،]+$/g, '').trim();
  const isGreet = /^(مرحبا|مرحباً|اهلا|أهلا|أهلاً|هلا|سلام|السلام عليكم|صباح الخير|مساء الخير|هاي|hi|hello|hey|good morning|good evening|bonjour|salut|bonsoir|coucou|hola|buenos dias|buenas)$/.test(s);
  if (!isGreet) return null;
  const replies = {
    ar: 'أهلاً بك! كيف أساعدك الآن؟',
    fr: 'Bonjour ! Comment puis-je vous aider ?',
    en: 'Hello! How can I help you today?',
    es: '¡Hola! ¿En qué te ayudo hoy?',
  };
  return replies[lang] || replies.ar;
}
