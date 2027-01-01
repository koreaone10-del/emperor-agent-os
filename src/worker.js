// Emperor Agent OS v5 — free swarm + protected one-click social & website connectors.
// Keyless for users. Scaling is honest and shared: global answer cache, anonymized
// task patterns, ratings and adaptive model routing. Personal connections and OAuth
// tokens are isolated per user, AES-256-GCM encrypted in D1, and gated behind
// explicit single-use approval tickets before any external action runs.
import { normalizeTask, cacheKeyFor, isCacheable, classifyTask, extractKeywords,
  patternKeyFor, templateFor, orderModels, applyRating, shouldEvictAnswer,
  swarmScore, chooseExecution, safePublicHttps, pkceChallenge,
  encryptVaultToken, decryptVaultToken } from './swarm-core.js';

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
const MODEL_TIERS={light:'@cf/ibm-granite/granite-4.0-h-micro',main:'@cf/meta/llama-4-scout-17b-16e-instruct',strong:'@cf/meta/llama-3.3-70b-instruct-fp8-fast'};
const ALL_MODELS=[...Object.values(MODEL_TIERS),'@cf/qwen/qwen2.5-coder-32b-instruct'];
const CACHE_TTL_SEC=7*24*3600;
const ACTION_TTL_MS=5*60*1000;

// ---- per-isolate state (fallback + coalescing + rate limits) ----
const hits=new Map(), memCache=new Map(), inflight=new Map(), memActions=new Map();
const isolate={tasks:0,cacheHits:0,coalesced:0,latencyTotal:0,latencyCount:0,startedAt:Date.now()};
let schemaReady=false;

function rateLimited(key,cost){
  const now=Date.now(),windowMs=10*60*1000,limit=36;
  const arr=(hits.get(key)||[]).filter(t=>now-t<windowMs);
  for(let i=0;i<cost;i++)arr.push(now);
  hits.set(key,arr);
  if(hits.size>5000)hits.clear();
  return arr.length>limit;
}

// ---- D1 shared swarm memory + isolated encrypted user vault ----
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

// ---- shared answer cache: Cache API (edge) + D1 (global) ----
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
  const jobs=[caches.default.put(cacheRequest(key),
    new Response(JSON.stringify(entry),{headers:{'content-type':'application/json','cache-control':`public, max-age=${CACHE_TTL_SEC}`}})).catch(()=>{})];
  if(env.DB)jobs.push(env.DB.prepare(`INSERT INTO answers(cache_key,answer,mode,lang,model,hits,created_at,expires_at)
    VALUES(?,?,?,?,?,0,?,?) ON CONFLICT(cache_key) DO UPDATE SET answer=excluded.answer,model=excluded.model,expires_at=excluded.expires_at`)
    .bind(key,entry.answer,mode,lang,entry.model||'',Date.now(),Date.now()+CACHE_TTL_SEC*1000).run().catch(()=>{}));
  await Promise.allSettled(jobs);
}

// ---- model calling with adaptive routing + fallback ----
async function workersAI(env,messages,maxTokens,preferredTier,stats){
  if(!env.AI)throw new Error('AI binding missing');
  const ordered=orderModels(ALL_MODELS,stats,MODEL_TIERS[preferredTier]||MODEL_TIERS.main);
  let last;
  for(const model of ordered){
    const t0=Date.now();
    try{
      const r=await env.AI.run(model,{messages,max_tokens:maxTokens,temperature:0.6});
      const text=r?.response||r?.choices?.[0]?.message?.content||r?.result?.response;
      if(text){await recordModel(env,model,true,Date.now()-t0);return {text:String(text).trim(),model}}
      throw new Error('empty response');
    }catch(e){last=e;await recordModel(env,model,false,Date.now()-t0)}
  }
  throw last||new Error('Workers AI unavailable');
}
async function callModel(env,messages,maxTokens,tier,stats){
  return await workersAI(env,messages,maxTokens,tier,stats);
}
const SYSTEM=lang=>`You are Emperor, a free work agent for everyone. Reply in the user's language (UI language: ${lang}). Be clear, practical and concise. Never ask for credentials or sign-up. The user CAN connect social apps and websites from the link button in the header in a protected sandbox; never refuse or claim you cannot connect to WhatsApp/Telegram/X/Facebook/Google/etc. — invite them to tap the link button and approve on the platform's official page. For external actions (posting, sending, paying, deleting) always prepare the exact draft and remind them to approve via the protected approval card.`;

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

