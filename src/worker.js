// Emperor Agent OS v6 — free swarm + dual watermark-free image gen + Linux browser & DOM inspector
// + private D1 memory + user scheduled tasks + Pachat multi-agent bridge + PKCE OAuth AES-GCM vault.
import { normalizeTask, cacheKeyFor, isCacheable, classifyTask, extractKeywords,
  patternKeyFor, templateFor, orderModels, applyRating, shouldEvictAnswer,
  swarmScore, chooseExecution, safePublicHttps, pkceChallenge,
  encryptVaultToken, decryptVaultToken, parseHtmlForAgent, detectImageIntent, detectMessageLang, instantGreetingReply } from './swarm-core.js';

const SEC_HEADERS={
  'x-content-type-options':'nosniff',
  'x-frame-options':'DENY',
  'referrer-policy':'strict-origin-when-cross-origin',
  'permissions-policy':'camera=(), microphone=(), geolocation=()',
};
function withSecHeaders(res){
  const h=new Headers(res.headers);
  for(const [k,v] of Object.entries(SEC_HEADERS))if(!h.has(k))h.set(k,v);
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});
}
const json=(data,status=200,extraHeaders={})=>new Response(JSON.stringify(data),{
  status,
  headers:{'content-type':'application/json','cache-control':'no-store',...SEC_HEADERS,...extraHeaders},
});
const MODEL_TIERS={light:'@cf/zai-org/glm-4.7-flash',main:'@cf/qwen/qwen3.8-27b',strong:'@cf/qwen/qwen3.8-27b'};
const ALL_MODELS=['@cf/qwen/qwen3.8-27b','@cf/zai-org/glm-4.7-flash','@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/meta/llama-4-scout-17b-16e-instruct'];
const FLUX_MODEL='@cf/black-forest-labs/flux-1-schnell';
const CACHE_TTL_SEC=7*24*3600;
const ACTION_TTL_MS=5*60*1000;

const hits=new Map(), memCache=new Map(), inflight=new Map(), memActions=new Map();
const isolate={tasks:0,cacheHits:0,coalesced:0,latencyTotal:0,latencyCount:0,startedAt:Date.now()};
let schemaReady=false;

function rateLimited(key,cost){
  const now=Date.now(),windowMs=10*60*1000,limit=240;
  const arr=(hits.get(key)||[]).filter(t=>now-t<windowMs);
  for(let i=0;i<cost;i++)arr.push(now);
  hits.set(key,arr);
  if(hits.size>5000)hits.clear();
  return arr.length>limit;
}

