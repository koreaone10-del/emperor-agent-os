// Emperor v8 — Saved Sessions + Smart Arabic Agent + Inline Dual Watermark-Free Images + Real Web Reader / Linux Browser Bridge.
const $=s=>document.querySelector(s);
const TEXT={
  ar:{dir:'rtl',brand:'الإمبراطور',title:'ماذا نُنجز؟',ph:'اكتب مهمتك…',swarm:'سرب',fast:'سريع',
      contribute:'ساهم بجهازي',strength:'قوة السرب',
      err:'السرب مشغول لحظة. أعد المحاولة بعد قليل.',
      connected:'متصل (اضغط للفصل)',tapLink:'اضغط للربط',safeSend:'إرسال آمن بموافقتك',soon:'قريباً',
      approveTitle:'طلب موافقة أمنية — بيئة محمية',approveBtn:'موافقة وتنفيذ',denyBtn:'رفض',
      approvedDone:'تمت الموافقة والتنفيذ الآمن.',deniedDone:'تم الرفض — لم يُنفَّذ أي إجراء خارجي.',
      disconnected:'تم فصل الحساب ومسح الرمز المشفّر بأمان.',
      sessionsTitle:'الجلسات المحفوظة',newSession:'جلسة جديدة',noSessions:'لا توجد جلسات محفوظة بعد.',
      download:'تحميل',shareImg:'مشاركة بموافقتك',
      memSaved:'تم الحفظ في ذاكرتك الخاصة: ',
      taskSaved:'تمت برمجة المهمة وحفظها: '},
  en:{dir:'ltr',brand:'Emperor',title:'What shall we build?',ph:'Your task…',swarm:'Swarm',fast:'Fast',
      contribute:'Contribute my device',strength:'Swarm strength',
      err:'The swarm is busy for a moment. Try again shortly.',
      connected:'Connected (tap to unlink)',tapLink:'Tap to connect',safeSend:'Safe 1-tap handoff',soon:'Soon',
      approveTitle:'Protected Approval Gate',approveBtn:'Approve & Run',denyBtn:'Deny',
      approvedDone:'Approved and executed safely.',deniedDone:'Denied — no external action ran.',
      disconnected:'Account unlinked and encrypted token erased.',
      sessionsTitle:'Saved Sessions',newSession:'New Session',noSessions:'No saved sessions yet.',
      download:'Download',shareImg:'Share safely',
      memSaved:'Saved to your private memory: ',
      taskSaved:'Task scheduled and saved: '},
  fr:{dir:'ltr',brand:'Emperor',title:'Que créons-nous ?',ph:'Votre tâche…',swarm:'Essaim',fast:'Rapide',
      contribute:'Contribuer',strength:"Force de l'essaim",
      err:"L'essaim est occupé un instant. Réessayez bientôt.",
      connected:'Connecté (délier)',tapLink:'Connecter',safeSend:'Envoi protégé',soon:'Bientôt',
      approveTitle:'Validation de sécurité',approveBtn:'Approuver',denyBtn:'Refuser',
      approvedDone:'Approuvé et exécuté en sécurité.',deniedDone:'Refusé — aucune action externe.',
      disconnected:'Compte déconnecté et jeton effacé.',
      sessionsTitle:'Sessions enregistrées',newSession:'Nouvelle session',noSessions:'Aucune session enregistrée.',
      download:'Télécharger',shareImg:'Partager',
      memSaved:'Enregistré dans votre mémoire privée : ',
      taskSaved:'Tâche programmée : '},
  es:{dir:'ltr',brand:'Emperor',title:'¿Qué creamos?',ph:'Tu tarea…',swarm:'Enjambre',fast:'Rápido',
      contribute:'Contribuir',strength:'Fuerza del enjambre',
      err:'El enjambre está ocupado un momento. Inténtalo pronto.',
      connected:'Conectado (desvincular)',tapLink:'Conectar',safeSend:'Envío seguro',soon:'Pronto',
      approveTitle:'Aprobación protegida',approveBtn:'Aprobar',denyBtn:'Rechazar',
      approvedDone:'Aprobado y ejecutado de forma segura.',deniedDone:'Rechazado — sin acción externa.',
      disconnected:'Cuenta desvinculada y token borrado.',
      sessionsTitle:'Sesiones guardadas',newSession:'Nueva sesión',noSessions:'Aún no hay sesiones guardadas.',
      download:'Descargar',shareImg:'Compartir',
      memSaved:'Guardado en tu memoria privada: ',
      taskSaved:'Tarea programada: '},
};
const detectLang=()=>{
  const saved=localStorage.getItem('lang');
  if(saved&&TEXT[saved])return saved;
  const nav=(navigator.language||'ar').slice(0,2).toLowerCase();
  return TEXT[nav]?nav:'ar';
};
let lang=detectLang(), mode='swarm', history=[];
let sessionId=localStorage.getItem('emperor_session');
if(!sessionId){
  sessionId=crypto.randomUUID?crypto.randomUUID():'s'+Date.now()+Math.random().toString(36).slice(2);
  localStorage.setItem('emperor_session',sessionId);
}
let activeChatId=localStorage.getItem('emperor_active_chat')||('chat_'+Date.now());
localStorage.setItem('emperor_active_chat',activeChatId);
let contribute=localStorage.getItem('emperor_contribute')==='1';
const t=()=>TEXT[lang]||TEXT.ar;