async function computeAnswer(env,{message,execution,lang,history,classification,patternKey,stats}){
  const {template,patternHits}=await patternHint(env,patternKey,classification.category);
  const hint=patternHits>0?` The swarm has solved ${patternHits} similar task(s) before; reuse what works. ${template}`:` ${template}`;
  const base=[{role:'system',content:SYSTEM(lang)+hint},...(history||[]).slice(-6)];
  if(execution!=='swarm'){
    const tier=classification.complexity==='complex'?'main':'light';
    const r=await callModel(env,[...base,{role:'user',content:message}],520,tier,stats);
    return {answer:r.text,model:r.model,patternHits};
  }
  const roles=[
    ['analyst','light','You are the Analyst in an agent swarm. In max 110 words: key facts, constraints and risks for the goal.'],
    ['planner','light','You are the Planner in an agent swarm. In max 110 words: ordered practical steps for the goal.'],
    ['builder','main','You are the Builder in an agent swarm. In max 200 words: produce the actual draft/result the user can use now. '+template],
  ];
  const parts=await Promise.all(roles.map(async([name,tier,sys])=>{
    try{const r=await callModel(env,[{role:'system',content:sys+' Reply in the user language: '+lang},{role:'user',content:message}],300,tier,stats);
      return {name,text:r.text,ok:true,model:r.model}}
    catch{return {name,text:'',ok:false}}
  }));
  const usable=parts.filter(p=>p.ok&&p.text);
  if(!usable.length)throw new Error('swarm unavailable');
  const synthesis=await callModel(env,[
    {role:'system',content:SYSTEM(lang)+' You are the Leader. Merge the swarm notes into one final, ready-to-use answer. Do not mention internal notes or models. '+template},
    {role:'user',content:`Goal: ${message}\n\nSwarm notes:\n${usable.map(p=>`[${p.name}] ${p.text}`).join('\n\n')}`},
  ] ,700,'main',stats);
  return {answer:synthesis.text,model:synthesis.model,agents:parts.map(p=>({name:p.name,ok:p.ok})),patternHits};
}