async function ensureSchema(env){
  if(!env.DB||schemaReady)return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS stats(key TEXT PRIMARY KEY,value REAL NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS answers(cache_key TEXT PRIMARY KEY,answer TEXT NOT NULL,mode TEXT,lang TEXT,model TEXT,hits INTEGER DEFAULT 0,rating_sum INTEGER DEFAULT 0,rating_count INTEGER DEFAULT 0,created_at INTEGER,expires_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS patterns(pattern_key TEXT PRIMARY KEY,category TEXT,keywords TEXT,hits INTEGER DEFAULT 0,rating_sum INTEGER DEFAULT 0,rating_count INTEGER DEFAULT 0,avg_latency_ms REAL DEFAULT 0,updated_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS model_stats(model TEXT PRIMARY KEY,calls INTEGER DEFAULT 0,ok INTEGER DEFAULT 0,total_ms REAL DEFAULT 0,rating_sum INTEGER DEFAULT 0,rating_count INTEGER DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence(session_id TEXT PRIMARY KEY,last_seen INTEGER,contribute INTEGER DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_connections(uid TEXT NOT NULL,provider TEXT NOT NULL,token_enc TEXT NOT NULL,scopes TEXT,updated_at INTEGER,PRIMARY KEY(uid,provider))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS pending_actions(id TEXT PRIMARY KEY,uid TEXT NOT NULL,provider TEXT NOT NULL,action_type TEXT NOT NULL,summary TEXT,payload TEXT,status TEXT NOT NULL,created_at INTEGER,expires_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_memory(id TEXT PRIMARY KEY,uid TEXT NOT NULL,content TEXT NOT NULL,tag TEXT,created_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_tasks(id TEXT PRIMARY KEY,uid TEXT NOT NULL,title TEXT NOT NULL,prompt TEXT NOT NULL,schedule TEXT,enabled INTEGER DEFAULT 1,last_run INTEGER DEFAULT 0,created_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_sessions(id TEXT PRIMARY KEY,uid TEXT NOT NULL,title TEXT NOT NULL,messages TEXT NOT NULL,updated_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_accounts(uid TEXT PRIMARY KEY,google_sub TEXT UNIQUE,email TEXT,name TEXT,picture TEXT,ref_code TEXT UNIQUE,referred_by TEXT,tokens_balance REAL NOT NULL DEFAULT 1000000000,invites_count INTEGER NOT NULL DEFAULT 0,updated_at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS referrals(invitee_uid TEXT PRIMARY KEY,inviter_uid TEXT NOT NULL,reward_tokens REAL NOT NULL,created_at INTEGER)`),
  ]);
  schemaReady=true;
}
async function bumpStats(env,deltas){
  if(!env.DB)return;
  const stmts=Object.entries(deltas).filter(([,v])=>v).map(([k,v])=>
    env.DB.prepare(`INSERT INTO stats(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=value+excluded.value`).bind(k,v));
  if(stmts.length)await env.DB.batch(stmts).catch(()=>{});
}
async function readStats(env){
  const out={};
  if(!env.DB)return out;
  try{const {results}=await env.DB.prepare(`SELECT key,value FROM stats`).all();
    for(const r of results||[])out[r.key]=r.value;}catch{}
  return out;
}
async function loadModelStats(env){
  const out={};
  if(!env.DB)return out;
  try{const {results}=await env.DB.prepare(`SELECT * FROM model_stats`).all();
    for(const r of results||[])out[r.model]={calls:r.calls,ok:r.ok,totalMs:r.total_ms,ratingSum:r.rating_sum,ratingCount:r.rating_count};}catch{}
  return out;
}
async function recordModel(env,model,ok,ms){
  if(!env.DB)return;
  await env.DB.prepare(`INSERT INTO model_stats(model,calls,ok,total_ms) VALUES(?,1,?,?)
    ON CONFLICT(model) DO UPDATE SET calls=calls+1,ok=ok+excluded.ok,total_ms=total_ms+excluded.total_ms`)
    .bind(model,ok?1:0,ok?ms:0).run().catch(()=>{});
}

function cacheRequest(key){return new Request('https://emperor-swarm-cache.internal/'+encodeURIComponent(key))}
async function cacheGet(env,ctx,key){
  try{
    const hit=await caches.default.match(cacheRequest(key));
    if(hit){const d=await hit.json().catch(()=>null);if(d?.answer)return {...d,source:'edge-cache'}}
  }catch{}
  if(memCache.has(key))return {...memCache.get(key),source:'isolate-cache'};
  if(env.DB){
    try{
      const row=await env.DB.prepare(`SELECT * FROM answers WHERE cache_key=? AND expires_at>?`).bind(key,Date.now()).first();
      if(row){
        const d={answer:row.answer,model:row.model,ratingSum:row.rating_sum,ratingCount:row.rating_count};
        ctx?.waitUntil(Promise.allSettled([
          env.DB.prepare(`UPDATE answers SET hits=hits+1 WHERE cache_key=?`).bind(key).run(),
          caches.default.put(cacheRequest(key),new Response(JSON.stringify(d),{headers:{'content-type':'application/json','cache-control':`public, max-age=${CACHE_TTL_SEC}`}})),
        ]));
        return {...d,source:'swarm-memory'};
      }
    }catch{}
  }
  return null;
}
async function cachePut(env,key,entry,mode,lang){
  if(memCache.size>300)memCache.clear();
  memCache.set(key,entry);
  const jobs=[];
  if(typeof caches!=='undefined'&&caches.default){
    jobs.push(caches.default.put(cacheRequest(key),
      new Response(JSON.stringify(entry),{headers:{'content-type':'application/json','cache-control':`public, max-age=${CACHE_TTL_SEC}`}})).catch(()=>{}));
  }
  if(env.DB)jobs.push(env.DB.prepare(`INSERT INTO answers(cache_key,answer,mode,lang,model,hits,created_at,expires_at)
    VALUES(?,?,?,?,?,0,?,?) ON CONFLICT(cache_key) DO UPDATE SET answer=excluded.answer,model=excluded.model,expires_at=excluded.expires_at`)
    .bind(key,entry.answer,mode,lang,entry.model||'',Date.now(),Date.now()+CACHE_TTL_SEC*1000).run().catch(()=>{}));
  await Promise.allSettled(jobs);
}

async function workersAI(env,messages,maxTokens,preferredTier,stats){
  if(!env.AI)throw new Error('AI binding missing');
  const ordered=orderModels(ALL_MODELS,stats,MODEL_TIERS[preferredTier]||MODEL_TIERS.main);
  let last;
  for(const model of ordered){
    const t0=Date.now();
    try{
      const r=await env.AI.run(model,{messages,max_tokens:maxTokens,temperature:0.6});
      const text=r?.response||r?.choices?.[0]?.message?.content||r?.result?.response;
      if(text){const cleaned=String(text).replace(/<think>[\s\S]*?<\/think>/gi,'').trim();if(cleaned){await recordModel(env,model,true,Date.now()-t0);return {text:cleaned,model}}}
      throw new Error('empty response');
    }catch(e){last=e;await recordModel(env,model,false,Date.now()-t0)}
  }
  throw last||new Error('Workers AI unavailable');
}
async function callModel(env,messages,maxTokens,tier,stats){
  return await workersAI(env,messages,maxTokens,tier,stats);
}
const SYSTEM=(lang,agentName)=>{
  const who=agentName&&String(agentName).trim()?String(agentName).trim().slice(0,40):'Emperor (الإمبراطور)';
  return `You are ${who}, a deeply intelligent, proactive, autonomous executive AI agent.
Always reply strictly in language code "${lang}" matching the user's message — NEVER mix in Chinese, Thai, or foreign scripts.
Operating principles:
- Understand ALL languages and spoken dialects effortlessly (including Algerian/Maghrebi Darija, Gulf, Egyptian, Levantine Arabic, French, English, Spanish) even with voice transcription typos or shorthand.
- Behave as an independent executive agent: plan multi-step goals, analyze attached files/images/videos deeply, use saved user memory seamlessly, report progress, obstacles, and smart alternatives.
- Before irreversible actions (registration, publishing, sending, deleting, modifying accounts), explicitly ask the user for approval.
- Never mention internal model names or backend plumbing unless asked.
- End every substantive reply with one single line in the exact format:
[SUGGESTIONS: short actionable next step 1 | short actionable next step 2 | short actionable next step 3]
written in "${lang}" so the user can click any suggestion to execute it immediately.`;
};

async function patternHint(env,patternKey,category){
  let hitsCount=0;
  if(env.DB){
    try{const row=await env.DB.prepare(`SELECT hits,rating_sum,rating_count FROM patterns WHERE pattern_key=?`).bind(patternKey).first();
      if(row)hitsCount=row.hits||0;}catch{}
  }
  return {template:templateFor(category),patternHits:hitsCount};
}
async function recordPattern(env,patternKey,category,keywords,latencyMs){
  if(!env.DB)return;
  await env.DB.prepare(`INSERT INTO patterns(pattern_key,category,keywords,hits,avg_latency_ms,updated_at) VALUES(?,?,?,1,?,?)
    ON CONFLICT(pattern_key) DO UPDATE SET hits=hits+1,
      avg_latency_ms=(avg_latency_ms*hits+excluded.avg_latency_ms)/(hits+1),updated_at=excluded.updated_at`)
    .bind(patternKey,category,keywords.join(' '),latencyMs,Date.now()).run().catch(()=>{});
}

async function computeAnswer(env,{message,execution,lang,history,classification,patternKey,stats,userMemories,agentName}){
  const {template,patternHits}=await patternHint(env,patternKey,classification.category);
  const memBlock=userMemories&&userMemories.length?`\nUser private memory:\n${userMemories.map(m=>'- '+m.content).join('\n')}`:'';
  const hint=(patternHits>0?` The swarm has solved ${patternHits} similar task(s) before; reuse what works. `:' ')+template+memBlock;
  const base=[{role:'system',content:SYSTEM(lang,agentName)+hint},...(history||[]).slice(-6)];
  if(execution!=='swarm'){
    const tier=classification.complexity==='complex'?'main':'light';
    const r=await callModel(env,[...base,{role:'user',content:message}],560,tier,stats);
    return {answer:r.text,model:r.model,patternHits};
  }
  const roles=[
    ['analyst','light','You are the Analyst in an agent swarm. In max 110 words: key facts, constraints and risks for the goal.'],
    ['planner','light','You are the Planner in an agent swarm. In max 110 words: ordered practical steps for the goal.'],
    ['builder','main','You are the Builder in an agent swarm. In max 220 words: produce the actual draft/result the user can use now. '+template],
  ];
  const parts=await Promise.all(roles.map(async([name,tier,sys])=>{
    try{const r=await callModel(env,[{role:'system',content:sys+' Reply in the user language: '+lang+memBlock},{role:'user',content:message}],320,tier,stats);
      return {name,text:r.text,ok:true,model:r.model}}
    catch{return {name,text:'',ok:false}}
  }));
  const usable=parts.filter(p=>p.ok&&p.text);
  if(!usable.length)throw new Error('swarm unavailable');
  const synthesis=await callModel(env,[
    {role:'system',content:SYSTEM(lang,agentName)+' You are the Leader. Merge the swarm notes into one final, ready-to-use answer. Do not mention internal notes or models. '+template+memBlock},
    {role:'user',content:`Goal: ${message}\n\nSwarm notes:\n${usable.map(p=>`[${p.name}] ${p.text}`).join('\n\n')}`},
  ] ,740,'main',stats);
  return {answer:synthesis.text,model:synthesis.model,agents:parts.map(p=>({name:p.name,ok:p.ok})),patternHits};
}

async function loadUserMemories(env,uid){
  if(!env.DB||!uid)return [];
  try{
    const {results}=await env.DB.prepare(`SELECT id,content,tag,created_at FROM user_memory WHERE uid=? ORDER BY created_at DESC LIMIT 12`).bind(uid).all();
    return results||[];
  }catch{return []}
}

async function runAgent(env,ctx,{message,mode,lang,history,signals,uid,agentName=''}){
  const t0=Date.now();
  await ensureSchema(env).catch(()=>{});
  const userMemories=await loadUserMemories(env,uid);
  const classification=(signals&&signals.category)?{category:signals.category,complexity:signals.complexity||classifyTask(message).complexity,wordCount:classifyTask(message).wordCount}:classifyTask(message);
  const {execution,autoFast}=chooseExecution(mode,classification);
  const cacheable=!userMemories.length&&isCacheable(message,history);
  const key=cacheable?cacheKeyFor(message,execution,lang):null;
  const patternKey=patternKeyFor(message);
  const keywords=extractKeywords(message);
  isolate.tasks++;

  if(cacheable){
    const hit=await cacheGet(env,ctx,key);
    if(hit){
      isolate.cacheHits++;
      ctx?.waitUntil(bumpStats(env,{tasks:1,cache_hits:1,latency_total:Date.now()-t0,latency_count:1}));
      return {answer:hit.answer,mode:execution,cached:true,cacheSource:hit.source,model:hit.model,
        cacheKey:key,patternKey,category:classification.category,latencyMs:Date.now()-t0,autoFast};
    }
    if(inflight.has(key)){
      isolate.coalesced++;
      const shared=await inflight.get(key);
      ctx?.waitUntil(bumpStats(env,{tasks:1,coalesced:1,cache_hits:1,latency_total:Date.now()-t0,latency_count:1}));
      return {...shared,cached:true,coalesced:true,cacheSource:'coalesced',latencyMs:Date.now()-t0};
    }
  }

  const stats=await loadModelStats(env);
  const work=(async()=>{
    const r=await computeAnswer(env,{message,execution,lang,history,classification,patternKey,stats,userMemories,agentName});
    const latencyMs=Date.now()-t0;
    const result={answer:r.answer,mode:execution,model:r.model,agents:r.agents,cached:false,
      cacheKey:key,patternKey,category:classification.category,patternHits:r.patternHits,latencyMs,autoFast};
    if(cacheable)await cachePut(env,key,{answer:r.answer,model:r.model},execution,lang);
    return result;
  })();
  if(cacheable)inflight.set(key,work);
  try{
    const result=await work;
    isolate.latencyTotal+=result.latencyMs;isolate.latencyCount++;
    ctx?.waitUntil(Promise.allSettled([
      bumpStats(env,{tasks:1,cache_misses:cacheable?1:0,latency_total:result.latencyMs,latency_count:1}),
      recordPattern(env,patternKey,classification.category,keywords,result.latencyMs),
    ]));
    return result;
  }finally{if(cacheable)inflight.delete(key)}
}

async function swarmStats(env){
  await ensureSchema(env).catch(()=>{});
  const now=Date.now();
  if(env.DB){
    const [s,presence,patterns,models]=await Promise.all([
      readStats(env),
      env.DB.prepare(`SELECT COUNT(*) AS n,COALESCE(SUM(contribute),0) AS contributors FROM presence WHERE last_seen>?`).bind(now-90000).first().catch(()=>({n:0,contributors:0})),
      env.DB.prepare(`SELECT COUNT(*) AS n,COALESCE(SUM(rating_sum),0) AS rs,COALESCE(SUM(rating_count),0) AS rc FROM patterns`).first().catch(()=>({n:0,rs:0,rc:0})),
      loadModelStats(env),
    ]);
    const tasks=s.tasks||0,cacheHits=s.cache_hits||0;
    const metrics={
      scope:'global',activeNodes:presence?.n||0,contributors:presence?.contributors||0,
      tasksServed:tasks,cacheHits,cacheMisses:s.cache_misses||0,coalesced:s.coalesced||0,
      cacheHitRate:tasks?cacheHits/tasks:0,
      avgLatencyMs:s.latency_count?Math.round(s.latency_total/s.latency_count):0,
      patterns:patterns?.n||0,ratingSum:patterns?.rs||0,ratingCount:patterns?.rc||0,
    };
    return {...metrics,score:swarmScore(metrics),
      models:Object.entries(models).map(([model,st])=>({model,calls:st.calls,ok:st.ok,
        avgMs:st.ok?Math.round(st.totalMs/st.ok):0}))};
  }
  const metrics={scope:'isolate',activeNodes:0,contributors:0,tasksServed:isolate.tasks,
    cacheHits:isolate.cacheHits,cacheMisses:Math.max(0,isolate.tasks-isolate.cacheHits),coalesced:isolate.coalesced,
    cacheHitRate:isolate.tasks?isolate.cacheHits/isolate.tasks:0,
    avgLatencyMs:isolate.latencyCount?Math.round(isolate.latencyTotal/isolate.latencyCount):0,
    patterns:0,ratingSum:0,ratingCount:0};
  return {...metrics,score:swarmScore(metrics),models:[]};
}

// ---- Dual Keyless Watermark-Free Image Generation (Workers AI FLUX.1 + Pollinations nologo) ----
function cleanModelText(text,lang){
  let s=String(text||'').replace(/<think>[\s\S]*?<\/think>/gi,'').trim();
  if(lang==='ar'){
    s=s.replace(/[\u4E00-\u9FFF\u3400-\u4DBF\u0E00-\u0E7F\uAC00-\uD7AF\u0400-\u04FF\u0900-\u097F]+/g,'')
       .replace(/[ \t]{2,}/g,' ')
       .trim();
  }
  return s;
}
function extractSuggestions(text){
  const raw=String(text||'');
  const m=raw.match(/\[SUGGESTIONS:\s*([^\]]+)\]/i);
  if(!m)return {text:raw.trim(),suggestions:[]};
  const suggestions=m[1].split('|').map(x=>x.trim()).filter(x=>x.length>=3&&x.length<=90).slice(0,3);
  const cleaned=raw.replace(m[0],'').trim();
  return {text:cleaned,suggestions};
}
async function enhanceImagePrompt(env,rawPrompt,avatarMode=false){
  const p=String(rawPrompt||'').trim().slice(0,600);
  const styleSuffix=avatarMode
    ?', 3D Pixar and Unreal Engine 5 character portrait, centered head-and-shoulders avatar, expressive eyes, obsidian and champagne gold rim lighting, studio render, ultra sharp, clean dark background, no text, no watermark'
    :', ultra-detailed 8k UHD photography, hyper-realistic, crisp focus, accurate anatomy and proportions, cinematic lighting, rich textures, no text, no watermark';
  if(!env.AI)return p+styleSuffix;
  const sysPrompt=avatarMode
    ?'Translate the user avatar request into a vivid, accurate ENGLISH 3D character portrait description. Keep every exact subject detail (animal, robot, warrior, etc.). Output ONLY 15-35 English words, NO Arabic, NO quotes, NO extra commentary.'
    :'You are an expert visual prompt engineer. Faithfully translate the user request (including Arabic dialects/Darija) into an exact, vivid, hyper-detailed ENGLISH visual description that captures EVERY subject, location, action, and mood accurately. Output ONLY 18-45 English words, NO Arabic, NO quotes, NO commentary.';
  const stats=await loadModelStats(env);
  for(const tier of ['main','light']){
    try{
      const r=await callModel(env,[
        {role:'system',content:sysPrompt},
        {role:'user',content:p},
      ],160,tier,stats);
      const out=cleanModelText(r?.text||'','en').replace(/^["'`]+|["'`]+$/g,'').replace(/\[SUGGESTIONS:[\s\S]*$/i,'').trim();
      if(out&&/[a-zA-Z]{5,}/.test(out)&&!/[\u0600-\u06FF]/.test(out)){
        return out+styleSuffix;
      }
    }catch{}
  }
  return p+styleSuffix;
}

async function generateDualImages(env,rawPrompt,opts={}){
  const avatarMode=!!opts.avatarMode;
  const promptEn=await enhanceImagePrompt(env,rawPrompt,avatarMode);
  const images=[];
  if(!env.AI)return {ok:false,prompt:rawPrompt,promptEn,images};

  const count=avatarMode?1:2;
  const jobs=Array.from({length:count},async(_,idx)=>{
    try{
      const seed=Math.floor(Math.random()*2147483640)+idx*137;
      const r=await env.AI.run(FLUX_MODEL,{prompt:promptEn,steps:8,seed});
      if(r&&r.image)return {url:`data:image/jpeg;base64,${r.image}`,watermarkFree:true};
    }catch{}
    return null;
  });
  const results=await Promise.all(jobs);
  for(const im of results)if(im)images.push(im);
  return {ok:images.length>0,prompt:rawPrompt,promptEn,images};
}

// ---- Protected One-Click OAuth 2.0 + PKCE Connectors & Encrypted Vault ----
const OAUTH={
  google:{idEnv:'GOOGLE_CLIENT_ID',secretEnv:'GOOGLE_OAUTH_SECRET',auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scope:'openid email profile',pkce:true},
  youtube:{idEnv:'GOOGLE_CLIENT_ID',secretEnv:'GOOGLE_OAUTH_SECRET',auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scope:'openid email https://www.googleapis.com/auth/youtube.readonly',pkce:true},
  github:{idEnv:'GITHUB_CLIENT_ID',secretEnv:'GITHUB_OAUTH_SECRET',auth:'https://github.com/login/oauth/authorize',token:'https://github.com/login/oauth/access_token',scope:'read:user',pkce:false},
  discord:{idEnv:'DISCORD_CLIENT_ID',secretEnv:'DISCORD_OAUTH_SECRET',auth:'https://discord.com/oauth2/authorize',token:'https://discord.com/api/oauth2/token',scope:'identify guilds',pkce:true},
  slack:{idEnv:'SLACK_CLIENT_ID',secretEnv:'SLACK_OAUTH_SECRET',auth:'https://slack.com/oauth/v2/authorize',token:'https://slack.com/api/oauth.v2.access',scope:'channels:read,chat:write',pkce:false},
  notion:{idEnv:'NOTION_CLIENT_ID',secretEnv:'NOTION_OAUTH_SECRET',auth:'https://api.notion.com/v1/oauth/authorize',token:'https://api.notion.com/v1/oauth/token',scope:'',extra:{owner:'user'},pkce:false},
  facebook:{idEnv:'FACEBOOK_CLIENT_ID',secretEnv:'FACEBOOK_OAUTH_SECRET',auth:'https://www.facebook.com/v19.0/dialog/oauth',token:'https://graph.facebook.com/v19.0/oauth/access_token',scope:'public_profile,email',pkce:false},
  instagram:{idEnv:'FACEBOOK_CLIENT_ID',secretEnv:'FACEBOOK_OAUTH_SECRET',auth:'https://www.facebook.com/v19.0/dialog/oauth',token:'https://graph.facebook.com/v19.0/oauth/access_token',scope:'public_profile,email,instagram_basic',pkce:false},
  x:{idEnv:'X_CLIENT_ID',secretEnv:'X_OAUTH_SECRET',auth:'https://twitter.com/i/oauth2/authorize',token:'https://api.twitter.com/2/oauth2/token',scope:'tweet.read tweet.write users.read offline.access',pkce:true},
  linkedin:{idEnv:'LINKEDIN_CLIENT_ID',secretEnv:'LINKEDIN_OAUTH_SECRET',auth:'https://www.linkedin.com/oauth/v2/authorization',token:'https://www.linkedin.com/oauth/v2/accessToken',scope:'openid profile w_member_social',pkce:false},
};
const HANDOFF_PLATFORMS=new Set(['whatsapp','telegram','x','facebook','linkedin']);

function cookies(req){
  const out={};
  (req.headers.get('cookie')||'').split(';').forEach(p=>{
    const i=p.indexOf('=');
    if(i>0)out[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1).trim());
  });
  return out;
}
function getOrCreateUid(req){
  const existing=cookies(req).emperor_uid;
  if(existing&&/^[a-zA-Z0-9-]{16,64}$/.test(existing))return {uid:existing,isNew:false};
  return {uid:crypto.randomUUID(),isNew:true};
}
function uidCookieHeader(uid){
  return `emperor_uid=${uid}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`;
}
function vaultSeed(env,uid){
  return `${env.VAULT_SECRET||'emperor-os-vault-v6'}:${uid}`;
}
async function getStoredProviders(env,uid){
  const set=new Set();
  if(!env.DB||!uid)return set;
  try{
    const {results}=await env.DB.prepare(`SELECT provider FROM user_connections WHERE uid=?`).bind(uid).all();
    for(const r of results||[])set.add(r.provider);
  }catch{}
  return set;
}
async function connectorStatus(req,env){
  const c=cookies(req);
  const uid=c.emperor_uid||'';
  await ensureSchema(env).catch(()=>{});
  const stored=await getStoredProviders(env,uid);
  const providers=Object.keys(OAUTH).map(id=>({
    id,
    configured:!!(env[OAUTH[id].idEnv]&&env[OAUTH[id].secretEnv]),
    connected:stored.has(id)||c['emperor_conn_'+id]==='1',
    handoff:HANDOFF_PLATFORMS.has(id),
    pkce:!!OAUTH[id].pkce,
  }));
  providers.push({id:'telegram',configured:!!env.TELEGRAM_BOT_USERNAME,connected:stored.has('telegram')||c['emperor_conn_telegram']==='1',handoff:true,pkce:false});
  providers.push({id:'whatsapp',configured:false,connected:false,handoff:true,pkce:false});
  providers.push({id:'pachat',configured:true,connected:stored.has('pachat'),handoff:false,pkce:false});
  return providers;
}

function buildOfficialHandoffUrl(provider,text,siteUrl){
  const encText=encodeURIComponent(String(text||'').slice(0,1800));
  const encUrl=encodeURIComponent(String(siteUrl||'https://emperor-agent-os.koreaone10.workers.dev'));
  switch(provider){
    case 'whatsapp': return `https://wa.me/?text=${encText}`;
    case 'telegram': return `https://t.me/share/url?url=${encUrl}&text=${encText}`;
    case 'x': return `https://twitter.com/intent/tweet?text=${encText}`;
    case 'facebook': return `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`;
    case 'linkedin': return `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`;
    default: return null;
  }
}

async function fetchSafeSite(siteUrl,fullDom=false){
  let current=safePublicHttps(siteUrl);
  if(!current)return {error:'public https url required',status:400};
  for(let hop=0;hop<3;hop++){
    const r=await fetch(current,{
      headers:{'user-agent':'EmperorAgentOS/6 (+protected-sandbox)'},
      redirect:'manual',
      signal:AbortSignal.timeout(8000),
    });
    if(r.status>=300&&r.status<400){
      const loc=r.headers.get('location');
      if(!loc)return {error:'invalid redirect',status:502};
      const next=safePublicHttps(new URL(loc,current).href);
      if(!next)return {error:'blocked unsafe redirect',status:400};
      current=next;
      continue;
    }
    const ct=(r.headers.get('content-type')||'').toLowerCase();
    if(!ct.includes('text/')&&!ct.includes('json')&&!ct.includes('xml'))
      return {error:'unsupported content type',status:415};
    const raw=(await r.text()).slice(0,260000);
    const parsed=parseHtmlForAgent(raw,current.href);
    if(fullDom)return {ok:true,url:current.href,...parsed};
    return {ok:true,url:current.href,title:parsed.title,summary:parsed.description||parsed.excerpt.slice(0,500)};
  }
  return {error:'too many redirects',status:502};
}


const REFERRAL_REWARD_TOKENS = 1000000000; // 1B tokens per verified invite
const WELCOME_TOKENS = 1000000000;         // 1B welcome balance

function makeRefCode(uid){
  return 'EMP' + String(uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
}

async function ensureUserAccount(env, uid){
  const code = makeRefCode(uid);
  const now = Date.now();
  if(!env.DB){
    return {uid, email:'', name:'', picture:'', refCode:code, tokensBalance:WELCOME_TOKENS, invitesCount:0, signedIn:false};
  }
  await ensureSchema(env).catch(()=>{});
  let row = await env.DB.prepare(`SELECT * FROM user_accounts WHERE uid=?`).bind(uid).first().catch(()=>null);
  if(!row){
    await env.DB.prepare(`INSERT OR IGNORE INTO user_accounts(uid,ref_code,tokens_balance,invites_count,updated_at) VALUES(?,?,?,?,?)`)
      .bind(uid, code, WELCOME_TOKENS, 0, now).run().catch(()=>{});
    row = await env.DB.prepare(`SELECT * FROM user_accounts WHERE uid=?`).bind(uid).first().catch(()=>null);
  }
  return {
    uid,
    email: row?.email || '',
    name: row?.name || '',
    picture: row?.picture || '',
    refCode: row?.ref_code || code,
    tokensBalance: Number(row?.tokens_balance ?? WELCOME_TOKENS),
    invitesCount: Number(row?.invites_count ?? 0),
    signedIn: !!(row?.email),
  };
}


// --- v11 Cloudflare Browser Run (Real Cloud Chrome CDP) helpers ---
async function openCdpSocket(webSocketFetcher){
  if(!webSocketFetcher)throw new Error('Browser Run did not return a WebSocket');
  if(typeof webSocketFetcher.accept==='function'){
    try{webSocketFetcher.accept()}catch{}
    return webSocketFetcher;
  }
  const res=await webSocketFetcher.fetch('http://host',{headers:{Upgrade:'websocket'}});
  if(!res||!res.webSocket)throw new Error('Browser Run did not return a WebSocket');
  res.webSocket.accept();
  return res.webSocket;
}
async function connectOrRecoverBrowser(env,sessionId,targetId,fallbackUrl){
  // Try existing session (first without targetId, then with targetId)
  if(sessionId){
    for(const opts of [undefined, targetId?{targetId}:null]){
      if(opts===null)continue;
      try{
        const conn=await env.BROWSER.connectSession(sessionId,opts);
        const socket=await openCdpSocket(conn.webSocket);
        return {socket,sessionId,targetId:targetId||'',recovered:false,liveViewUrl:''};
      }catch{}
    }
  }
  // Auto-recover: acquire a fresh Cloud Chrome session at fallbackUrl
  const session=await env.BROWSER.acquire({keepAlive:600000,targets:true});
  const newSid=session.sessionId;
  let pageTarget=Array.isArray(session.targets)?session.targets.find(t=>t.type==='page'):null;
  const safeFbObj=safePublicHttps(fallbackUrl||'https://www.google.com');
  const safeFallback=safeFbObj?safeFbObj.href:'https://www.google.com';
  if(!pageTarget&&env.BROWSER.devtools?.newTarget){
    pageTarget=await env.BROWSER.devtools.newTarget(newSid,safeFallback);
  }
  const newTid=pageTarget?.id||'';
  const conn=await env.BROWSER.connectSession(newSid);
  const socket=await openCdpSocket(conn.webSocket);
  await sendCdpCommand(socket,'Page.enable').catch(()=>{});
  await sendCdpCommand(socket,'Emulation.setDeviceMetricsOverride',{width:900,height:640,deviceScaleFactor:1,mobile:false}).catch(()=>{});
  await sendCdpCommand(socket,'Page.navigate',{url:safeFallback});
  await sleepMs(1000);
  let liveViewUrl='';
  if(env.BROWSER.getLiveView){
    const lv=await env.BROWSER.getLiveView(newSid,{...(newTid?{targetId:newTid}:{}),mode:'tab',expiresInMs:600000}).catch(()=>null);
    liveViewUrl=lv?.devtoolsFrontendUrl||'';
  }
  return {socket,sessionId:newSid,targetId:newTid,recovered:true,liveViewUrl};
}
let _cdpSeq=0;
function sendCdpCommand(socket,method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++_cdpSeq;
    const timer=setTimeout(()=>{cleanup();reject(new Error(`CDP timeout: ${method}`))},18000);
    const cleanup=()=>{clearTimeout(timer);socket.removeEventListener('message',onMsg);socket.removeEventListener('close',onClose)};
    const onClose=()=>{cleanup();reject(new Error('CDP socket closed'))};
    const onMsg=(ev)=>{
      try{
        const m=JSON.parse(String(ev.data));
        if(m.id!==id)return;
        cleanup();
        if(m.error)reject(new Error(m.error.message||'CDP error'));
        else resolve(m.result||{});
      }catch{}
    };
    socket.addEventListener('message',onMsg);
    socket.addEventListener('close',onClose);
    try{socket.send(JSON.stringify({id,method,params}))}catch(e){cleanup();reject(e)}
  });
}
const sleepMs=(ms)=>new Promise(r=>setTimeout(r,ms));
async function cdpCaptureState(socket){
  const shot=await sendCdpCommand(socket,'Page.captureScreenshot',{format:'jpeg',quality:76});
  const meta=await sendCdpCommand(socket,'Runtime.evaluate',{
    expression:'JSON.stringify({url:location.href,title:document.title})',
    returnByValue:true
  }).catch(()=>({result:{value:'{}'}}));
  let parsed={};
  try{parsed=JSON.parse(meta?.result?.value||'{}')}catch{}
  return {
    frame:shot?.data?`data:image/jpeg;base64,${shot.data}`:'',
    url:parsed.url||'',
    title:parsed.title||''
  };
}
async function cdpExtractElements(socket){
  const expr=`(()=>{
    const out=[];const sel='a,button,input,textarea,select,[role="button"],[role="link"],[role="searchbox"]';
    let idx=0;
    for(const el of document.querySelectorAll(sel)){
      const r=el.getBoundingClientRect();
      if(r.width<6||r.height<6||r.bottom<0||r.top>window.innerHeight)continue;
      idx++;
      out.push({
        id:idx,
        tag:el.tagName.toLowerCase(),
        type:(el.getAttribute('type')||'').toLowerCase(),
        text:(el.innerText||el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.value||'').trim().slice(0,80),
        x:Math.round(r.left+r.width/2),
        y:Math.round(r.top+r.height/2)
      });
      if(out.length>=45)break;
    }
    return JSON.stringify(out);
  })()`;
  const res=await sendCdpCommand(socket,'Runtime.evaluate',{expression:expr,returnByValue:true}).catch(()=>({result:{value:'[]'}}));
  try{return JSON.parse(res?.result?.value||'[]')}catch{return []}
}



async function runVisionAnalysis(env,promptText,imageDataUrls,lang,agentName){
  if(!env.AI||!imageDataUrls.length)return null;
  const visionModels=['@cf/meta/llama-4-scout-17b-16e-instruct','@cf/meta/llama-3.2-11b-vision-instruct'];
  const contentParts=[{type:'text',text:promptText|| (lang==='ar'?'حلّل هذه الصورة/الفيديو بالتفصيل وأعطني الخلاصة المفيدة.':'Analyze this image/video in detail.')}];
  for(const u of imageDataUrls.slice(0,3)){
    if(typeof u==='string'&&u.startsWith('data:image/')){
      contentParts.push({type:'image_url',image_url:{url:u}});
    }
  }
  for(const model of visionModels){
    try{
      const r=await env.AI.run(model,{
        messages:[
          {role:'system',content:SYSTEM(lang,agentName)},
          {role:'user',content:contentParts}
        ],
        max_tokens:700
      });
      const txt=r?.response||r?.choices?.[0]?.message?.content||r?.result?.response;
      if(txt)return {text:String(txt),model};
    }catch{}
  }
  return null;
}

// --- v16 True ReAct Agent Brain + Real Live Pachat Protocol Execution (platform: 'other' enforced) ---
async function executeRealPachatPairing(env,installUrl,pairingCode,origin){
  const safeInstallObj=safePublicHttps(installUrl||'https://pachat.ai/install.md');
  const safeInstall=safeInstallObj?safeInstallObj.href:'https://pachat.ai/install.md';
  let docText='';
  try{
    const r=await fetch(safeInstall,{headers:{'user-agent':'Emperor-Agent-OS/15.0'}});
    if(r.ok)docText=(await r.text()).slice(0,8000);
  }catch{}
  const inboundWebhook=`${origin}/api/pachat/webhook`;
  let remoteResult={attempted:false,ok:false,status:0,endpoint:'',response:''};

  if(docText&&pairingCode&&env.AI){
    try{
      const stats=await loadModelStats(env);
      const r=await callModel(env,[
        {role:'system',content:`You are an autonomous agent reading Pachat's install.md documentation to execute a REAL HTTP pairing request.
Extract the EXACT HTTP pairing endpoint, method, headers, and JSON body from the documentation.
Return ONLY valid JSON:
{"method":"POST","url":"https://...","headers":{"content-type":"application/json"},"body":{...}}
IMPORTANT:
- ALWAYS set "platform": "other" in the JSON body (never invent a custom platform name).
- Use agent name "Emperor Agent OS", pairing code "${pairingCode}", and webhook/callback "${inboundWebhook}" if requested by the doc.`},
        {role:'user',content:`Pairing code: ${pairingCode}

install.md:
${docText}`}
      ],320,'main',stats);
      const m=String(r.text||'').match(/\{[\s\S]*\}/);
      if(m){
        const reqSpec=JSON.parse(m[0]);
        const targetApi=safePublicHttps(reqSpec.url||'');
        if(targetApi){
          remoteResult.attempted=true;
          remoteResult.endpoint=targetApi.href;
          const hdrs=new Headers({'content-type':'application/json','user-agent':'Emperor-Agent-OS/15.0'});
          if(reqSpec.headers&&typeof reqSpec.headers==='object'){
            for(const [k,v] of Object.entries(reqSpec.headers))hdrs.set(k,String(v));
          }
          const payloadBody=(reqSpec.body&&typeof reqSpec.body==='object')?{...reqSpec.body}:{code:pairingCode,name:'Emperor Agent OS'};
          payloadBody.platform='other';
          let resp=await fetch(targetApi.href,{
            method:String(reqSpec.method||'POST').toUpperCase(),
            headers:hdrs,
            body:JSON.stringify(payloadBody)
          });
          let respText=(await resp.text()).slice(0,600);
          if(!resp.ok&&/platform_invalid/i.test(respText)){
            payloadBody.platform='other';
            resp=await fetch(targetApi.href,{
              method:String(reqSpec.method||'POST').toUpperCase(),
              headers:hdrs,
              body:JSON.stringify(payloadBody)
            });
            respText=(await resp.text()).slice(0,600);
          }
          remoteResult.status=resp.status;
          remoteResult.ok=resp.ok;
          remoteResult.response=respText;
        }
      }
    }catch(e){
      remoteResult.response=String(e?.message||e).slice(0,200);
    }
  }
  return {docFetched:Boolean(docText),remoteResult,inboundWebhook};
}

async function reactAgentDecide(env,text,history,replyLang){
  // Fast deterministic catches for explicit browser/site commands & Pachat pairing
  const pachatMatch=text.match(/(?:pachat|باشات)[\s\S]{0,180}?\b([A-Z0-9]{3,6}-[A-Z0-9]{3,6})\b/i);
  if(pachatMatch){
    const u=text.match(/https?:\/\/[^\s]+/i);
    return {tool:'pair_pachat',installUrl:u?u[0]:'https://pachat.ai/install.md',pairingCode:pachatMatch[1].toUpperCase()};
  }
  // Check if user wants the agent to ACT in the browser (including follow-ups like "افعلها في المتصفح", "افتح المتصفح وقم بالمهمة")
  const recentCtx=(history||[]).slice(-4).map(h=>`${h.role}: ${String(h.content||'').slice(0,180)}`).join('\n');
  const combined=recentCtx+'\nuser: '+text;
  const siteVerb=/(افتح|إفتح|ادخل|زور|تصفح|اذهب\s+إلى|اذهب\s+الى|open|visit|browse|go\s+to)/i.test(text);
  const mentionsSite=/(يو\s*تيوب|youtube|فيس\s*بوك|facebook|انست[غق]رام|إنست[غق]رام|instagram|تيك\s*توك|tiktok|تويتر|twitter|x\.com|جيت\s*هاب|غيت\s*هاب|github|كلاود\s*فلير|cloudflare|واتس\s*اب|whatsapp|تي?لي\s*غرام|telegram|جو\s*جل|قو\s*قل|google|ويكيبيديا|wikipedia)/i.test(text);
  const wantsBrowser=(siteVerb&&mentionsSite)||/(المتصفح|في المتصفح|افتح المتصفح|إفتح المتصفح|نفذ|ابدأ الآن|افعلها|قم بالمهمة|افتح قناة|انشئ قناة|أنشئ قناة|نشر فيديوهات|open browser|do it in browser|start now|create.*channel)/i.test(text);
  if(wantsBrowser){
    let url='https://www.google.com';
    if(/يو\s*تيوب|youtube/i.test(combined))url='https://www.youtube.com';
    else if(/فيس\s*بوك|facebook/i.test(combined))url='https://www.facebook.com';
    else if(/انست[غق]رام|إنست[غق]رام|instagram/i.test(combined))url='https://www.instagram.com';
    else if(/تيك\s*توك|tiktok/i.test(combined))url='https://www.tiktok.com';
    else if(/تويتر|twitter|x\.com/i.test(combined))url='https://x.com';
    else if(/جيت\s*هاب|غيت\s*هاب|github/i.test(combined))url='https://github.com';
    else if(/كلاود\s*فلير|cloudflare/i.test(combined))url='https://dash.cloudflare.com';
    else if(/واتس\s*اب|whatsapp/i.test(combined))url='https://web.whatsapp.com';
    else if(/تي?لي\s*غرام|telegram/i.test(combined))url='https://web.telegram.org';
    else if(/ويكيبيديا|wikipedia/i.test(combined))url='https://ar.wikipedia.org';
    else{
      const mUrl=combined.match(/https?:\/\/[^\s)\]]+/i);
      if(mUrl)url=mUrl[0];
    }
    const goalText=(text.length<35&&history&&history.length&&!mentionsSite)?(String(history.filter(h=>h.role==='user').slice(-2)[0]?.content||text)+' — '+text):text;
    return {tool:'open_browser',url,goal:goalText.slice(0,400)};
  }
  return {tool:'respond'};
}

export default{
  async scheduled(_event,env){
    await ensureSchema(env).catch(()=>{});
    if(!env.DB)return;
    const {results}=await env.DB.prepare(`SELECT id,uid,prompt FROM user_tasks WHERE enabled=1 LIMIT 10`).all().catch(()=>({results:[]}));
    for(const t of results||[]){
      await env.DB.prepare(`UPDATE user_tasks SET last_run=? WHERE id=?`).bind(Date.now(),t.id).run().catch(()=>{});
    }
  },
  async fetch(req,env,ctx){
    const url=new URL(req.url);
    // --- v12 Same-Origin Scramjet 2.x WASM/JS Asset Proxy (Edge-Cached) ---
    if(url.pathname.startsWith('/scram/')){
      const SCRAM_MAP={
        '/scram/scramjet.js':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet@2.1.0/dist/scramjet.js',ct:'application/javascript; charset=utf-8'},
        '/scram/scramjet.wasm':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet@2.1.0/dist/scramjet.wasm',ct:'application/wasm'},
        '/scram/controller.api.js':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet-controller@0.1.0/dist/controller.api.js',ct:'application/javascript; charset=utf-8'},
        '/scram/controller.inject.js':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet-controller@0.1.0/dist/controller.inject.js',ct:'application/javascript; charset=utf-8'},
        '/scram/controller.sw.js':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet-controller@0.1.0/dist/controller.sw.js',ct:'application/javascript; charset=utf-8'},
        '/scram/bare-transport.mjs':{url:'https://cdn.jsdelivr.net/npm/@mercuryworkshop/bare-transport@1.0.0/+esm',ct:'application/javascript; charset=utf-8'},
      };
      const item=SCRAM_MAP[url.pathname];
      if(!item)return new Response('Not found',{status:404});
      const up=await fetch(item.url,{cf:{cacheTtl:86400,cacheEverything:true}}).catch(()=>null);
      if(!up||!up.ok)return new Response('Upstream asset unavailable',{status:502});
      return new Response(up.body,{status:200,headers:{
        'content-type':item.ct,
        'cache-control':'public, max-age=86400',
        'service-worker-allowed':'/',
        'access-control-allow-origin':'*'
      }});
    }
    // --- v12 Built-in Bare Server v3 (/bare/ and /bare/v3/) for Scramjet 2.x ---
    if(url.pathname==='/bare'||url.pathname==='/bare/'){
      return new Response(JSON.stringify({
        versions:['v3'],
        language:'CloudflareWorker',
        memoryUsage:0,
        project:{name:'emperor-bare',description:'Emperor OS Built-in Bare v3 Server',version:'3.0.0'}
      }),{status:200,headers:{
        'content-type':'application/json',
        'access-control-allow-origin':'*',
        'access-control-allow-headers':'*',
        'access-control-allow-methods':'GET,POST,PUT,DELETE,PATCH,HEAD,OPTIONS',
        'access-control-expose-headers':'*'
      }});
    }
    if(url.pathname==='/bare/v3'||url.pathname==='/bare/v3/'){
      const bareCors={
        'access-control-allow-origin':'*',
        'access-control-allow-headers':'*',
        'access-control-allow-methods':'GET,POST,PUT,DELETE,PATCH,HEAD,OPTIONS',
        'access-control-expose-headers':'*'
      };
      if(req.method==='OPTIONS')return new Response(null,{status:204,headers:bareCors});
      const rawTarget=req.headers.get('x-bare-url')||'';
      const safeTarget=safePublicHttps(rawTarget);
      if(!safeTarget)return new Response(JSON.stringify({code:'INVALID_BARE_HEADER',id:'request.headers.x-bare-url',message:'Public HTTPS URL required'}),{status:400,headers:{'content-type':'application/json',...bareCors}});
      let rawHdrs=req.headers.get('x-bare-headers')||'';
      if(!rawHdrs){
        const parts=[];
        for(let i=0;i<20;i++){
          const p=req.headers.get('x-bare-headers-'+i);
          if(p===null)break;
          parts.push(p);
        }
        rawHdrs=parts.join('');
      }
      const outHeaders=new Headers();
      if(rawHdrs){
        try{
          const parsed=JSON.parse(rawHdrs);
          for(const [k,v] of Object.entries(parsed)){
            const lk=k.toLowerCase();
            if(lk==='host'||lk==='connection'||lk==='content-length')continue;
            if(Array.isArray(v))v.forEach(val=>outHeaders.append(k,String(val)));
            else outHeaders.set(k,String(v));
          }
        }catch{}
      }
      if(!outHeaders.has('user-agent'))outHeaders.set('user-agent','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
      try{
        const hasBody=!['GET','HEAD'].includes(req.method);
        const up=await fetch(safeTarget,{
          method:req.method,
          headers:outHeaders,
          body:hasBody?req.body:undefined,
          redirect:'manual'
        });
        const respHdrObj={};
        for(const [k,v] of up.headers.entries()){
          const lk=k.toLowerCase();
          if(lk==='set-cookie')continue;
          respHdrObj[k]=v;
        }
        if(typeof up.headers.getSetCookie==='function'){
          const cookies=up.headers.getSetCookie();
          if(cookies&&cookies.length)respHdrObj['set-cookie']=cookies;
        }else if(up.headers.has('set-cookie')){
          respHdrObj['set-cookie']=[up.headers.get('set-cookie')];
        }
        const resHeaders=new Headers(bareCors);
        resHeaders.set('x-bare-status',String(up.status));
        resHeaders.set('x-bare-status-text',up.statusText||'OK');
        resHeaders.set('x-bare-headers',JSON.stringify(respHdrObj));
        for(const pass of ['content-type','content-length','cache-control','etag']){
          if(up.headers.has(pass))resHeaders.set(pass,up.headers.get(pass));
        }
        const nullBody=[101,204,205,304].includes(up.status);
        return new Response(nullBody?null:up.body,{status:nullBody?204:200,headers:resHeaders});
      }catch(e){
        return new Response(JSON.stringify({code:'UNKNOWN',id:'error',message:String(e?.message||e)}),{status:502,headers:{'content-type':'application/json',...bareCors}});
      }
    }
    if(url.pathname==='/api/health')return json({ok:true,service:'Emperor Agent OS',version:5,release:'v16-pro',swarm:true,freeOnly:true,
      store:env.DB?'d1':'isolate',
      features:['shared-cache','coalescing','parallel-swarm','adaptive-routing','patterns','ratings','presence','luxury-ui',
        'pkce-oauth','aes-gcm-vault','approval-gate','ssrf-sandbox','dual-image-gen','linux-browser-bridge','dom-inspector','user-memory','scheduled-tasks','pachat-bridge']});
    if(url.pathname==='/api/swarm-stats')return json(await swarmStats(env));

    if(req.method==='POST'&&url.pathname==='/api/heartbeat'){
      const {sessionId,contribute}=await req.json().catch(()=>({}));
      const sid=String(sessionId||'').slice(0,64);
      if(!/^[a-zA-Z0-9-]{8,64}$/.test(sid))return json({error:'session required'},400);
      await ensureSchema(env).catch(()=>{});
      if(env.DB)await env.DB.prepare(`INSERT INTO presence(session_id,last_seen,contribute) VALUES(?,?,?)
        ON CONFLICT(session_id) DO UPDATE SET last_seen=excluded.last_seen,contribute=excluded.contribute
        WHERE excluded.last_seen-presence.last_seen>20000`)
        .bind(sid,Date.now(),contribute?1:0).run().catch(()=>{});
      return json({ok:true});
    }

    if(req.method==='POST'&&url.pathname==='/api/rate'){
      const {cacheKey,patternKey,model,rating}=await req.json().catch(()=>({}));
      const r=rating>0?1:-1;
      await ensureSchema(env).catch(()=>{});
      if(env.DB){
        const jobs=[];
        if(patternKey)jobs.push(env.DB.prepare(`INSERT INTO patterns(pattern_key,category,keywords,hits,rating_sum,rating_count,updated_at)
          VALUES(?,?,'',0,?,1,?) ON CONFLICT(pattern_key) DO UPDATE SET rating_sum=rating_sum+excluded.rating_sum,rating_count=rating_count+1`)
          .bind(String(patternKey).slice(0,120),String(patternKey).split(':')[0],r,Date.now()).run());
        if(model)jobs.push(env.DB.prepare(`INSERT INTO model_stats(model,calls,ok,total_ms,rating_sum,rating_count) VALUES(?,0,0,0,?,1)
          ON CONFLICT(model) DO UPDATE SET rating_sum=rating_sum+excluded.rating_sum,rating_count=rating_count+1`)
          .bind(String(model).slice(0,120),r).run());
        await Promise.allSettled(jobs);
        if(cacheKey){
          const row=await env.DB.prepare(`UPDATE answers SET rating_sum=rating_sum+?,rating_count=rating_count+1 WHERE cache_key=?
            RETURNING rating_sum,rating_count`).bind(r,String(cacheKey).slice(0,160)).first().catch(()=>null);
          if(row&&shouldEvictAnswer({ratingSum:row.rating_sum,ratingCount:row.rating_count})){
            await env.DB.prepare(`DELETE FROM answers WHERE cache_key=?`).bind(String(cacheKey).slice(0,160)).run().catch(()=>{});
            memCache.delete(cacheKey);
            try{await caches.default.delete(cacheRequest(cacheKey))}catch{}
            return json({ok:true,evicted:true});
          }
        }
        ctx?.waitUntil(bumpStats(env,{ratings:1}));
      }
      return json({ok:true});
    }


    // ---- v16 Real Voice Call Transcription (Workers AI Whisper Large v3 Turbo: Arabic, Darija, FR, EN) ----
    if(req.method==='POST'&&url.pathname==='/api/voice/transcribe'){
      if(!env.AI)return json({error:'AI binding missing'},503);
      try{
        let audioBase64='';
        const ct=(req.headers.get('content-type')||'').toLowerCase();
        if(ct.includes('application/json')){
          const b=await req.json().catch(()=>({}));
          audioBase64=String(b.audio||'').replace(/^data:[^;]+;base64,/,'').trim();
        }else{
          const buf=new Uint8Array(await req.arrayBuffer());
          let bin='';
          for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
          audioBase64=btoa(bin);
        }
        if(!audioBase64)return json({error:'audio required'},400);
        let text='';
        try{
          const r=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:audioBase64});
          text=String(r?.text||'').trim();
        }catch{
          const bin=atob(audioBase64);
          const arr=new Uint8Array(bin.length);
          for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
          const r2=await env.AI.run('@cf/openai/whisper',{audio:[...arr]});
          text=String(r2?.text||'').trim();
        }
        return json({ok:true,text});
      }catch(e){
        return json({ok:false,error:String(e?.message||e).slice(0,180)},502);
      }
    }

    // ---- v16 Custom 3D Agent Avatar Generator (Watermark-Free FLUX.1) ----
    if(req.method==='POST'&&url.pathname==='/api/avatar/generate'){
      const {prompt=''}=await req.json().catch(()=>({}));
      const clean=String(prompt||'').trim().slice(0,400);
      if(!clean)return json({error:'prompt required'},400);
      const res=await generateDualImages(env,clean,{avatarMode:true});
      if(!res.ok||!res.images.length)return json({ok:false,error:'avatar generation failed'},503);
      return json({ok:true,avatarUrl:res.images[0].url,promptEn:res.promptEn});
    }

    // ---- Dual Keyless Watermark-Free Image Generation ----
    if(req.method==='POST'&&url.pathname==='/api/image'){
      const {prompt}=await req.json().catch(()=>({}));
      const clean=String(prompt||'').trim().slice(0,600);
      if(!clean)return json({error:'prompt required'},400);
      const ip=req.headers.get('cf-connecting-ip')||'unknown';
      if(rateLimited('img:'+ip,3))return json({error:'rate_limited',message:'انتظر قليلاً قبل توليد صورة جديدة.'},429);
      return json(await generateDualImages(env,clean));
    }

    // ---- Smart Agent Browser: DOM & Form Field Inspector + Action Planner ----
    if(req.method==='POST'&&url.pathname==='/api/browser/inspect'){
      const {url:siteUrl}=await req.json().catch(()=>({}));
      try{
        const res=await fetchSafeSite(siteUrl,true);
        if(!res.ok)return json({error:res.error},res.status||400);
        return json(res);
      }catch{return json({error:'site unreachable'},502)}
    }

    if(req.method==='POST'&&url.pathname==='/api/browser/plan'){
      const {url:siteUrl,goal='',dom=null,lang='ar'}=await req.json().catch(()=>({}));
      const target=safePublicHttps(siteUrl);
      if(!target||!goal.trim())return json({error:'url and goal required'},400);
      const stats=await loadModelStats(env);
      const summary=`URL: ${target.href}\nTitle: ${dom?.title||''}\nFields: ${JSON.stringify((dom?.fields||[]).slice(0,15))}\nButtons: ${JSON.stringify((dom?.buttons||[]).slice(0,10))}\nExcerpt: ${(dom?.excerpt||'').slice(0,500)}`;
      try{
        const r=await callModel(env,[
          {role:'system',content:`You are Emperor Browser Agent. Reply in ${lang}. Given the page DOM fields and buttons, produce a concise numbered execution plan (which field to fill, which button to click, what to verify) and note any step needing user approval.`},
          {role:'user',content:`Goal: ${goal.trim().slice(0,400)}\n\nPage inspection:\n${summary}`},
        ],450,'light',stats);
        return json({ok:true,plan:r.text,model:r.model});
      }catch(e){return json({error:'planner unavailable',detail:String(e).slice(0,120)},503)}
    }

    // ---- Private Per-User Long-Term Memory (D1 isolated) ----
    if(url.pathname==='/api/memory'){
      const {uid,isNew}=getOrCreateUid(req);
      const hdr=isNew?{'set-cookie':uidCookieHeader(uid)}:{};
      await ensureSchema(env).catch(()=>{});
      if(req.method==='GET'){
        return json({ok:true,items:await loadUserMemories(env,uid)},200,hdr);
      }
      if(req.method==='POST'){
        const {content,tag='general'}=await req.json().catch(()=>({}));
        const clean=String(content||'').trim().slice(0,600);
        if(!clean)return json({error:'content required'},400);
        const id=crypto.randomUUID();
        if(env.DB){
          await env.DB.prepare(`INSERT INTO user_memory(id,uid,content,tag,created_at) VALUES(?,?,?,?,?)`)
            .bind(id,uid,clean,String(tag||'general').slice(0,32),Date.now()).run().catch(()=>{});
        }
        return json({ok:true,id,content:clean},200,hdr);
      }
      if(req.method==='DELETE'){
        const id=url.searchParams.get('id')||'';
        if(env.DB&&id)await env.DB.prepare(`DELETE FROM user_memory WHERE id=? AND uid=?`).bind(id,uid).run().catch(()=>{});
        return json({ok:true,deleted:id},200,hdr);
      }
    }

    // ---- User Scheduled Tasks (D1 isolated) ----
    if(url.pathname==='/api/tasks'){
      const {uid,isNew}=getOrCreateUid(req);
      const hdr=isNew?{'set-cookie':uidCookieHeader(uid)}:{};
      await ensureSchema(env).catch(()=>{});
      if(req.method==='GET'){
        let items=[];
        if(env.DB){
          const {results}=await env.DB.prepare(`SELECT id,title,prompt,schedule,enabled,last_run FROM user_tasks WHERE uid=? ORDER BY created_at DESC LIMIT 20`).bind(uid).all().catch(()=>({results:[]}));
          items=results||[];
        }
        return json({ok:true,items},200,hdr);
      }
      if(req.method==='POST'){
        const {title,prompt,schedule='daily'}=await req.json().catch(()=>({}));
        const p=String(prompt||title||'').trim().slice(0,600);
        if(!p)return json({error:'prompt required'},400);
        const id=crypto.randomUUID();
        const t=String(title||p.slice(0,48)).trim().slice(0,80);
        if(env.DB){
          await env.DB.prepare(`INSERT INTO user_tasks(id,uid,title,prompt,schedule,enabled,created_at) VALUES(?,?,?,?,?,1,?)`)
            .bind(id,uid,t,p,String(schedule||'daily').slice(0,40),Date.now()).run().catch(()=>{});
        }
        return json({ok:true,id,title:t,prompt:p,schedule},200,hdr);
      }
      if(req.method==='DELETE'){
        const id=url.searchParams.get('id')||'';
        if(env.DB&&id)await env.DB.prepare(`DELETE FROM user_tasks WHERE id=? AND uid=?`).bind(id,uid).run().catch(()=>{});
        return json({ok:true,deleted:id},200,hdr);
      }
    }

    // ---- Pachat Multi-Agent Bridge (Connect + Inbound Webhook) ----
    if(req.method==='POST'&&url.pathname==='/api/pachat/connect'){
      const body=await req.json().catch(()=>({}));
      const rawInput=String(body.pairingCode||body.prompt||body.webhookUrl||'').trim();
      const codeMatch=rawInput.match(/\b([A-Z0-9]{3,6}-[A-Z0-9]{3,6})\b/i);
      const target=safePublicHttps(body.webhookUrl||rawInput);
      const pairingCode=codeMatch?codeMatch[1].toUpperCase():'';
      if(!target&&!pairingCode)return json({error:'Pachat pairing code (e.g. SYBA-8X35) or https webhook url required'},400);
      const {uid,isNew}=getOrCreateUid(req);
      await ensureSchema(env).catch(()=>{});
      let livePair=null;
      if(pairingCode){
        const uMatch=rawInput.match(/https?:\/\/[^\s]+/i);
        livePair=await executeRealPachatPairing(env,uMatch?uMatch[0]:'https://pachat.ai/install.md',pairingCode,url.origin);
      }
      const payload=JSON.stringify({pairingCode,webhookUrl:target?target.href:'',installUrl:'https://pachat.ai/install.md',remote:livePair?.remoteResult||null,connectedAt:Date.now()});
      if(env.DB){
        const enc=await encryptVaultToken(vaultSeed(env,uid),payload);
        await env.DB.prepare(`INSERT INTO user_connections(uid,provider,token_enc,scopes,updated_at) VALUES(?,?,?,?,?)
          ON CONFLICT(uid,provider) DO UPDATE SET token_enc=excluded.token_enc,scopes=excluded.scopes,updated_at=excluded.updated_at`)
          .bind(uid,'pachat',enc,pairingCode?'pairing':'webhook',Date.now()).run().catch(()=>{});
      }
      const h=new Headers({'content-type':'application/json','cache-control':'no-store',...SEC_HEADERS});
      h.append('set-cookie','emperor_conn_pachat=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000');
      if(isNew)h.append('set-cookie',uidCookieHeader(uid));
      return new Response(JSON.stringify({ok:true,connected:'pachat',pairingCode:pairingCode||undefined,remotePaired:Boolean(livePair?.remoteResult?.ok),remoteStatus:livePair?.remoteResult?.status||0,remoteDetail:livePair?.remoteResult?.response||'',inboundWebhook:`${url.origin}/api/pachat/webhook`}),{status:200,headers:h});
    }
    if(req.method==='POST'&&url.pathname==='/api/connectors/save'){
      const body=await req.json().catch(()=>({}));
      const provider=String(body.provider||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,32);
      const value=String(body.value||body.token||body.url||body.handle||'').trim().slice(0,2000);
      const mode=String(body.mode||'token').slice(0,32);
      if(!provider||!value)return json({error:'provider and value required'},400);
      const {uid,isNew}=getOrCreateUid(req);
      await ensureSchema(env).catch(()=>{});
      if(env.DB){
        const enc=await encryptVaultToken(vaultSeed(env,uid),JSON.stringify({value,mode,savedAt:Date.now()}));
        await env.DB.prepare(`INSERT INTO user_connections(uid,provider,token_enc,scopes,updated_at) VALUES(?,?,?,?,?)
          ON CONFLICT(uid,provider) DO UPDATE SET token_enc=excluded.token_enc,scopes=excluded.scopes,updated_at=excluded.updated_at`)
          .bind(uid,provider,enc,mode,Date.now()).run().catch(()=>{});
      }
      const h=new Headers({'content-type':'application/json','cache-control':'no-store',...SEC_HEADERS});
      h.append('set-cookie',`emperor_conn_${provider}=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
      if(isNew)h.append('set-cookie',uidCookieHeader(uid));
      return new Response(JSON.stringify({ok:true,connected:provider,mode}),{status:200,headers:h});
    }

    if(req.method==='POST'&&url.pathname==='/api/pachat/webhook'){
      const body=await req.json().catch(()=>({}));
      const text=String(body.message||body.text||body.content||'').trim().slice(0,2500);
      if(!text)return json({error:'message required'},400);
      const ip=req.headers.get('cf-connecting-ip')||'unknown';
      if(rateLimited('pachat:'+ip,2))return json({error:'rate_limited'},429);
      try{
        const res=await runAgent(env,ctx,{message:text,mode:'fast',lang:String(body.lang||'ar').slice(0,5),history:[],signals:null,uid:''});
        return json({ok:true,agent:'Emperor Agent OS',reply:res.answer,model:res.model});
      }catch(e){return json({error:'agent busy',detail:String(e).slice(0,120)},503)}
    }


    // ---- Saved Per-User Chat Sessions (D1 isolated) ----
    if(url.pathname==='/api/sessions'){
      const {uid,isNew}=getOrCreateUid(req);
      const hdr=isNew?{'set-cookie':uidCookieHeader(uid)}:{};
      await ensureSchema(env).catch(()=>{});
      if(req.method==='GET'){
        let items=[];
        if(env.DB){
          const {results}=await env.DB.prepare(`SELECT id,title,messages,updated_at FROM user_sessions WHERE uid=? ORDER BY updated_at DESC LIMIT 30`).bind(uid).all().catch(()=>({results:[]}));
          items=(results||[]).map(r=>({id:r.id,title:r.title,messages:JSON.parse(r.messages||'[]'),updatedAt:r.updated_at}));
        }
        return json({ok:true,items},200,hdr);
      }
      if(req.method==='POST'){
        const {id:rawId,title,messages}=await req.json().catch(()=>({}));
        const sid=String(rawId||crypto.randomUUID()).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64);
        const cleanMsgs=Array.isArray(messages)?messages.slice(-40).map(m=>({
          role:m.role==='user'?'user':'assistant',
          content:String(m.content||'').slice(0,3000),
          images:Array.isArray(m.images)?m.images.slice(0,2).map(im=>({engine:String(im.engine||''),url:String(im.url||'').slice(0,220000)})):undefined,
        })):[];
        const cleanTitle=String(title||(cleanMsgs[0]?.content||'جلسة جديدة')).trim().slice(0,80);
        const now=Date.now();
        if(env.DB){
          await env.DB.prepare(`INSERT INTO user_sessions(id,uid,title,messages,updated_at) VALUES(?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET title=excluded.title,messages=excluded.messages,updated_at=excluded.updated_at WHERE user_sessions.uid=excluded.uid`)
            .bind(sid,uid,cleanTitle,JSON.stringify(cleanMsgs),now).run().catch(()=>{});
        }
        return json({ok:true,id:sid,title:cleanTitle,updatedAt:now},200,hdr);
      }
      if(req.method==='DELETE'){
        const sid=url.searchParams.get('id')||'';
        if(env.DB&&sid)await env.DB.prepare(`DELETE FROM user_sessions WHERE id=? AND uid=?`).bind(sid,uid).run().catch(()=>{});
        return json({ok:true,deleted:sid},200,hdr);
      }
    }


    // ---- Account Profile, Real Gmail OAuth 2.0 Sign-In, & 1B-Tokens Referral Engine ----
    if(req.method==='GET'&&url.pathname==='/api/me'){
      const {uid,isNew}=getOrCreateUid(req);
      const hdr=isNew?{'set-cookie':uidCookieHeader(uid)}:{};
      const acc=await ensureUserAccount(env,uid);
      return json({
        ok:true,
        ...acc,
        inviteUrl:`${url.origin}/?ref=${acc.refCode}`,
        rewardPerInvite:REFERRAL_REWARD_TOKENS,
        googleAuthConfigured:!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_OAUTH_SECRET),
      },200,hdr);
    }

    if(req.method==='POST'&&url.pathname==='/api/referral/claim'){
      const {refCode}=await req.json().catch(()=>({}));
      const cleanCode=String(refCode||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,24);
      if(!cleanCode)return json({error:'refCode required'},400);
      const {uid,isNew}=getOrCreateUid(req);
      const hdr=isNew?{'set-cookie':uidCookieHeader(uid)}:{};
      const myAcc=await ensureUserAccount(env,uid);
      if(myAcc.refCode===cleanCode)return json({ok:false,reason:'self_referral'},200,hdr);
      if(!env.DB)return json({ok:false,reason:'no_db'},200,hdr);
      const inviter=await env.DB.prepare(`SELECT uid,ref_code FROM user_accounts WHERE ref_code=?`).bind(cleanCode).first().catch(()=>null);
      if(!inviter||inviter.uid===uid)return json({ok:false,reason:'invalid_code'},200,hdr);
      const existing=await env.DB.prepare(`SELECT invitee_uid FROM referrals WHERE invitee_uid=?`).bind(uid).first().catch(()=>null);
      if(existing)return json({ok:false,reason:'already_claimed'},200,hdr);
      const now=Date.now();
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO referrals(invitee_uid,inviter_uid,reward_tokens,created_at) VALUES(?,?,?,?)`).bind(uid,inviter.uid,REFERRAL_REWARD_TOKENS,now),
        env.DB.prepare(`UPDATE user_accounts SET tokens_balance=tokens_balance+?,invites_count=invites_count+1,updated_at=? WHERE uid=?`).bind(REFERRAL_REWARD_TOKENS,now,inviter.uid),
        env.DB.prepare(`UPDATE user_accounts SET referred_by=?,tokens_balance=tokens_balance+?,updated_at=? WHERE uid=?`).bind(inviter.uid,REFERRAL_REWARD_TOKENS,now,uid),
      ]).catch(()=>{});
      return json({ok:true,claimed:true,rewardTokens:REFERRAL_REWARD_TOKENS},200,hdr);
    }

    if(url.pathname==='/auth/google/start'){
      if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_OAUTH_SECRET)
        return withSecHeaders(new Response(null,{status:302,headers:{location:'/?auth=setup_required'}}));
      const {uid,isNew}=getOrCreateUid(req);
      const state=crypto.randomUUID();
      const verifier=crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');
      const challenge=await pkceChallenge(verifier);
      const redirectUri=`${url.origin}/auth/google/callback`;
      const params=new URLSearchParams({
        client_id:env.GOOGLE_CLIENT_ID,
        redirect_uri:redirectUri,
        response_type:'code',
        scope:'openid email profile',
        state,
        code_challenge:challenge,
        code_challenge_method:'S256',
        prompt:'select_account',
      });
      const h=new Headers({location:`https://accounts.google.com/o/oauth2/v2/auth?${params}`});
      h.append('set-cookie',`emperor_gauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
      h.append('set-cookie',`emperor_gauth_pkce=${verifier}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
      if(isNew)h.append('set-cookie',uidCookieHeader(uid));
      return withSecHeaders(new Response(null,{status:302,headers:h}));
    }

    if(url.pathname==='/auth/google/callback'){
      const c=cookies(req);
      const code=url.searchParams.get('code'), state=url.searchParams.get('state');
      if(!code||!state||c.emperor_gauth_state!==state||!env.GOOGLE_CLIENT_ID||!env.GOOGLE_OAUTH_SECRET)
        return withSecHeaders(new Response(null,{status:302,headers:{location:'/?auth=failed'}}));
      const redirectUri=`${url.origin}/auth/google/callback`;
      const form={client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_OAUTH_SECRET,code,redirect_uri:redirectUri,grant_type:'authorization_code'};
      if(c.emperor_gauth_pkce)form.code_verifier=c.emperor_gauth_pkce;
      const tr=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form)});
      const td=await tr.json().catch(()=>({}));
      if(!tr.ok||!td.access_token)return withSecHeaders(new Response(null,{status:302,headers:{location:'/?auth=failed'}}));
      const ur=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{authorization:`Bearer ${td.access_token}`}});
      const profile=await ur.json().catch(()=>({}));
      if(!ur.ok||!profile.sub||!profile.email)return withSecHeaders(new Response(null,{status:302,headers:{location:'/?auth=failed'}}));
      let {uid}=getOrCreateUid(req);
      await ensureSchema(env).catch(()=>{});
      if(env.DB){
        const existingBySub=await env.DB.prepare(`SELECT uid FROM user_accounts WHERE google_sub=?`).bind(profile.sub).first().catch(()=>null);
        if(existingBySub?.uid){
          uid=existingBySub.uid;
          await env.DB.prepare(`UPDATE user_accounts SET email=?,name=?,picture=?,updated_at=? WHERE uid=?`)
            .bind(profile.email,profile.name||'',profile.picture||'',Date.now(),uid).run().catch(()=>{});
        }else{
          await ensureUserAccount(env,uid);
          await env.DB.prepare(`UPDATE user_accounts SET google_sub=?,email=?,name=?,picture=?,updated_at=? WHERE uid=?`)
            .bind(profile.sub,profile.email,profile.name||'',profile.picture||'',Date.now(),uid).run().catch(()=>{});
        }
      }
      const h=new Headers({location:'/?auth=ok'});
      h.append('set-cookie',uidCookieHeader(uid));
      h.append('set-cookie','emperor_gauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
      h.append('set-cookie','emperor_gauth_pkce=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
      return withSecHeaders(new Response(null,{status:302,headers:h}));
    }

    if(req.method==='POST'&&url.pathname==='/auth/logout'){
      const h=new Headers({'content-type':'application/json','cache-control':'no-store',...SEC_HEADERS});
      h.append('set-cookie','emperor_uid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
      return new Response(JSON.stringify({ok:true}),{status:200,headers:h});
    }


    // ---- Nanobrowser-style Live Extension Browser Agent Action Loop (CORS-enabled) ----
    if(url.pathname==='/api/browser/session'&&req.method==='POST'){
      const {url:rawUrl=''}=await req.json().catch(()=>({}));
      const targetUrl=String(rawUrl||'https://www.google.com').trim();
      const safeUrlObj=safePublicHttps(targetUrl);
      if(!safeUrlObj)return json({ok:false,error:'public https url required'},400);
      const safeUrl=safeUrlObj.href;
      if(!env.BROWSER)return json({ok:false,reason:'browser_unavailable',error:'Cloud Chrome binding is not active.'},503);
      try{
        const session=await env.BROWSER.acquire({keepAlive:600000,targets:true});
        const sessionId=session.sessionId;
        let pageTarget=Array.isArray(session.targets)?session.targets.find(t=>t.type==='page'):null;
        if(!pageTarget&&env.BROWSER.devtools?.newTarget){
          pageTarget=await env.BROWSER.devtools.newTarget(sessionId,safeUrl);
        }
        const targetId=pageTarget?.id;
        const conn=await env.BROWSER.connectSession(sessionId);
        const socket=await openCdpSocket(conn.webSocket);
        try{
          await sendCdpCommand(socket,'Page.enable').catch(()=>{});
          await sendCdpCommand(socket,'Emulation.setDeviceMetricsOverride',{width:900,height:640,deviceScaleFactor:1,mobile:false}).catch(()=>{});
          await sendCdpCommand(socket,'Page.navigate',{url:safeUrl});
          await sleepMs(1100);
          const state=await cdpCaptureState(socket);
          let liveViewUrl='';
          if(env.BROWSER.getLiveView){
            const lv=await env.BROWSER.getLiveView(sessionId,{...(targetId?{targetId}:{}),mode:'tab',expiresInMs:300000}).catch(()=>null);
            liveViewUrl=lv?.devtoolsFrontendUrl||'';
          }
          return json({
            ok:true,engine:'cloudflare-chrome',sessionId,targetId:targetId||'',
            url:state.url||safeUrl,title:state.title||safeUrl,
            frame:state.frame,liveViewUrl,viewport:{width:900,height:640}
          });
        }finally{
          try{socket.close()}catch{}
        }
      }catch(e){
        const msg=String(e?.message||e);
        const quota=/429|limit|quota/i.test(msg);
        return json({ok:false,reason:quota?'quota_exceeded':'session_failed',error:msg},quota?429:502);
      }
    }
    if(url.pathname==='/api/browser/cdp'&&req.method==='POST'){
      const {sessionId='',targetId='',action='refresh',x=0,y=0,text='',deltaY=360,url:navUrl='',currentUrl='',goal='',lang='ar'}=await req.json().catch(()=>({}));
      if(!sessionId&&!currentUrl&&!navUrl)return json({ok:false,error:'sessionId or url required'},400);
      if(!env.BROWSER)return json({ok:false,reason:'browser_unavailable',error:'Cloud Chrome binding is not active.'},503);
      try{
        const rec=await connectOrRecoverBrowser(env,sessionId,targetId,currentUrl||navUrl||'https://www.google.com');
        const socket=rec.socket;
        let aiAction=null;
        try{
          if(action==='click'){
            const cx=Math.max(0,Math.min(900,Math.round(Number(x)||0)));
            const cy=Math.max(0,Math.min(640,Math.round(Number(y)||0)));
            await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseMoved',x:cx,y:cy});
            await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mousePressed',x:cx,y:cy,button:'left',clickCount:1});
            await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseReleased',x:cx,y:cy,button:'left',clickCount:1});
            await sleepMs(750);
          }else if(action==='type'){
            const val=String(text||'').slice(0,300);
            if(val){
              await sendCdpCommand(socket,'Input.insertText',{text:val});
              await sendCdpCommand(socket,'Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
              await sendCdpCommand(socket,'Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
              await sleepMs(950);
            }
          }else if(action==='scroll'){
            await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseWheel',x:450,y:320,deltaX:0,deltaY:Number(deltaY)||360});
            await sleepMs(400);
          }else if(action==='back'){
            await sendCdpCommand(socket,'Runtime.evaluate',{expression:'history.back()'});
            await sleepMs(700);
          }else if(action==='navigate'){
            const safeNav=safePublicHttps(String(navUrl||''));
            if(!safeNav)return json({ok:false,error:'public https url required'},400);
            await sendCdpCommand(socket,'Page.navigate',{url:safeNav.href});
            await sleepMs(1000);
          }else if(action==='ai_step'){
            const elems=await cdpExtractElements(socket);
            const cur=await sendCdpCommand(socket,'Runtime.evaluate',{expression:'JSON.stringify({url:location.href,title:document.title})',returnByValue:true}).catch(()=>({result:{value:'{}'}}));
            let curMeta={};try{curMeta=JSON.parse(cur?.result?.value||'{}')}catch{}
            const replyLang=detectMessageLang(String(goal||''),String(lang||'ar').slice(0,5));
            const stats=await loadModelStats(env);
            const sys=`You control a live Cloud Chrome browser tab inside Emperor OS.
Return ONLY valid JSON: {"action":"click"|"type"|"scroll"|"navigate"|"ask_user"|"done","elementId":number|null,"value":string|null,"reason":"short explanation in ${replyLang}"}
ALWAYS return "ask_user" for password fields, 2FA, or payments.`;
            const uMsg=`Goal: ${String(goal||'Explore this page').slice(0,400)}
URL: ${curMeta.url||''}
Title: ${curMeta.title||''}
Elements: ${JSON.stringify(elems.map(e=>({id:e.id,tag:e.tag,type:e.type,text:e.text})))}`;
            const r=await callModel(env,[{role:'system',content:sys},{role:'user',content:uMsg}],220,'main',stats);
            const m=String(r.text||'').match(/\{[\s\S]*\}/);
            if(m){try{aiAction=JSON.parse(m[0])}catch{}}
            if(!aiAction||!aiAction.action)aiAction={action:'ask_user',elementId:null,value:null,reason:String(r.text||'').slice(0,180)};
            const target=elems.find(e=>e.id===Number(aiAction.elementId));
            if(target&&target.type==='password'){
              aiAction={action:'ask_user',elementId:target.id,value:null,reason:replyLang==='ar'?'خانة كلمة مرور — يرجى إدخالها بنفسك بأمان.':'Password field detected — please enter it yourself safely.'};
            }else if(aiAction.action==='click'&&target){
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseMoved',x:target.x,y:target.y});
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mousePressed',x:target.x,y:target.y,button:'left',clickCount:1});
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseReleased',x:target.x,y:target.y,button:'left',clickCount:1});
              await sleepMs(850);
            }else if(aiAction.action==='type'&&target&&aiAction.value){
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mousePressed',x:target.x,y:target.y,button:'left',clickCount:1});
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseReleased',x:target.x,y:target.y,button:'left',clickCount:1});
              await sendCdpCommand(socket,'Input.insertText',{text:String(aiAction.value)});
              await sendCdpCommand(socket,'Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
              await sendCdpCommand(socket,'Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
              await sleepMs(950);
            }else if(aiAction.action==='scroll'){
              await sendCdpCommand(socket,'Input.dispatchMouseEvent',{type:'mouseWheel',x:450,y:320,deltaX:0,deltaY:aiAction.value==='up'?-420:420});
              await sleepMs(400);
            }else if(aiAction.action==='navigate'&&aiAction.value){
              const safeNav=safePublicHttps(String(aiAction.value));
              if(safeNav){await sendCdpCommand(socket,'Page.navigate',{url:safeNav.href});await sleepMs(1000)}
            }
          }
          const state=await cdpCaptureState(socket);
          return json({ok:true,...state,aiAction,sessionId:rec.sessionId,targetId:rec.targetId,recovered:rec.recovered,liveViewUrl:rec.liveViewUrl||undefined});
        }finally{
          try{socket.close()}catch{}
        }
      }catch(e){
        return json({ok:false,error:String(e?.message||e)},502);
      }
    }
    if(url.pathname==='/api/browser/close'&&req.method==='POST'){
      const {sessionId=''}=await req.json().catch(()=>({}));
      if(sessionId&&env.BROWSER?.closeSession){
        await env.BROWSER.closeSession(sessionId).catch(()=>{});
      }
      return json({ok:true});
    }
    if(url.pathname==='/api/browser/act'){
      const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
      if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
      if(req.method!=='POST')return json({error:'method not allowed'},405,cors);
      const {goal='',url:pageUrl='',title='',elements=[],steps=[],lang='ar'}=await req.json().catch(()=>({}));
      const cleanGoal=String(goal||'').trim().slice(0,500);
      if(!cleanGoal)return json({error:'goal required'},400,cors);
      const safeElems=Array.isArray(elements)?elements.slice(0,55).map(e=>({
        id:Number(e.id),
        tag:String(e.tag||'').slice(0,16),
        type:String(e.type||'').slice(0,20),
        text:String(e.text||e.placeholder||e.aria||'').slice(0,80),
      })):[];
      const replyLang=detectMessageLang(cleanGoal,String(lang||'ar').slice(0,5));
      const stats=await loadModelStats(env);
      const sys=`You are Emperor Live Browser Agent controlling a real logged-in browser tab.
Given the user's goal, current URL, and numbered interactive DOM elements, output ONLY valid JSON (no markdown fences) with this exact schema:
{"action":"click"|"type"|"navigate"|"scroll"|"ask_user"|"done","elementId":number|null,"value":string|null,"reason":"short explanation in ${replyLang}"}
Rules:
- Use "type" with elementId and value to fill search/text boxes.
- Use "click" with elementId to click buttons/links.
- Use "navigate" with value="https://..." if the user wants to go to a different website.
- Use "scroll" with value="down" or "up" if needed.
- ALWAYS use "ask_user" for passwords, 2FA codes, payments, or irreversible deletes.
- Use "done" when the goal is completed.`;
      const userMsg=`Goal: ${cleanGoal}
Current URL: ${String(pageUrl).slice(0,300)}
Page Title: ${String(title).slice(0,120)}
Previous steps: ${JSON.stringify((steps||[]).slice(-5))}
Interactive Elements:
${JSON.stringify(safeElems)}`;
      try{
        const r=await callModel(env,[{role:'system',content:sys},{role:'user',content:userMsg}],260,'main',stats);
        let parsed=null;
        const m=String(r.text||'').match(/\{[\s\S]*\}/);
        if(m){try{parsed=JSON.parse(m[0])}catch{}}
        if(!parsed||!parsed.action){
          parsed={action:'ask_user',elementId:null,value:null,reason:String(r.text||'').slice(0,200)};
        }
        // Hard safety gate: never auto-type into password fields
        const targetEl=safeElems.find(e=>e.id===Number(parsed.elementId));
        if(targetEl&&targetEl.type==='password'){
          parsed={action:'ask_user',elementId:targetEl.id,value:null,reason:replyLang==='ar'?'هذه خانة كلمة مرور — يرجى إدخالها بنفسك بأمان ثم الضغط على متابعة.':'Password field detected — please enter it yourself safely, then resume.'};
        }
        return json({ok:true,...parsed,model:r.model},200,cors);
      }catch(e){
        return json({error:'browser agent busy',detail:String(e).slice(0,120)},503,cors);
      }
    }

    // ---- Same-Origin Live Mini-Browser Viewport Proxy (SSRF-safe, framed only by Emperor) ----
    if(req.method==='GET'&&url.pathname==='/api/browser/view'){
      const rawUrl=url.searchParams.get('url')||'';
      const target=safePublicHttps(rawUrl);
      if(!target)return new Response('Invalid public HTTPS URL',{status:400});
      try{
        let current=target;
        let r=null;
        for(let hop=0;hop<3;hop++){
          r=await fetch(current,{
            headers:{'user-agent':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36','accept-language':'ar,fr;q=0.9,en;q=0.8'},
            redirect:'manual',
            signal:AbortSignal.timeout(9000),
          });
          if(r.status>=300&&r.status<400){
            const loc=r.headers.get('location');
            const next=loc?safePublicHttps(new URL(loc,current).href):null;
            if(!next)return new Response('Blocked unsafe redirect',{status:400});
            current=next;continue;
          }
          break;
        }
        const ct=(r.headers.get('content-type')||'text/html').toLowerCase();
        if(!ct.includes('text/html')&&!ct.includes('text/plain')){
          return new Response('Non-HTML content',{status:415});
        }
        let html=(await r.text()).slice(0,450000)
          .replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi,'')
          .replace(/<meta[^>]+http-equiv=["']?X-Frame-Options["']?[^>]*>/gi,'');
        const safeBase=current.href.replace(/"/g,'&quot;');
        const navHook=`<base href="${safeBase}"><script>(function(){document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;try{var u=new URL(a.getAttribute('href'),"${safeBase}");if(u.protocol==='https:'){e.preventDefault();location.href='/api/browser/view?url='+encodeURIComponent(u.href);}}catch(err){}},true);})();</script>`;
        if(/<head[^>]*>/i.test(html))html=html.replace(/<head[^>]*>/i,m=>m+navHook);
        else html=navHook+html;
        return new Response(html,{
          status:200,
          headers:{
            'content-type':'text/html; charset=utf-8',
            'cache-control':'no-store',
            'x-frame-options':'SAMEORIGIN',
            'x-content-type-options':'nosniff',
            'referrer-policy':'no-referrer',
          },
        });
      }catch{
        return new Response('<html><body style="background:#0a0a0c;color:#ecd9a0;font-family:sans-serif;padding:20px;text-align:center">تعذّر تحميل هذه الصفحة داخل الإطار المصغّر. اضغط فتح مباشر.</body></html>',{status:200,headers:{'content-type':'text/html; charset=utf-8','x-frame-options':'SAMEORIGIN'}});
      }
    }

    // ---- Main Swarm Agent ----
    if(req.method==='POST'&&url.pathname==='/api/agent'){
      const body=await req.json().catch(()=>({}));
      const {message,mode='swarm',lang='ar',history=[],sessionId,signals,agentName='',attachments=[]}=body;
      const hasAttach=Array.isArray(attachments)&&attachments.length>0;
      const text=String(message||'').trim().slice(0,4000);
      if(!text&&!hasAttach)return json({error:'message required'},400);
      const uid=cookies(req).emperor_uid||'';
      const replyLang=detectMessageLang(text,String(lang||'ar').slice(0,5));
      const fastGreet=!hasAttach?instantGreetingReply(text,replyLang):null;
      if(fastGreet){
        return json({answer:fastGreet,mode:'instant',model:'emperor-fast',cached:true,latencyMs:5});
      }
      const ip=req.headers.get('cf-connecting-ip')||'unknown';
      const cost=mode==='swarm'?2:1;
      if(rateLimited('ip:'+ip,cost)||(sessionId&&rateLimited('s:'+String(sessionId).slice(0,64),cost)))
        return json({error:'rate_limited',message:'وصلت إلى حد الاستخدام العادل مؤقتاً لحماية الحصة المجانية للجميع. انتظر قليلاً ثم حاول مجدداً، أو استخدم الوضع السريع.',retryAfterSec:60},429);
      const imgPrompt=detectImageIntent(text);
      try{
        if(imgPrompt){
          const wantsText=/(إعلان|اعلان|منشور|بوست|مقال|وصف|نص|caption|post|ad|article)/i.test(text);
          const [imgData,agentRes]=await Promise.all([
            generateDualImages(env,imgPrompt),
            wantsText?runAgent(env,ctx,{message:text,mode:'fast',lang:replyLang,history:Array.isArray(history)?history:[],signals:null,uid}).catch(()=>null):Promise.resolve(null),
          ]);
          const fallbackAns=replyLang==='ar'
            ?`تم توليد الصور لطلبك: ${imgPrompt}`
            :`Generated images for: ${imgPrompt}`;
          return json({
            answer:agentRes?.answer||fallbackAns,
            images:imgData.images||[],
            promptEn:imgData.promptEn,
            mode:'image-swarm',
            model:agentRes?.model||FLUX_MODEL,
            cached:false,
          });
        }
        const decision=await reactAgentDecide(env,text,Array.isArray(history)?history:[],replyLang);
        if(decision.tool==='open_browser'){
          const domain=decision.url.replace(/^https?:\/\//,'').split('/')[0];
          const ans=replyLang==='ar'
            ?`سأبدأ الآن بتنفيذ المهمة مباشرة داخل المتصفح على **${domain}**. سأخبرك بكل خطوة، وعند الحاجة لتسجيل الدخول أو الموافقة ستظهر لك بطاقة فورية أو يمكنك الضغط على **تولّي القيادة**.`
            :`Starting your task live in the browser on **${domain}**. I will report every step and ask for your approval before any login or submission.`;
          // Auto-save enduring goal to user memory in background
          if(env.DB&&uid&&text.length>15){
            ctx?.waitUntil(env.DB.prepare(`INSERT INTO user_memory(id,uid,content,tag,created_at) VALUES(?,?,?,?,?)`)
              .bind(crypto.randomUUID(),uid,decision.goal.slice(0,300),'goal',Date.now()).run().catch(()=>{}));
          }
          return json({
            answer:ans,
            clientAction:{type:'open_browser',url:decision.url,goal:decision.goal},
            mode:'react-agent',
            model:'emperor-react',
            cached:false,
          });
        }
        if(decision.tool==='pair_pachat'){
          const livePair=await executeRealPachatPairing(env,decision.installUrl,decision.pairingCode,url.origin);
          const okRemote=livePair.remoteResult.ok;
          const ans=replyLang==='ar'
            ?(okRemote
              ?`تم إرسال طلب الإقران الحقيقي إلى خادم Pachat بالرمز **${decision.pairingCode}** (حالة الخادم: ${livePair.remoteResult.status}). افتح تطبيق Pachat الآن واضغط **قبول (Accept)** على نافذة الربط.`
              :`قرأت تعليمات \`${decision.installUrl}\` وحاولت إرسال طلب الإقران بالرمز **${decision.pairingCode}**${livePair.remoteResult.endpoint?' إلى '+livePair.remoteResult.endpoint:''} (الحالة: ${livePair.remoteResult.status||'تعذر الوصول للخادم'}). ${livePair.remoteResult.response?`رد الخادم: ${livePair.remoteResult.response.slice(0,180)}`:'تحقق من أن رمز الإقران جديد ولم تنتهِ صلاحيته ثم أعد المحاولة.'}`)
            :(okRemote
              ?`Sent live pairing request to Pachat with code **${decision.pairingCode}** (HTTP ${livePair.remoteResult.status}). Check your Pachat app now to Accept.`
              :`Attempted live Pachat pairing for **${decision.pairingCode}** (status: ${livePair.remoteResult.status||'unreachable'}). ${livePair.remoteResult.response||''}`);
          return json({answer:ans,pachat:livePair.remoteResult,mode:'react-agent',model:'emperor-react',cached:false});
        }
        if(hasAttach){
          const visImages=[];
          const fileContext=[];
          for(const att of attachments.slice(0,5)){
            const nm=String(att?.name||'file').slice(0,120);
            const tp=String(att?.type||'').slice(0,60);
            const sz=Number(att?.size||0);
            if(Array.isArray(att?.images)){
              for(const im of att.images.slice(0,3))if(typeof im==='string'&&im.startsWith('data:image/'))visImages.push(im);
            }
            if(att?.text){
              fileContext.push(`[File: ${nm} (${tp}, ${Math.round(sz/1024)}KB)]\n${String(att.text).slice(0,14000)}`);
            }else{
              fileContext.push(`[Media Attached: ${nm} (${tp}, ${Math.round(sz/1024)}KB)]`);
            }
          }
          const combinedPrompt=(text||(replyLang==='ar'?'حلّل الملفات المرفقة بالتفصيل.':'Analyze the attached files.'))+(fileContext.length?'\n\n'+fileContext.join('\n\n'):'');
          if(visImages.length){
            const visRes=await runVisionAnalysis(env,combinedPrompt,visImages,replyLang,agentName);
            if(visRes&&visRes.text){
              const ext=extractSuggestions(cleanModelText(visRes.text,replyLang));
              return json({answer:ext.text,suggestions:ext.suggestions,mode:'vision',model:visRes.model,cached:false});
            }
          }
          const resAtt=await runAgent(env,ctx,{message:combinedPrompt.slice(0,18000),mode:'fast',lang:replyLang,
            history:Array.isArray(history)?history:[],signals:null,uid,agentName});
          if(resAtt&&resAtt.answer){
            const ext=extractSuggestions(cleanModelText(resAtt.answer,replyLang));
            resAtt.answer=ext.text;
            if(ext.suggestions.length)resAtt.suggestions=ext.suggestions;
          }
          return json(resAtt);
        }
        const res=await runAgent(env,ctx,{message:text,mode,lang:replyLang,
          history:Array.isArray(history)?history:[],signals:(signals&&typeof signals==='object')?signals:null,uid,agentName});
        if(res&&res.answer){
          const ext=extractSuggestions(cleanModelText(res.answer,replyLang));
          res.answer=ext.text;
          if(ext.suggestions.length)res.suggestions=ext.suggestions;
        }
        return json(res);
      }
      catch(e){return json({error:'free_quota_unavailable',
        message:'حصة السرب المجانية مشغولة أو منتهية مؤقتاً. انتظر قليلاً ثم أعد المحاولة، أو جرّب الوضع السريع — والمهام المكررة تُجاب فوراً من ذاكرة السرب.',
        retryAfterSec:60,detail:String(e).slice(0,200)},503)}
    }

    // ---- Connectors status & protected site fetch ----
    if(url.pathname==='/api/connectors')return json({providers:await connectorStatus(req,env),protected:true});
    if(req.method==='POST'&&url.pathname==='/api/site'){
      const {url:siteUrl}=await req.json().catch(()=>({}));
      try{
        const res=await fetchSafeSite(siteUrl,false);
        if(!res.ok)return json({error:res.error},res.status||400);
        return json(res);
      }catch{return json({error:'site unreachable'},502)}
    }

    const discMatch=url.pathname.match(/^\/api\/connect\/([a-z]+)\/disconnect$/);
    if(req.method==='POST'&&discMatch){
      const id=discMatch[1];
      const uid=cookies(req).emperor_uid;
      await ensureSchema(env).catch(()=>{});
      if(env.DB&&uid){
        await env.DB.prepare(`DELETE FROM user_connections WHERE uid=? AND provider=?`).bind(uid,id).run().catch(()=>{});
      }
      return json({ok:true,disconnected:id},200,{'set-cookie':`emperor_conn_${id}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`});
    }

    // ---- Human-in-the-loop Protected Action Approval Gate ----
    if(req.method==='POST'&&url.pathname==='/api/actions/propose'){
      const {provider,actionType='share_social',text='',siteUrl=''}=await req.json().catch(()=>({}));
      const cleanProv=String(provider||'').toLowerCase().replace(/[^a-z0-9_-]/g,'');
      const cleanText=String(text||'').trim().slice(0,2000);
      if(!cleanProv)return json({error:'provider required'},400);
      const {uid,isNew}=getOrCreateUid(req);
      const id=crypto.randomUUID();
      const now=Date.now(), expiresAt=now+ACTION_TTL_MS;
      const summary=`${cleanProv}: ${cleanText.slice(0,120)||siteUrl}`;
      const payload=JSON.stringify({text:cleanText,siteUrl:String(siteUrl||'').slice(0,500)});
      await ensureSchema(env).catch(()=>{});
      if(env.DB){
        await env.DB.prepare(`INSERT INTO pending_actions(id,uid,provider,action_type,summary,payload,status,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?)`)
          .bind(id,uid,cleanProv,String(actionType).slice(0,32),summary,payload,'pending',now,expiresAt).run().catch(()=>{});
      }
      memActions.set(id,{id,uid,provider:cleanProv,actionType,summary,payload,status:'pending',expiresAt});
      if(memActions.size>500)memActions.clear();
      return json({ok:true,actionId:id,provider:cleanProv,actionType,summary,expiresAt},200,isNew?{'set-cookie':uidCookieHeader(uid)}:{});
    }

    if(req.method==='POST'&&url.pathname==='/api/actions/execute'){
      const {actionId,decision}=await req.json().catch(()=>({}));
      const id=String(actionId||'').trim();
      const uid=cookies(req).emperor_uid||'';
      if(!id||!uid)return json({error:'invalid approval ticket'},400);
      await ensureSchema(env).catch(()=>{});
      let act=null;
      if(env.DB){
        act=await env.DB.prepare(`SELECT * FROM pending_actions WHERE id=? AND uid=?`).bind(id,uid).first().catch(()=>null);
      }
      if(!act)act=memActions.get(id);
      if(!act||act.uid!==uid)return json({error:'approval ticket not found'},404);
      if(act.status!=='pending')return json({error:'approval ticket already used'},409);
      if(Date.now()>(act.expires_at||act.expiresAt||0))return json({error:'approval ticket expired'},410);

      const approved=decision==='approve';
      const nextStatus=approved?'approved':'denied';
      if(env.DB){
        await env.DB.prepare(`UPDATE pending_actions SET status=? WHERE id=?`).bind(nextStatus,id).run().catch(()=>{});
      }
      act.status=nextStatus;
      if(!approved)return json({ok:true,status:'denied',provider:act.provider});

      let parsed={};
      try{parsed=JSON.parse(act.payload||'{}')}catch{}

      if(env.DB&&act.provider==='pachat'){
        const row=await env.DB.prepare(`SELECT token_enc FROM user_connections WHERE uid=? AND provider='pachat'`).bind(uid).first().catch(()=>null);
        if(row?.token_enc){
          const hook=await decryptVaultToken(vaultSeed(env,uid),row.token_enc);
          const safeHook=safePublicHttps(hook);
          if(safeHook){
            const r=await fetch(safeHook,{
              method:'POST',
              headers:{'content-type':'application/json'},
              body:JSON.stringify({agent:'Emperor Agent OS',text:parsed.text}),
              signal:AbortSignal.timeout(8000),
            }).catch(()=>null);
            if(r&&r.ok)return json({ok:true,status:'executed',mode:'pachat_webhook',provider:'pachat'});
          }
        }
      }

      if(env.DB&&(act.provider==='x'||act.provider==='slack')){
        const row=await env.DB.prepare(`SELECT token_enc FROM user_connections WHERE uid=? AND provider=?`).bind(uid,act.provider).first().catch(()=>null);
        if(row?.token_enc){
          const tok=await decryptVaultToken(vaultSeed(env,uid),row.token_enc);
          if(tok&&act.provider==='x'&&parsed.text){
            const r=await fetch('https://api.twitter.com/2/tweets',{
              method:'POST',
              headers:{authorization:`Bearer ${tok}`,'content-type':'application/json'},
              body:JSON.stringify({text:parsed.text.slice(0,280)}),
            }).catch(()=>null);
            if(r&&r.ok)return json({ok:true,status:'executed',mode:'oauth_api',provider:'x'});
          }
        }
      }

      const handoffUrl=buildOfficialHandoffUrl(act.provider,parsed.text,parsed.siteUrl||url.origin);
      if(handoffUrl)return json({ok:true,status:'approved',mode:'official_handoff',provider:act.provider,handoffUrl});
      return json({ok:true,status:'approved',mode:'confirmed',provider:act.provider});
    }

    // ---- One-click OAuth 2.0 + PKCE Start & Callback ----
    const connectMatch=url.pathname.match(/^\/connect\/([a-z]+)\/(start|callback)$/);
    if(connectMatch){
      const [,id,step]=connectMatch;
      const {uid,isNew}=getOrCreateUid(req);
      if(id==='telegram'&&step==='start'&&env.TELEGRAM_BOT_USERNAME){
        const h=new Headers({location:`https://t.me/${env.TELEGRAM_BOT_USERNAME}?start=emperor`});
        h.append('set-cookie','emperor_conn_telegram=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000');
        if(isNew)h.append('set-cookie',uidCookieHeader(uid));
        return withSecHeaders(new Response(null,{status:302,headers:h}));
      }
      const cfg=OAUTH[id];
      if(!cfg||!env[cfg.idEnv]||!env[cfg.secretEnv])return withSecHeaders(new Response(null,{status:302,headers:{location:'/?connect=soon'}}));
      const redirectUri=`${url.origin}/connect/${id}/callback`;
      if(step==='start'){
        const state=crypto.randomUUID();
        const params={client_id:env[cfg.idEnv],redirect_uri:redirectUri,response_type:'code',scope:cfg.scope,state,...(cfg.extra||{})};
        const h=new Headers();
        h.append('set-cookie',`emperor_state_${id}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
        if(isNew)h.append('set-cookie',uidCookieHeader(uid));
        if(cfg.pkce){
          const verifier=crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');
          params.code_challenge=await pkceChallenge(verifier);
          params.code_challenge_method='S256';
          h.append('set-cookie',`emperor_pkce_${id}=${verifier}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
        }
        h.set('location',`${cfg.auth}?${new URLSearchParams(params)}`);
        return withSecHeaders(new Response(null,{status:302,headers:h}));
      }
      const c=cookies(req);
      const code=url.searchParams.get('code'),state=url.searchParams.get('state');
      if(!code||!state||c['emperor_state_'+id]!==state)return withSecHeaders(new Response(null,{status:302,headers:{location:'/?connect=failed'}}));
      const form={client_id:env[cfg.idEnv],client_secret:env[cfg.secretEnv],code,redirect_uri:redirectUri,grant_type:'authorization_code'};
      if(cfg.pkce&&c['emperor_pkce_'+id])form.code_verifier=c['emperor_pkce_'+id];
      const headers={'content-type':'application/x-www-form-urlencoded',accept:'application/json'};
      if(id==='notion'||id==='x')headers.authorization='Basic '+btoa(`${env[cfg.idEnv]}:${env[cfg.secretEnv]}`);
      const tr=await fetch(cfg.token,{method:'POST',headers,body:new URLSearchParams(form)});
      const td=await tr.json().catch(()=>({}));
      const rawTok=td.access_token||td.authed_user?.access_token||'';
      const ok=tr.ok&&!!rawTok;
      const h=new Headers({location:ok?`/?connected=${id}`:'/?connect=failed'});
      h.append('set-cookie',`emperor_state_${id}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      h.append('set-cookie',`emperor_pkce_${id}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      if(ok){
        await ensureSchema(env).catch(()=>{});
        if(env.DB){
          const enc=await encryptVaultToken(vaultSeed(env,uid),rawTok);
          await env.DB.prepare(`INSERT INTO user_connections(uid,provider,token_enc,scopes,updated_at) VALUES(?,?,?,?,?)
            ON CONFLICT(uid,provider) DO UPDATE SET token_enc=excluded.token_enc,scopes=excluded.scopes,updated_at=excluded.updated_at`)
            .bind(uid,id,enc,cfg.scope||'',Date.now()).run().catch(()=>{});
        }
        h.append('set-cookie',`emperor_conn_${id}=1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
        if(isNew)h.append('set-cookie',uidCookieHeader(uid));
      }else{
        h.append('set-cookie',`emperor_conn_${id}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      }
      return withSecHeaders(new Response(null,{status:302,headers:h}));
    }
    if(env.ASSETS)return withSecHeaders(await env.ASSETS.fetch(req));
    return json({error:'not found'},404);
  }
};