function applyLang(){
  document.documentElement.lang=lang;
  document.documentElement.dir=t().dir;
  $('#brandName').textContent=t().brand;
  $('#title').textContent=t().title;
  $('#input').placeholder=t().ph;
  $('#modeSwarm').textContent=t().swarm;
  $('#modeFast').textContent=t().fast;
  $('#contributeLabel').textContent=t().contribute;
  $('#strength').title=t().strength;
  document.querySelectorAll('#langRow button').forEach(b=>b.classList.toggle('on',b.dataset.lang===lang));
  localStorage.setItem('lang',lang);
}
document.querySelectorAll('#langRow button').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;applyLang()});

function setMode(m){
  mode=m;
  $('#modeSwarm').classList.toggle('active',m==='swarm');
  $('#modeFast').classList.toggle('active',m==='fast');
  $('#modeSwarm').setAttribute('aria-selected',m==='swarm');
  $('#modeFast').setAttribute('aria-selected',m==='fast');
}
$('#modeSwarm').onclick=()=>setMode('swarm');
$('#modeFast').onclick=()=>setMode('fast');

const menu=$('#menu'),menuBtn=$('#menuBtn');
menuBtn.onclick=e=>{
  e.stopPropagation();
  menu.hidden=!menu.hidden;
  menuBtn.setAttribute('aria-expanded',String(!menu.hidden));
};
document.addEventListener('click',e=>{
  if(!menu.hidden&&!menu.contains(e.target)){menu.hidden=true;menuBtn.setAttribute('aria-expanded','false')}
});
const contribBtn=$('#contributeBtn');
function paintContribute(){contribBtn.setAttribute('aria-checked',String(contribute))}
contribBtn.onclick=()=>{
  contribute=!contribute;
  localStorage.setItem('emperor_contribute',contribute?'1':'0');
  paintContribute();heartbeat();refreshStats();
};
paintContribute();