async function runAgent(env,ctx,{message,mode,lang,history,signals}){
  const t0=Date.now();
  await ensureSchema(env).catch(()=>{});
  const classification=(signals&&signals.category)?{category:signals.category,complexity:signals.complexity||classifyTask(message).complexity,wordCount:classifyTask(message).wordCount}:classifyTask(message);
  const {execution,autoFast}=chooseExecution(mode,classification);
  const cacheable=isCacheable(message,history);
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
    const r=await computeAnswer(env,{message,execution,lang,history,classification,patternKey,stats});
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
  return `${env.VAULT_SECRET||'emperor-os-vault-v5'}:${uid}`;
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
  providers.push({
    id:'telegram',
    configured:!!env.TELEGRAM_BOT_USERNAME,
    connected:stored.has('telegram')||c['emperor_conn_telegram']==='1',
    handoff:true,
    pkce:false,
  });
  providers.push({
    id:'whatsapp',
    configured:false,
    connected:false,
    handoff:true,
    pkce:false,
  });
  providers.push({id:'n8n',configured:false,connected:false,handoff:false,pkce:false});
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

async function fetchSafeSite(siteUrl){
  let current=safePublicHttps(siteUrl);
  if(!current)return {error:'public https url required',status:400};
  for(let hop=0;hop<3;hop++){
    const r=await fetch(current,{
      headers:{'user-agent':'EmperorAgentOS/5 (+protected-sandbox)'},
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
    const raw=(await r.text()).slice(0,250000);
    const title=(raw.match(/<title[^>]*>([^<]{1,200})<\/title>/i)||[])[1]?.trim()||current.hostname;
    const desc=(raw.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i)||[])[1]?.trim()||'';
    const cleanText=raw
      .replace(/<script[\s\S]*?<\/script>/gi,' ')
      .replace(/<style[\s\S]*?<\/style>/gi,' ')
      .replace(/<[^>]+>/g,' ')
      .replace(/\s+/g,' ')
      .trim()
      .slice(0,600);
    return {ok:true,url:current.href,title,summary:desc||cleanText};
  }
  return {error:'too many redirects',status:502};
}

export default{
  async fetch(req,env,ctx){
    const url=new URL(req.url);
    if(url.pathname==='/api/health')return json({ok:true,service:'Emperor Agent OS',version:5,swarm:true,freeOnly:true,
      store:env.DB?'d1':'isolate',
      features:['shared-cache','coalescing','parallel-swarm','adaptive-routing','patterns','ratings','presence','luxury-ui','pkce-oauth','aes-gcm-vault','approval-gate','ssrf-sandbox']});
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
    if(req.method==='POST'&&url.pathname==='/api/agent'){
      const body=await req.json().catch(()=>({}));
      const {message,mode='swarm',lang='ar',history=[],sessionId,signals}=body;
      const text=String(message||'').trim().slice(0,4000);
      if(!text)return json({error:'message required'},400);
      const ip=req.headers.get('cf-connecting-ip')||'unknown';
      const cost=mode==='swarm'?3:1;
      if(rateLimited('ip:'+ip,cost)||(sessionId&&rateLimited('s:'+String(sessionId).slice(0,64),cost)))
        return json({error:'rate_limited',message:'وصلت إلى حد الاستخدام العادل مؤقتاً لحماية الحصة المجانية للجميع. انتظر قليلاً ثم حاول مجدداً، أو استخدم الوضع السريع.',retryAfterSec:120},429);
      try{return json(await runAgent(env,ctx,{message:text,mode,lang:String(lang).slice(0,5),
        history:Array.isArray(history)?history:[],signals:(signals&&typeof signals==='object')?signals:null}))}
      catch(e){return json({error:'free_quota_unavailable',
        message:'حصة السرب المجانية مشغولة أو منتهية مؤقتاً. انتظر قليلاً ثم أعد المحاولة، أو جرّب الوضع السريع — والمهام المكررة تُجاب فوراً من ذاكرة السرب.',
        retryAfterSec:60,detail:String(e).slice(0,200)},503)}
    }

    // ---- Connectors status & protected site fetch ----
    if(url.pathname==='/api/connectors')return json({providers:await connectorStatus(req,env),protected:true});
    if(req.method==='POST'&&url.pathname==='/api/site'){
      const {url:siteUrl}=await req.json().catch(()=>({}));
      try{
        const res=await fetchSafeSite(siteUrl);
        if(!res.ok)return json({error:res.error},res.status||400);
        return json(res);
      }catch{return json({error:'site unreachable'},502)}
    }

    // ---- One-click disconnect / revoke ----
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
      if(Date.now()>act.expires_at&&Date.now()>(act.expiresAt||0))return json({error:'approval ticket expired'},410);

      const approved=decision==='approve';
      const nextStatus=approved?'approved':'denied';
      if(env.DB){
        await env.DB.prepare(`UPDATE pending_actions SET status=? WHERE id=?`).bind(nextStatus,id).run().catch(()=>{});
      }
      act.status=nextStatus;
      if(!approved)return json({ok:true,status:'denied',provider:act.provider});

      let parsed={};
      try{parsed=JSON.parse(act.payload||'{}')}catch{}

      // If user has an encrypted OAuth token in D1 for X or Slack, execute via official API server-side.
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

      // Safe official platform one-tap handoff (zero credentials exposed)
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