// --- safe markdown-lite ---
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function inline(s){
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/`([^`]+)`/g,'<code>$1</code>');
}
function renderMarkdown(text){
  const blocks=String(text).split(/\n{2,}/);
  return blocks.map(block=>{
    const lines=block.split('\n').filter(l=>l.trim()!=='');
    if(!lines.length)return '';
    if(lines.every(l=>/^\s*[-*•]\s+/.test(l)))
      return '<ul>'+lines.map(l=>'<li>'+inline(l.replace(/^\s*[-*•]\s+/,''))+'</li>').join('')+'</ul>';
    if(lines.every(l=>/^\s*\d+[.)]\s+/.test(l)))
      return '<ol>'+lines.map(l=>'<li>'+inline(l.replace(/^\s*\d+[.)]\s+/,''))+'</li>').join('')+'</ol>';
    if(lines.length===1&&/^#{1,4}\s+/.test(lines[0]))
      return '<h3>'+inline(lines[0].replace(/^#{1,4}\s+/,''))+'</h3>';
    return '<p>'+lines.map(inline).join('<br>')+'</p>';
  }).join('');
}

const THUMB_UP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 21.5v-10H3.8v10h2.7zm.6 0h9.1a2 2 0 0 0 2-1.6l1.1-6.6A2 2 0 0 0 17.3 11h-4.2l.7-3.6c.3-1.7-.9-3.2-2.6-3.2L7.1 11.5v10z"/></svg>';
const THUMB_DOWN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 2.5v10h2.7v-10h-2.7zm-.6 0H7.8a2 2 0 0 0-2 1.6L4.7 10.7A2 2 0 0 0 6.7 13h4.2l-.7 3.6c-.3 1.7.9 3.2 2.6 3.2l4.1-7.3v-10z"/></svg>';
const BOLT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.8 22l8.7-11.5H12L13 2z"/></svg>';
const SHIELD='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.6-7 10-4-1.4-7-5.4-7-10V6l7-3zm-2.5 9.2 1.8 1.8 3.6-3.8"/></svg>';
const CLOSE_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

function scrollThread(){const th=$('#thread');th.scrollTo({top:th.scrollHeight,behavior:'smooth'})}
function addUser(text){
  document.body.classList.add('has-thread');
  const d=document.createElement('div');
  d.className='msg user';d.textContent=text;
  $('#thread').append(d);scrollThread();
}
let lastAnswer='';
function addAnswer(text,data={}){
  lastAnswer=text;
  document.body.classList.add('has-thread');
  const d=document.createElement('div');
  d.className='msg bot';
  d.innerHTML=renderMarkdown(text);
  const row=document.createElement('div');row.className='rate-row';
  if(data.cached){
    const pill=document.createElement('span');pill.className='cache-pill';
    pill.innerHTML=BOLT+(data.latencyMs!=null?'<span>'+(data.latencyMs/1000).toFixed(1)+'s</span>':'');
    row.append(pill);
  }
  for(const [icon,val,label] of [[THUMB_UP,1,'good'],[THUMB_DOWN,-1,'bad']]){
    const b=document.createElement('button');
    b.className='rate';b.innerHTML=icon;b.setAttribute('aria-label',label);
    b.onclick=async()=>{
      row.querySelectorAll('.rate').forEach(x=>x.disabled=true);
      b.classList.add('picked');
      try{await fetch('/api/rate',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({cacheKey:data.cacheKey,patternKey:data.patternKey,model:data.model,rating:val})})}catch{}
      refreshStats();
    };
    row.append(b);
  }
  d.append(row);
  $('#thread').append(d);scrollThread();
  return d;
}

function addImageGallery(data){
  const imgs=(data&&Array.isArray(data.images))?data.images:[];
  if(!imgs.length)return;
  document.body.classList.add('has-thread');
  const wrap=document.createElement('div');
  wrap.className='msg bot';
  wrap.innerHTML=`<div class="img-grid">${imgs.map((im,idx)=>`
    <div class="img-card">
      <img src="${esc(im.url)}" alt="${esc(data.prompt||'generated image')}" loading="eager">
      <div class="img-card-foot">
        <span class="img-engine">${esc(im.engine)}</span>
        <div class="img-actions">
          <a href="${esc(im.url)}" download="emperor-img-${idx+1}.jpg" target="_blank" rel="noopener">${esc(t().download)}</a>
          <button type="button" data-share-img="${idx}">${esc(t().shareImg)}</button>
        </div>
      </div>
    </div>`).join('')}</div>`;
  wrap.querySelectorAll('[data-share-img]').forEach(btn=>{
    btn.onclick=()=>{
      const im=imgs[Number(btn.dataset.shareImg)];
      const shareText=(lastAnswer?lastAnswer.slice(0,260)+'\n':'')+(im.url.startsWith('https://')?im.url:data.prompt||'');
      proposeApprovalCard('whatsapp',shareText);
    };
  });
  $('#thread').append(wrap);
  scrollThread();
}

function setOrb(state){$('#orb').dataset.state=state}

// --- Saved Sessions (localStorage instant + D1 /api/sessions sync) ---
function readLocalSessions(){
  try{return JSON.parse(localStorage.getItem('emperor_saved_sessions')||'[]')}catch{return[]}
}
function writeLocalSessions(list){
  try{localStorage.setItem('emperor_saved_sessions',JSON.stringify(list.slice(0,30)))}catch{}
}
function persistCurrentSession(){
  if(!history.length)return;
  const title=(history.find(m=>m.role==='user')?.content||'جلسة جديدة').slice(0,70);
  const now=Date.now();
  const list=readLocalSessions().filter(s=>s.id!==activeChatId);
  list.unshift({id:activeChatId,title,messages:history.slice(-40),updatedAt:now});
  writeLocalSessions(list);
  fetch('/api/sessions',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({id:activeChatId,title,messages:history.slice(-40)})}).catch(()=>{});
}
function startNewSession(){
  activeChatId='chat_'+Date.now();
  localStorage.setItem('emperor_active_chat',activeChatId);
  history=[];lastAnswer='';
  $('#thread').innerHTML='';
  document.body.classList.remove('has-thread');
  const dlg=$('#sessionsDialog');
  if(dlg.open)dlg.close();
  $('#input').focus();
}
function loadSession(sess){
  if(!sess)return;
  activeChatId=sess.id;
  localStorage.setItem('emperor_active_chat',activeChatId);
  history=Array.isArray(sess.messages)?sess.messages:[];
  $('#thread').innerHTML='';
  if(history.length){
    document.body.classList.add('has-thread');
    for(const m of history){
      if(m.role==='user')addUser(m.content);
      else{
        addAnswer(m.content,{});
        if(m.images&&m.images.length)addImageGallery({images:m.images,prompt:m.content});
      }
    }
  }else{
    document.body.classList.remove('has-thread');
  }
  const dlg=$('#sessionsDialog');
  if(dlg.open)dlg.close();
}
async function openSessions(){
  const dlg=$('#sessionsDialog');
  if(!dlg.open)dlg.showModal();
  let list=readLocalSessions();
  try{
    const r=await fetch('/api/sessions');
    const d=await r.json().catch(()=>({}));
    if(d.ok&&Array.isArray(d.items)&&d.items.length){
      const byId=new Map(list.map(s=>[s.id,s]));
      for(const it of d.items){
        const ex=byId.get(it.id);
        if(!ex||(it.updatedAt||0)>(ex.updatedAt||0))byId.set(it.id,it);
      }
      list=[...byId.values()].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
      writeLocalSessions(list);
    }
  }catch{}
  dlg.innerHTML=`
    <div class="sheet-head">
      <h2>${esc(t().sessionsTitle)}</h2>
      <button id="sessClose" class="icon-btn" aria-label="close">${CLOSE_SVG}</button>
    </div>
    <div style="margin-bottom:14px">
      <button id="newSessBtn" class="studio-btn" style="width:100%">+ ${esc(t().newSession)}</button>
    </div>
    <div id="sessList" class="studio-list">${list.length?list.map(s=>`
      <div class="session-item ${s.id===activeChatId?'active':''}" data-open-sess="${esc(s.id)}">
        <div style="min-width:0;flex:1">
          <div class="session-title">${esc(s.title||t().newSession)}</div>
          <div class="session-meta">${(s.messages||[]).length} ${lang==='ar'?'رسالة':'msgs'}</div>
        </div>
        <button type="button" class="studio-btn ghost" data-del-sess="${esc(s.id)}">${lang==='ar'?'حذف':'Delete'}</button>
      </div>`).join(''):`<p class="studio-note">${esc(t().noSessions)}</p>`}
    </div>`;
  $('#sessClose').onclick=()=>dlg.close();
  $('#newSessBtn').onclick=startNewSession;
  dlg.querySelectorAll('[data-open-sess]').forEach(el=>el.onclick=e=>{
    if(e.target.closest('[data-del-sess]'))return;
    const found=list.find(x=>x.id===el.dataset.openSess);
    if(found)loadSession(found);
  });
  dlg.querySelectorAll('[data-del-sess]').forEach(b=>b.onclick=async e=>{
    e.stopPropagation();
    const id=b.dataset.delSess;
    writeLocalSessions(readLocalSessions().filter(x=>x.id!==id));
    await fetch('/api/sessions?id='+encodeURIComponent(id),{method:'DELETE'}).catch(()=>{});
    if(id===activeChatId)startNewSession();
    openSessions();
  });
}
$('#sessionsBtn').onclick=openSessions;

// Restore last active session on page load
const savedInit=readLocalSessions().find(s=>s.id===activeChatId);
if(savedInit&&savedInit.messages&&savedInit.messages.length)loadSession(savedInit);

// --- intent detectors ---
function detectSocialAction(text){
  const s=String(text||'').toLowerCase();
  if(!/(انشر|أرسل|ارسل|شارك|غرّد|غرد|بث|منشور|بوست|post|publish|send|share|tweet)/.test(s))return null;
  const list=[['whatsapp',/(واتساب|واتس|whatsapp)/],['telegram',/(تيليغرام|تلغرام|تليجرام|telegram)/],
    ['x',/(تويتر|twitter|\bx\b|تغريدة|تغريده|غرّد|غرد)/],['facebook',/(فيسبوك|فيس بوك|facebook)/],
    ['linkedin',/(لينكدإن|لينكدان|linkedin)/],['slack',/(سلاك|slack)/],['discord',/(ديسكورد|discord)/],
    ['pachat',/(pachat|باشات|باتشات)/]];
  for(const [id,re] of list)if(re.test(s))return id;
  return null;
}

function detectImageRequest(text){
  const s=String(text||'').trim();
  if(!s||/^(ما هي|ما هو|اشرح|كيف أعمل|what is|explain)/i.test(s))return null;
  const re=/^(ارسم|ولّد|ولد|صمم|اصنع|أنشئ|انشئ|اعمل|سوي|أعطني|اعطني|إعلان|اعلان|generate|create|draw|make)\s+(لي\s+)?(صورة|صوره|تصميم|شعار|غلاف|بوستر|an?\s+image|a\s+photo|picture|logo|poster)/i;
  if(re.test(s))return s.replace(re,'').replace(/^(لـ|ل|عن|من|of|for)\s*/i,'').trim()||s;
  if(/^(صورة|صوره|بوستر|شعار|غلاف)\s+(.{3,})/i.test(s))return s.replace(/^(صورة|صوره|بوستر|شعار|غلاف)\s+(لـ|ل|عن)?\s*/i,'').trim()||s;
  if(/(إعلان صورة|اعلان صورة|توليد صورة|توليد صوره|مع صورة|مع صوره|ولد لي صورة|ارسم لي|صمم لي|image of|draw me|with an? image|generate an? image)/i.test(s))return s;
  return null;
}

function detectMemoryRequest(text){
  const s=String(text||'').trim();
  const m=s.match(/^(?:تذكر أنني|تذكر انني|تذكر أن|تذكر ان|احفظ في ذاكرتي|احفظ أن|احفظ ان|remember that|save to memory:?)\s+(.{4,500})/i);
  return m?m[1].trim():null;
}

function detectTaskRequest(text){
  const s=String(text||'').trim();
  const m=s.match(/^(?:برمج مهمة|جدول مهمة|أضف مهمة|اضف مهمة|schedule task:?|create task:?)\s+(.{4,400})/i);
  return m?m[1].trim():null;
}

function detectBrowserRequest(text){
  const s=String(text||'').trim();
  const verb=/(قم بزيارة|زيارة|زور|زر|ادخل|افتح|تصفح|افحص|اذهب إلى|اذهب الى|visit|open|browse|go to|inspect|navigate to)/i;
  const urlMatch=s.match(/https?:\/\/[^\s]+/i);
  if(urlMatch)return {url:urlMatch[0].replace(/[.,،؛!?)]+$/,''),goal:s};
  const domMatch=s.match(/\b((?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|ai|app|co|dz|fr|gg|me|tv|space|cloud|pages\.dev|workers\.dev)(?:\/[^\s]*)?)/i);
  if(domMatch&&(verb.test(s)||s.split(/\s+/).length<=3)){
    return {url:'https://'+domMatch[1].replace(/[.,،؛!?)]+$/,''),goal:s};
  }
  const known=[
    ['youtube','https://www.youtube.com'],['يوتيوب','https://www.youtube.com'],
    ['google','https://www.google.com'],['جوجل','https://www.google.com'],['قوقل','https://www.google.com'],
    ['github','https://github.com'],['جيتهاب','https://github.com'],
    ['cloudflare','https://dash.cloudflare.com'],['كلاودفلير','https://dash.cloudflare.com'],
    ['facebook','https://www.facebook.com'],['فيسبوك','https://www.facebook.com'],
  ];
  if(verb.test(s)){
    const low=s.toLowerCase();
    for(const [k,u] of known)if(low.includes(k))return {url:u,goal:s};
  }
  return null;
}

function detectInlineLinkSetup(text){
  const s=String(text||'').trim();
  const u=s.match(/https:\/\/[^\s]+/i);
  if(!u)return null;
  if(/(متصفح لينيكس|linux browser|hf\.space)/i.test(s))return {kind:'linux',url:u[0]};
  if(/(pachat|باشات|باتشات)/i.test(s))return {kind:'pachat',url:u[0]};
  return null;
}

function detectInlineListRequest(text){
  const s=String(text||'').trim();
  if(/(ما هي ذاكرتي|اعرض ذاكرتي|ذاكرتي|my memory|show memory)/i.test(s))return 'memory';
  if(/(اعرض مهامي|ما هي مهامي|مهامي المجدولة|my tasks|show tasks)/i.test(s))return 'tasks';
  return null;
}

// --- Inline Live Web Reader / Linux Chromium Viewport (never clipped) ---
async function runInlineBrowserTask(targetUrl,goal){
  document.body.classList.add('has-thread');
  $('#send').disabled=true;
  setOrb('thinking');
  const card=document.createElement('div');
  card.className='muse-browser';
  const linuxUrl=localStorage.getItem('emperor_linux_browser_url')||'';
  let domain=targetUrl.replace(/^https?:\/\//,'').split('/')[0];
  let takeover=false, expanded=false;

  card.innerHTML=`
    <div class="muse-bar">
      <div class="muse-url-wrap">
        <span class="muse-dot"></span>
        <span class="muse-url">${esc(domain)}</span>
      </div>
      <span class="muse-state">${lang==='ar'?'جارٍ القراءة…':'Reading…'}</span>
    </div>
    ${linuxUrl?`<div class="muse-stage"><iframe src="${esc(linuxUrl)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe></div>`:''}
    <div class="muse-steps">
      <div class="muse-step" data-st="1"><span class="muse-step-mark"></span><span>${lang==='ar'?'قراءة الصفحة والتحقق من الرابط':'Fetching & inspecting '+esc(domain)}</span></div>
      <div class="muse-step" data-st="2"><span class="muse-step-mark"></span><span>${lang==='ar'?'استخراج المحتوى والخانات والروابط':'Extracting readable content, fields, and links'}</span></div>
    </div>
    <div class="muse-excerpt" hidden></div>
    <div class="muse-plan" hidden></div>
    <div class="muse-controls">
      <div class="muse-ctrl-group">
        ${linuxUrl?`<button type="button" class="muse-btn primary" data-act="expand">${lang==='ar'?'توسيع متصفح لينيكس':'Expand Linux Browser'}</button>`:''}
        <a class="muse-btn primary" href="${esc(targetUrl)}" target="_blank" rel="noopener">${lang==='ar'?'فتح الموقع للتحكم':'Open Site Directly'}</a>
        <button type="button" class="muse-btn" data-act="continue">${lang==='ar'?'تحليل بالوكيل':'Analyze with Agent'}</button>
      </div>
    </div>`;

  $('#thread').append(card);
  scrollThread();

  const dot=card.querySelector('.muse-dot');
  const stateEl=card.querySelector('.muse-state');
  const excerptEl=card.querySelector('.muse-excerpt');
  const planEl=card.querySelector('.muse-plan');
  const expBtn=card.querySelector('[data-act="expand"]');
  const contBtn=card.querySelector('[data-act="continue"]');
  const markStep=n=>{const el=card.querySelector(`[data-st="${n}"]`);if(el)el.classList.add('done')};

  if(expBtn){
    const stage=card.querySelector('.muse-stage');
    expBtn.onclick=()=>{
      expanded=!expanded;
      stage.classList.toggle('expanded',expanded);
      expBtn.textContent=expanded?(lang==='ar'?'تصغير':'Collapse'):(lang==='ar'?'توسيع متصفح لينيكس':'Expand Linux Browser');
      scrollThread();
    };
  }

  let inspectedData=null;
  contBtn.onclick=async()=>{
    dot.className='muse-dot';
    stateEl.textContent=lang==='ar'?'جارٍ التحليل…':'Analyzing…';
    try{
      const r=await fetch('/api/browser/plan',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({url:targetUrl,goal:goal||'Summarize and suggest next steps',dom:inspectedData,lang})});
      const d=await r.json().catch(()=>({}));
      if(d.plan){planEl.hidden=false;planEl.innerHTML=renderMarkdown(d.plan)}
    }catch{}
    dot.className='muse-dot live';
    stateEl.textContent=lang==='ar'?'تم التحليل':'Done';
    scrollThread();
  };

  try{
    markStep(1);
    const r=await fetch('/api/browser/inspect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:targetUrl})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&d.ok){
      inspectedData=d;
      markStep(2);
      const chips=[
        ...(d.fields||[]).slice(0,5).map(f=>`<span class="dom-chip">${esc(f.label)}</span>`),
        ...(d.buttons||[]).slice(0,4).map(b=>`<span class="dom-chip">${esc(b)}</span>`)
      ].join('');
      const summaryText=(d.description||d.excerpt||'').slice(0,320);
      excerptEl.hidden=false;
      excerptEl.innerHTML=`<strong>${esc(d.title||domain)}</strong><br>${esc(summaryText)}`
        +(chips?`<div class="dom-chips">${chips}</div>`:'')
        +(!linuxUrl?`<div style="margin-top:8px;font-size:12px;color:var(--faint)">${lang==='ar'?'للتصفح الحي بالماوس وحفظ تسجيل الدخول داخل الواجهة، أرسل في الدردشة: اربط متصفح لينيكس https://رابط-سبيس':'For full interactive Chromium inside chat, send: linux browser https://your-space.hf.space'}</div>`:'');
      dot.className='muse-dot live';
      stateEl.textContent=lang==='ar'?'تمت القراءة':'Loaded';
      history.push({role:'assistant',content:`${d.title||domain}: ${summaryText}`});
      persistCurrentSession();
      setOrb('done');setTimeout(()=>setOrb('idle'),1400);
    }else{
      excerptEl.hidden=false;
      excerptEl.textContent=lang==='ar'?'هذا الرابط محمي بتسجيل دخول خاص بك — اضغط "فتح الموقع للتحكم" لفتحه مباشرة في متصفحك.':'This URL requires your private login — tap "Open Site Directly".';
      dot.className='muse-dot live';
      stateEl.textContent=lang==='ar'?'يتطلب تسجيل دخول':'Login required';
      setOrb('idle');
    }
  }catch{
    dot.className='muse-dot live';
    stateEl.textContent=lang==='ar'?'افتحه مباشرة':'Open directly';
    setOrb('idle');
  }finally{
    $('#send').disabled=false;
    scrollThread();
  }
}

async function renderInlineListCard(kind){
  document.body.classList.add('has-thread');
  const card=document.createElement('div');
  card.className='muse-browser';
  const endpoint=kind==='memory'?'/api/memory':'/api/tasks';
  const title=kind==='memory'?(lang==='ar'?'ذاكرة الوكيل المحفوظة':'Saved Agent Memory'):(lang==='ar'?'مهامك المبرمجة':'Your Scheduled Tasks');
  card.innerHTML=`<div class="muse-bar"><div class="muse-url-wrap"><span class="muse-dot live"></span><span class="muse-url">${esc(title)}</span></div></div><div class="muse-steps" id="inlBody">${lang==='ar'?'جارٍ التحميل…':'Loading…'}</div>`;
  $('#thread').append(card);scrollThread();
  const body=card.querySelector('#inlBody');
  const load=async()=>{
    try{
      const r=await fetch(endpoint);const d=await r.json();
      const items=d.items||[];
      body.innerHTML=items.length?items.map(it=>`
        <div class="studio-item">
          <div class="studio-item-text">${esc(kind==='memory'?it.content:it.prompt)}</div>
          <div class="studio-item-acts">
            ${kind==='tasks'?`<button class="muse-btn primary" data-run="${esc(it.prompt)}">${lang==='ar'?'تشغيل':'Run'}</button>`:''}
            <button class="muse-btn" data-del="${esc(it.id)}">${lang==='ar'?'حذف':'Delete'}</button>
          </div>
        </div>`).join(''):`<p class="studio-note">${lang==='ar'?'لا توجد عناصر محفوظة بعد.':'No saved items yet.'}</p>`;
      body.querySelectorAll('[data-run]').forEach(b=>b.onclick=()=>runTextTask(b.dataset.run));
      body.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
        await fetch(endpoint+'?id='+encodeURIComponent(b.dataset.del),{method:'DELETE'}).catch(()=>{});
        load();
      });
    }catch{body.textContent=t().err}
  };
  load();
}

// --- protected human-in-the-loop approval card ---
async function proposeApprovalCard(provider,draftText){
  const clean=String(draftText||lastAnswer||document.title).trim().slice(0,1200);
  let ticket=null;
  try{
    const r=await fetch('/api/actions/propose',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({provider,actionType:'share_social',text:clean,siteUrl:location.href})});
    ticket=await r.json().catch(()=>null);
  }catch{}
  document.body.classList.add('has-thread');
  const card=document.createElement('div');
  card.className='approval-card';
  const label=provider.toUpperCase();
  card.innerHTML=`
    <div class="approval-head">${SHIELD}<span>${esc(t().approveTitle)} · ${esc(label)}</span></div>
    <div class="approval-body">${esc(clean.slice(0,320))}${clean.length>320?'…':''}</div>
    <div class="approval-actions">
      <button type="button" class="btn-approve">${esc(t().approveBtn)}</button>
      <button type="button" class="btn-deny">${esc(t().denyBtn)}</button>
    </div>`;
  const actionsEl=card.querySelector('.approval-actions');
  const finalize=async(decision)=>{
    actionsEl.querySelectorAll('button').forEach(b=>b.disabled=true);
    let res={};
    if(ticket?.actionId){
      try{
        const r=await fetch('/api/actions/execute',{method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({actionId:ticket.actionId,decision})});
        res=await r.json().catch(()=>({}));
      }catch{}
    }
    if(decision==='approve'){
      if(res.handoffUrl)window.open(res.handoffUrl,'_blank','noopener');
      actionsEl.innerHTML=`<span class="approval-done">${esc(t().approvedDone)}</span>`;
    }else{
      actionsEl.innerHTML=`<span class="approval-done denied">${esc(t().deniedDone)}</span>`;
    }
  };
  card.querySelector('.btn-approve').onclick=()=>finalize('approve');
  card.querySelector('.btn-deny').onclick=()=>finalize('deny');
  $('#thread').append(card);
  scrollThread();
}

function localClassify(text){
  const s=text.toLowerCase();
  const cats=[['code',/(code|كود|برمجه|python|javascript)/],['plan',/(plan|خطه|مشروع)/],
    ['write',/(write|اكتب|رساله|مقال)/],['explain',/(explain|اشرح|ما هو|كيف)/],
    ['ideas',/(ideas|افكار|اقترح)/],['organize',/(organize|نظم|جدول)/],['translate',/(translate|ترجم)/]];
  let category='general';
  for(const [n,re] of cats)if(re.test(s)){category=n;break}
  const words=s.split(/\s+/).filter(Boolean).length;
  return {category,complexity:words<=8?'simple':words>45?'complex':'medium'};
}
const localKey=text=>mode+':'+lang+':'+text.trim().toLowerCase();
function localCacheGet(text){
  if(!contribute)return null;
  try{return JSON.parse(localStorage.getItem('emperor_local_cache')||'{}')[localKey(text)]||null}catch{return null}
}
function localCachePut(text,answer){
  if(!contribute)return;
  try{
    const all=JSON.parse(localStorage.getItem('emperor_local_cache')||'{}');
    all[localKey(text)]=answer;
    const keys=Object.keys(all);
    while(keys.length>40)delete all[keys.shift()];
    localStorage.setItem('emperor_local_cache',JSON.stringify(all));
  }catch{}
}

async function runTextTask(text){
  const input=$('#input');
  input.value=text;
  await send();
}

async function send(){
  const input=$('#input');
  const text=input.value.trim();
  if(!text||$('#send').disabled)return;
  input.value='';input.style.height='auto';
  addUser(text);
  history.push({role:'user',content:text});
  persistCurrentSession();

  if(isConnectIntent(text)){
    const msg=lang==='ar'?'بكل سرور. اختر المنصة من لوحة الربط المحمية ووافق في صفحتها الرسمية.':'Choose a platform in the protected connect panel.';
    addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();openConnect();return;
  }

  const setupReq=detectInlineLinkSetup(text);
  if(setupReq){
    if(setupReq.kind==='linux'){
      localStorage.setItem('emperor_linux_browser_url',setupReq.url);
      const msg=lang==='ar'?'تم ربط متصفح لينيكس مباشرة بالمحادثة — سيعمل داخل أي رابط تفتحه!':'Linux Chromium linked directly to your inline chat!';
      addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
      await runInlineBrowserTask('https://github.com',text);
      return;
    }
    if(setupReq.kind==='pachat'){
      try{
        await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({webhookUrl:setupReq.url})});
        const msg=lang==='ar'?'تم ربط Pachat وتشفير الرابط بنجاح.':'Pachat connected and encrypted.';
        addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
      }catch{addAnswer(t().err,{})}
      return;
    }
  }

  const listReq=detectInlineListRequest(text);
  if(listReq){
    await renderInlineListCard(listReq);
    return;
  }

  const memReq=detectMemoryRequest(text);
  if(memReq){
    try{
      await fetch('/api/memory',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:memReq,tag:'user'})});
      const msg=t().memSaved+memReq;
      addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
    }catch{addAnswer(t().err,{})}
    return;
  }

  const taskReq=detectTaskRequest(text);
  if(taskReq){
    try{
      await fetch('/api/tasks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:taskReq.slice(0,48),prompt:taskReq,schedule:'daily'})});
      const msg=t().taskSaved+taskReq;
      addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
    }catch{addAnswer(t().err,{})}
    return;
  }

  const browserReq=detectBrowserRequest(text);
  if(browserReq){
    await runInlineBrowserTask(browserReq.url,browserReq.goal);
    return;
  }

  const actionProvider=detectSocialAction(text);
  const imgPrompt=detectImageRequest(text);

  const local=history.length<=1&&!imgPrompt?localCacheGet(text):null;
  if(local){
    addAnswer(local,{cached:true,latencyMs:0});
    history.push({role:'assistant',content:local});persistCurrentSession();
    if(actionProvider)proposeApprovalCard(actionProvider,local);
    return;
  }

  $('#send').disabled=true;
  setOrb('thinking');
  $('#activity').hidden=false;
  scrollThread();
  try{
    const res=await fetch('/api/agent',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({message:text+(linkedSites().length?'\n\n[مواقع مرتبطة بالمستخدم: '+linkedSites().map(s=>s.title+' — '+s.url).join(' | ')+']':''),mode,lang,history:history.slice(-8).map(m=>({role:m.role,content:m.content})),sessionId,
        signals:contribute?localClassify(text):null})});
    const data=await res.json().catch(()=>({}));
    if(!res.ok||(!data.answer&&!(data.images&&data.images.length)))throw new Error(data.message||t().err);
    setOrb('done');
    setTimeout(()=>setOrb('idle'),1600);
    if(data.answer)addAnswer(data.answer,data);
    if(data.images&&data.images.length)addImageGallery({images:data.images,prompt:text});
    history.push({role:'assistant',content:data.answer||'',images:data.images});
    persistCurrentSession();
    if(data.cacheKey&&!(data.images&&data.images.length))localCachePut(text,data.answer);
    if(actionProvider)proposeApprovalCard(actionProvider,data.answer);
    refreshStats();
  }catch(e){
    setOrb('idle');
    addAnswer(e.message&&e.message.length>8?e.message:t().err,{});
  }finally{
    $('#activity').hidden=true;
    $('#send').disabled=false;
    input.focus();
  }
}
$('#send').onclick=send;
const input=$('#input');
input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}
});
input.addEventListener('input',()=>{
  input.style.height='auto';
  input.style.height=Math.min(input.scrollHeight,150)+'px';
});

async function refreshStats(){
  try{
    const r=await fetch('/api/swarm-stats');
    if(!r.ok)return;
    const d=await r.json();
    const score=Math.max(0,Math.min(100,Math.round(d.score||0)));
    $('#strengthNum').textContent=score;
    $('#ringFg').style.strokeDashoffset=String(119.4*(1-score/100));
    $('#strength').title=t().strength+' '+score+'/100 · '+(d.activeNodes||0)+' · '+(d.tasksServed||0);
  }catch{}
}
async function heartbeat(){
  if(document.visibilityState!=='visible')return;
  try{await fetch('/api/heartbeat',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({sessionId,contribute})})}catch{}
}
applyLang();
heartbeat();refreshStats();
setInterval(heartbeat,45000);
setInterval(refreshStats,60000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// --- connect apps & websites ---
const PLATFORMS=[
 ['whatsapp','W','WhatsApp'],['telegram','T','Telegram'],['x','X','X'],
 ['facebook','f','Facebook'],['instagram','IG','Instagram'],['linkedin','in','LinkedIn'],
 ['google','G','Google'],['youtube','Y','YouTube'],['github','GH','GitHub'],
 ['discord','D','Discord'],['slack','S','Slack'],['notion','N','Notion'],
];
function isConnectIntent(text){
  const s=text.toLowerCase();
  const platform=/(واتساب|whatsapp|تيليغرام|تلغرام|telegram|جوجل|google|يوتيوب|youtube|فيسبوك|facebook|انستغرام|instagram|تويتر|twitter|ديسكورد|discord|سلاك|slack|نوشن|notion|github|جيتهاب|لينكدإن|linkedin)/.test(s);
  const action=/(ربط|اربط|تابع|تواصل|connect|link|follow)/.test(s);
  return platform&&action;
}
function linkedSites(){try{return JSON.parse(localStorage.getItem('emperor_sites')||'[]')}catch{return[]}}
function paintSites(){
  const list=linkedSites();
  $('#siteList').innerHTML=list.map((s,i)=>`<span>${esc(s.title||s.url)}<button type="button" data-rm-site="${i}" aria-label="remove">×</button></span>`).join('');
  document.querySelectorAll('[data-rm-site]').forEach(b=>b.onclick=()=>{
    const next=linkedSites().filter((_,idx)=>idx!==Number(b.dataset.rmSite));
    localStorage.setItem('emperor_sites',JSON.stringify(next));
    paintSites();
  });
}
async function openConnect(){
  const dlg=$('#connectDialog');
  if(!dlg.open)dlg.showModal();
  $('#connectMsg').textContent=lang==='ar'
    ?'بيئة محمية: الربط يتم عبر الصفحات الرسمية بتشفير AES-256، وكل إجراء خارجي يتطلب موافقتك.'
    :'Protected sandbox: official OAuth + AES-256 vault, explicit approval before every external action.';
  let status={};
  try{const r=await fetch('/api/connectors');const d=await r.json();(d.providers||[]).forEach(p=>status[p.id]=p)}catch{}
  $('#platformGrid').innerHTML=PLATFORMS.map(([id,icon,name])=>{
    const s=status[id]||{};
    const cls=s.connected?'connected':(s.configured||s.handoff?'ready':'');
    const st=s.connected?t().connected:(s.configured?t().tapLink:(s.handoff?t().safeSend:t().soon));
    return `<button class="platform ${cls}" data-platform="${id}"><span class="pic">${icon}</span><span class="pname">${name}</span><span class="pstate">${esc(st)}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-platform]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.platform,s=status[id]||{};
    if(s.connected){
      await fetch('/api/connect/'+id+'/disconnect',{method:'POST'}).catch(()=>{});
      $('#connectMsg').textContent=t().disconnected;
      openConnect();
      return;
    }
    if(s.configured){location.href='/connect/'+id+'/start';return}
    if(s.handoff){
      dlg.close();
      proposeApprovalCard(id,lastAnswer||(lang==='ar'?'رسالة جاهزة من الإمبراطور':'Ready message from Emperor'));
      return;
    }
    $('#connectMsg').textContent=lang==='ar'
      ?'هذه المنصة تحتاج تفعيل OAuth الرسمي مرة واحدة من مالك السيرفر (wrangler secret)، وبعدها تعمل بضغطة زر للجميع.'
      :'This platform activates with a one-time OAuth secret on the Worker, then works in one tap for everyone.';
  });
  paintSites();
}
$('#connectBtn').onclick=openConnect;
$('#connectClose').onclick=()=>$('#connectDialog').close();
$('#siteBtn').onclick=async()=>{
  const url=$('#siteUrl').value.trim();if(!url)return;
  $('#connectMsg').textContent=lang==='ar'?'جارٍ فحص وربط الموقع بأمان…':'Checking and linking site safely…';
  try{
    const r=await fetch('/api/site',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok||!d.url)throw new Error(d.error||'failed');
    const sites=linkedSites().filter(s=>s.url!==d.url);
    sites.push({url:d.url,title:d.title||d.url,summary:d.summary||''});
    localStorage.setItem('emperor_sites',JSON.stringify(sites.slice(-12)));
    $('#siteUrl').value='';paintSites();
    $('#connectMsg').textContent=(lang==='ar'?'تم ربط الموقع بأمان: ':'Linked safely: ')+(d.title||d.url);
  }catch{$('#connectMsg').textContent=lang==='ar'?'تعذّر ربط هذا الرابط. تأكد أنه موقع عام يبدأ بـ https.':'Could not link this URL. Ensure it is a public https website.'}
};
document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{
  $('#connectDialog').close();
  proposeApprovalCard(b.dataset.share,lastAnswer||document.title);
});
if(new URLSearchParams(location.search).get('connected')){history.replaceState({},'',location.pathname);openConnect()}
