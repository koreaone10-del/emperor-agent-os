// Emperor v6 — one composer, full agent studio, dual watermark-free images, smart DOM + Linux browser, memory, tasks, Pachat.
const $=s=>document.querySelector(s);
const TEXT={
  ar:{dir:'rtl',brand:'الإمبراطور',title:'ماذا نُنجز؟',ph:'اكتب مهمتك…',swarm:'سرب',fast:'سريع',
      contribute:'ساهم بجهازي',strength:'قوة السرب',
      err:'السرب مشغول لحظة. أعد المحاولة بعد قليل.',
      connected:'متصل (اضغط للفصل)',tapLink:'اضغط للربط',safeSend:'إرسال آمن بموافقتك',soon:'قريباً',
      approveTitle:'طلب موافقة أمنية — بيئة محمية',approveBtn:'موافقة وتنفيذ',denyBtn:'رفض',
      approvedDone:'تمت الموافقة والتنفيذ الآمن.',deniedDone:'تم الرفض — لم يُنفَّذ أي إجراء خارجي.',
      disconnected:'تم فصل الحساب ومسح الرمز المشفّر بأمان.',
      studioTitle:'بيئة الوكيل الذكي',tabBrowser:'المتصفح ولينيكس',tabMemory:'الذاكرة',tabTasks:'المهام',tabPachat:'Pachat',
      download:'تحميل',shareImg:'مشاركة بموافقتك',
      memSaved:'تم الحفظ في ذاكرتك الخاصة المشفرة (سيتذكرها الإمبراطور في محادثاتك القادمة): ',
      taskSaved:'تمت برمجة المهمة وحفظها في جدولك الخاص: '},
  en:{dir:'ltr',brand:'Emperor',title:'What shall we build?',ph:'Your task…',swarm:'Swarm',fast:'Fast',
      contribute:'Contribute my device',strength:'Swarm strength',
      err:'The swarm is busy for a moment. Try again shortly.',
      connected:'Connected (tap to unlink)',tapLink:'Tap to connect',safeSend:'Safe 1-tap handoff',soon:'Soon',
      approveTitle:'Protected Approval Gate',approveBtn:'Approve & Run',denyBtn:'Deny',
      approvedDone:'Approved and executed safely.',deniedDone:'Denied — no external action ran.',
      disconnected:'Account unlinked and encrypted token erased.',
      studioTitle:'Agent Studio',tabBrowser:'Browser & Linux',tabMemory:'Memory',tabTasks:'Tasks',tabPachat:'Pachat',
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
      studioTitle:'Studio Agent',tabBrowser:'Navigateur & Linux',tabMemory:'Mémoire',tabTasks:'Tâches',tabPachat:'Pachat',
      download:'Télécharger',shareImg:'Partager',
      memSaved:'Enregistré dans votre mémoire privée : ',
      taskSaved:'Tâche programmée : '},
  es:{dir:'ltr',brand:'Emperor',title:'¿Qué creamos?',ph:'Tu tarea…',swarm:'Enjambre',fast:'Rápido',
      contribute:'Contribuer',strength:'Fuerza del enjambre',
      err:'El enjambre está ocupado un momento. Inténtalo pronto.',
      connected:'Conectado (desvincular)',tapLink:'Conectar',safeSend:'Envío seguro',soon:'Pronto',
      approveTitle:'Aprobación protegida',approveBtn:'Aprobar',denyBtn:'Rechazar',
      approvedDone:'Aprobado y ejecutado de forma segura.',deniedDone:'Rechazado — sin acción externa.',
      disconnected:'Cuenta desvinculada y token borrado.',
      studioTitle:'Estudio Agente',tabBrowser:'Navegador y Linux',tabMemory:'Memoria',tabTasks:'Tareas',tabPachat:'Pachat',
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

// discreet settings menu: device contribution + language, nothing else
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

// --- safe markdown-lite for answers ---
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
  const head=lang==='ar'
    ?`تم توليد الصور بالتزامن بدون مفاتيح وبدون علامة مائية:`
    :`Generated simultaneously without API keys or watermarks:`;
  wrap.innerHTML=`<p>${esc(head)}</p><div class="img-grid">${imgs.map((im,idx)=>`
    <div class="img-card">
      <img src="${esc(im.url)}" alt="${esc(data.prompt||'generated image')}" loading="lazy">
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

// --- intent detectors (v6) ---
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
  const re=/^(ارسم|ولّد|ولد|صمم|اصنع|أنشئ|انشئ|generate|create|draw|make)\s+(لي\s+)?(صورة|صوره|تصميم|شعار|غلاف|بوستر|an?\s+image|a\s+photo|picture|logo|poster)/i;
  if(re.test(s)||/(مع صورة|مع صوره|توليد صورة|توليد صوره|ولد لي صورة|ارسم لي|image of|draw me|with an? image)/i.test(s)){
    return s.replace(re,'').trim()||s;
  }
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
  if(urlMatch&&(verb.test(s)||s===urlMatch[0])){
    return {url:urlMatch[0].replace(/[.,،؛!?)]+$/,''),goal:s};
  }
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
  if(/(افتح المتصفح|متصفح لينيكس|open browser|linux browser)/i.test(s)){
    return {url:'https://www.google.com',goal:s};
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
      <span class="muse-state">${lang==='ar'?'الوكيل يتصفح الآن…':'Agent browsing…'}</span>
    </div>
    <div class="muse-stage">
      ${linuxUrl
        ? `<iframe class="locked" src="${esc(linuxUrl)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>
           <span class="muse-overlay-tag">${lang==='ar'?'متصفح لينيكس مباشر · تحكم الوكيل':'Live Linux Browser · Agent Control'}</span>`
        : `<div class="muse-hero-site">
             <img class="muse-fav" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128" alt="">
             <div class="muse-site-title">${esc(domain)}</div>
             <div class="muse-site-sub">${lang==='ar'?'جارٍ الاتصال الآمن وقراءة الخانات والأزرار…':'Connecting safely and inspecting page fields…'}</div>
           </div>`}
    </div>
    <div class="muse-steps">
      <div class="muse-step" data-st="1"><span class="muse-step-mark"></span><span>${lang==='ar'?'فتح الاتصال الآمن بالموقع':'Opening secure connection to '+esc(domain)}</span></div>
      <div class="muse-step" data-st="2"><span class="muse-step-mark"></span><span>${lang==='ar'?'فهم الخانات والأزرار والروابط':'Inspecting form fields, buttons, and links'}</span></div>
      <div class="muse-step" data-st="3"><span class="muse-step-mark"></span><span>${lang==='ar'?'تجهيز خطة التنفيذ للتدخل أو المتابعة':'Preparing execution plan for takeover or continuation'}</span></div>
    </div>
    <div class="muse-plan" hidden></div>
    <div class="muse-controls">
      <div class="muse-ctrl-group">
        <button type="button" class="muse-btn primary" data-act="takeover">${lang==='ar'?'تدخّل واستلم التحكم':'Take Over Control'}</button>
        <button type="button" class="muse-btn" data-act="expand">${lang==='ar'?'توسيع النافذة':'Expand'}</button>
        <button type="button" class="muse-btn" data-act="continue">${lang==='ar'?'إعادة للوكيل':'Hand Back'}</button>
      </div>
      <a class="muse-btn" href="${esc(targetUrl)}" target="_blank" rel="noopener">${lang==='ar'?'فتح مباشر':'Open Site'}</a>
    </div>`;

  $('#thread').append(card);
  scrollThread();

  const dot=card.querySelector('.muse-dot');
  const stateEl=card.querySelector('.muse-state');
  const stage=card.querySelector('.muse-stage');
  const planEl=card.querySelector('.muse-plan');
  const takeBtn=card.querySelector('[data-act="takeover"]');
  const expBtn=card.querySelector('[data-act="expand"]');
  const contBtn=card.querySelector('[data-act="continue"]');

  const markStep=n=>{const el=card.querySelector(`[data-st="${n}"]`);if(el)el.classList.add('done')};

  takeBtn.onclick=()=>{
    takeover=!takeover;
    takeBtn.classList.toggle('takeover-on',takeover);
    dot.className='muse-dot '+(takeover?'user':'live');
    stateEl.textContent=takeover
      ?(lang==='ar'?'تحكم المستخدم نشط':'User Control Active')
      :(lang==='ar'?'الوكيل جاهز للمتابعة':'Agent Ready');
    takeBtn.textContent=takeover
      ?(lang==='ar'?'تحكمك نشط (اضغط للإنهاء)':'In Control (Tap to release)')
      :(lang==='ar'?'تدخّل واستلم التحكم':'Take Over Control');
    const fr=stage.querySelector('iframe');
    if(fr){
      fr.classList.toggle('locked',!takeover);
      const tag=stage.querySelector('.muse-overlay-tag');
      if(tag)tag.textContent=takeover?(lang==='ar'?'تحكم المستخدم المباشر':'Live User Takeover'):(lang==='ar'?'متصفح لينيكس مباشر · تحكم الوكيل':'Live Linux Browser · Agent Control');
      if(takeover&&!expanded){expanded=true;stage.classList.add('expanded');expBtn.textContent=lang==='ar'?'تصغير':'Collapse'}
    }else if(takeover){
      window.open(targetUrl,'_blank','noopener');
    }
  };

  expBtn.onclick=()=>{
    expanded=!expanded;
    stage.classList.toggle('expanded',expanded);
    expBtn.textContent=expanded?(lang==='ar'?'تصغير':'Collapse'):(lang==='ar'?'توسيع النافذة':'Expand');
    scrollThread();
  };

  let inspectedData=null;
  contBtn.onclick=async()=>{
    takeover=false;
    takeBtn.classList.remove('takeover-on');
    takeBtn.textContent=lang==='ar'?'تدخّل واستلم التحكم':'Take Over Control';
    const fr=stage.querySelector('iframe');
    if(fr)fr.classList.add('locked');
    dot.className='muse-dot';
    stateEl.textContent=lang==='ar'?'الوكيل يستأنف المهمة…':'Agent resuming task…';
    try{
      const r=await fetch('/api/browser/plan',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({url:targetUrl,goal:goal||'Follow up on this page',dom:inspectedData,lang})});
      const d=await r.json().catch(()=>({}));
      if(d.plan){planEl.hidden=false;planEl.innerHTML=renderMarkdown(d.plan)}
    }catch{}
    dot.className='muse-dot live';
    stateEl.textContent=lang==='ar'?'تم استلام المتابعة':'Agent Resumed';
    scrollThread();
  };

  try{
    markStep(1);
    const r=await fetch('/api/browser/inspect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:targetUrl})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&d.ok){
      inspectedData=d;
      lastInspectedDom=d;lastInspectedUrl=d.url;
      markStep(2);
      if(!linuxUrl){
        const chips=[
          ...(d.fields||[]).slice(0,6).map(f=>`<span class="dom-chip">${esc(f.label)}</span>`),
          ...(d.buttons||[]).slice(0,4).map(b=>`<span class="dom-chip">${esc(b)}</span>`)
        ].join('');
        stage.innerHTML=(d.ogImage?`<img class="muse-og" src="${esc(d.ogImage)}" alt="">`:'')
          +`<div class="muse-hero-site">
              <img class="muse-fav" src="${esc(d.favicon||('https://www.google.com/s2/favicons?domain='+encodeURIComponent(domain)+'&sz=128'))}" alt="">
              <div class="muse-site-title">${esc(d.title||domain)}</div>
              <div class="muse-site-sub">${esc((d.description||d.summary||'').slice(0,180))}</div>
              ${chips?`<div class="dom-chips" style="justify-content:center">${chips}</div>`:''}
            </div>`;
      }
      const pr=await fetch('/api/browser/plan',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({url:d.url||targetUrl,goal,dom:d,lang})});
      const pd=await pr.json().catch(()=>({}));
      markStep(3);
      if(pd.plan){
        planEl.hidden=false;
        planEl.innerHTML=renderMarkdown(pd.plan);
        lastAnswer=pd.plan;
        history.push({role:'assistant',content:pd.plan});
      }
      dot.className='muse-dot live';
      stateEl.textContent=lang==='ar'?'جاهز · يمكنك التدخل أو المتابعة':'Live · Ready for takeover';
      setOrb('done');setTimeout(()=>setOrb('idle'),1600);
    }else{
      dot.className='muse-dot live';
      stateEl.textContent=lang==='ar'?'تم الفتح · تدخّل يدوياً':'Opened · Manual takeover ready';
      setOrb('idle');
    }
  }catch{
    dot.className='muse-dot live';
    stateEl.textContent=lang==='ar'?'جاهز للفتح المباشر':'Ready for direct open';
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

// --- opt-in device contribution: local classification + on-device cache only ---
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

  if(isConnectIntent(text)){
    const msg=lang==='ar'?'بكل سرور. اختر المنصة من لوحة الربط المحمية ووافق في صفحتها الرسمية — ولن يُنفَّذ أي إجراء خارجي إلا بعد موافقتك الصريحة.':'Choose a platform in the protected connect panel and approve on its official page.';
    addAnswer(msg,{});history.push({role:'assistant',content:msg});openConnect();return;
  }

  const setupReq=detectInlineLinkSetup(text);
  if(setupReq){
    if(setupReq.kind==='linux'){
      localStorage.setItem('emperor_linux_browser_url',setupReq.url);
      addAnswer(lang==='ar'?'تم حفظ متصفح لينيكس وربطه مباشرة بالواجهة — سيعمل تلقائياً داخل كل مهمة تصفح!':'Linux Chromium browser linked directly to your inline chat viewport!',{});
      await runInlineBrowserTask('https://github.com',text);
      return;
    }
    if(setupReq.kind==='pachat'){
      try{
        await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({webhookUrl:setupReq.url})});
        addAnswer(lang==='ar'?'تم ربط Pachat وتشفير الرابط بنجاح داخل الواجهة.':'Pachat connected and encrypted inline.',{});
      }catch{addAnswer(t().err,{})}
      return;
    }
  }

  const listReq=detectInlineListRequest(text);
  if(listReq){
    await renderInlineListCard(listReq);
    return;
  }

  const browserReq=detectBrowserRequest(text);
  if(browserReq){
    await runInlineBrowserTask(browserReq.url,browserReq.goal);
    return;
  }

  const memReq=detectMemoryRequest(text);
  if(memReq){
    try{
      await fetch('/api/memory',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:memReq,tag:'user'})});
      const msg=t().memSaved+memReq;
      addAnswer(msg,{});history.push({role:'assistant',content:msg});
    }catch{addAnswer(t().err,{})}
    return;
  }

  const taskReq=detectTaskRequest(text);
  if(taskReq){
    try{
      await fetch('/api/tasks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:taskReq.slice(0,48),prompt:taskReq,schedule:'daily'})});
      const msg=t().taskSaved+taskReq;
      addAnswer(msg,{});history.push({role:'assistant',content:msg});
    }catch{addAnswer(t().err,{})}
    return;
  }

  const actionProvider=detectSocialAction(text);
  const imgPrompt=detectImageRequest(text);
  const pureImage=!!imgPrompt&&!actionProvider&&!/(منشور|بوست|مقال|خطة|اشرح|اكتب|post|article|plan|explain)/i.test(text);

  if(pureImage){
    $('#send').disabled=true;setOrb('thinking');$('#activity').hidden=false;scrollThread();
    try{
      const r=await fetch('/api/image',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:imgPrompt})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.images?.length)throw new Error(d.message||t().err);
      setOrb('done');setTimeout(()=>setOrb('idle'),1600);
      addImageGallery(d);
    }catch(e){
      setOrb('idle');addAnswer(e.message||t().err,{});
    }finally{
      $('#activity').hidden=true;$('#send').disabled=false;input.focus();
    }
    return;
  }

  const local=history.length<=1&&!imgPrompt?localCacheGet(text):null;
  if(local){
    addAnswer(local,{cached:true,latencyMs:0});
    history.push({role:'assistant',content:local});
    if(actionProvider)proposeApprovalCard(actionProvider,local);
    return;
  }

  $('#send').disabled=true;
  setOrb('thinking');
  $('#activity').hidden=false;
  scrollThread();
  try{
    const agentReq=fetch('/api/agent',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({message:text+(linkedSites().length?'\n\n[مواقع مرتبطة بالمستخدم: '+linkedSites().map(s=>s.title+' — '+s.url+(s.summary?' — '+s.summary.slice(0,240):'')).join(' | ')+']':''),mode,lang,history:history.slice(-8),sessionId,
        signals:contribute?localClassify(text):null})}).then(async r=>({ok:r.ok,data:await r.json().catch(()=>({}))}));
    const imgReq=imgPrompt
      ?fetch('/api/image',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:imgPrompt})}).then(r=>r.json().catch(()=>null)).catch(()=>null)
      :Promise.resolve(null);

    const [agentRes,imgData]=await Promise.all([agentReq,imgReq]);
    if(!agentRes.ok||!agentRes.data.answer)throw new Error(agentRes.data.message||t().err);
    setOrb('done');
    setTimeout(()=>setOrb('idle'),1800);
    addAnswer(agentRes.data.answer,agentRes.data);
    history.push({role:'assistant',content:agentRes.data.answer});
    if(agentRes.data.cacheKey)localCachePut(text,agentRes.data.answer);
    if(imgData&&imgData.images?.length)addImageGallery(imgData);
    if(actionProvider)proposeApprovalCard(actionProvider,agentRes.data.answer);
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

// --- swarm strength: one discreet ring, real counters ---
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

// --- v6 Agent Studio Dialog (Browser + Linux Chromium + Memory + Tasks + Pachat) ---
let studioTab='browser', lastInspectedDom=null, lastInspectedUrl='';

function openStudio(tab='browser',prefillUrl=''){
  studioTab=tab;
  const dlg=$('#studioDialog');
  if(!dlg.open)dlg.showModal();
  renderStudio(prefillUrl);
}
$('#studioBtn').onclick=()=>openStudio(studioTab);

function renderStudio(prefillUrl=''){
  const dlg=$('#studioDialog');
  dlg.innerHTML=`
    <div class="sheet-head">
      <h2>${esc(t().studioTitle)}</h2>
      <button id="studioClose" class="icon-btn" aria-label="close">${CLOSE_SVG}</button>
    </div>
    <div class="studio-tabs" role="tablist">
      <button class="studio-tab ${studioTab==='browser'?'active':''}" data-stab="browser">${esc(t().tabBrowser)}</button>
      <button class="studio-tab ${studioTab==='memory'?'active':''}" data-stab="memory">${esc(t().tabMemory)}</button>
      <button class="studio-tab ${studioTab==='tasks'?'active':''}" data-stab="tasks">${esc(t().tabTasks)}</button>
      <button class="studio-tab ${studioTab==='pachat'?'active':''}" data-stab="pachat">${esc(t().tabPachat)}</button>
    </div>
    <div id="studioPane" class="studio-pane"></div>`;
  $('#studioClose').onclick=()=>dlg.close();
  dlg.querySelectorAll('[data-stab]').forEach(b=>b.onclick=()=>{studioTab=b.dataset.stab;renderStudio()});
  if(studioTab==='browser')renderBrowserTab(prefillUrl);
  else if(studioTab==='memory')renderMemoryTab();
  else if(studioTab==='tasks')renderTasksTab();
  else renderPachatTab();
}

function renderBrowserTab(prefillUrl=''){
  const pane=$('#studioPane');
  const savedLinux=localStorage.getItem('emperor_linux_browser_url')||'';
  pane.innerHTML=`
    <div class="studio-box">
      <h3>${lang==='ar'?'فاحص المتصفح الذكي وفهم الخانات (DOM Agent)':'Smart DOM Inspector & Field Planner'}</h3>
      <p class="studio-note">${lang==='ar'?'أدخل أي رابط موقع عام ليفهم الوكيل الحقول والأزرار والروابط ويضع خطة تنفيذ خطوة بخطوة:':'Inspect any public HTTPS page to extract form fields, buttons, and build a step-by-step plan:'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="brUrl" type="url" placeholder="https://github.com" value="${esc(prefillUrl||lastInspectedUrl)}">
        <button id="brInspectBtn" class="studio-btn">${lang==='ar'?'فحص الصفحة':'Inspect'}</button>
      </div>
      <div class="studio-row" style="margin-top:8px">
        <input id="brGoal" type="text" placeholder="${lang==='ar'?'ماذا تريد أن ينفذ الوكيل داخل هذه الصفحة؟':'What should the agent do on this page?'}">
        <button id="brPlanBtn" class="studio-btn ghost">${lang==='ar'?'تخطيط التنفيذ':'Plan Action'}</button>
      </div>
      <div id="brOut" class="studio-note" style="margin-top:10px"></div>
    </div>
    <div class="studio-box">
      <h3>${lang==='ar'?'متصفح لينيكس الحديث داخل الواجهة (جلسات محفوظة لـ GitHub و Cloudflare و YouTube)':'Embedded Linux Chromium Desktop (Persistent Sessions)'}</h3>
      <p class="studio-note">${lang==='ar'?'ارفع مجلد linux-browser المرفق على Hugging Face Spaces مجاناً، ثم الصق رابطه هنا ليفتح متصفح كروميوم لينيكس كامل داخل الإمبراطور وتحفظ فيه تسجيلاتك:':'Deploy the bundled linux-browser folder to a free Hugging Face Space, then paste its HTTPS URL here to run persistent Linux Chromium inside Emperor:'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="linuxUrl" type="url" placeholder="https://your-name-emperor-linux-browser.hf.space" value="${esc(savedLinux)}">
        <button id="linuxSaveBtn" class="studio-btn">${lang==='ar'?'فتح وحفظ':'Launch'}</button>
      </div>
      <div id="linuxFrameWrap">${savedLinux?`<iframe class="linux-frame" src="${esc(savedLinux)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>`:''}</div>
    </div>`;

  const doInspect=async()=>{
    const url=$('#brUrl').value.trim();if(!url)return;
    $('#brOut').textContent=lang==='ar'?'جارٍ قراءة بنية الصفحة واستخراج الخانات والأزرار…':'Inspecting DOM fields and buttons…';
    try{
      const r=await fetch('/api/browser/inspect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.ok)throw new Error(d.error||'failed');
      lastInspectedDom=d;lastInspectedUrl=d.url;
      const fields=(d.fields||[]).map(f=>`<span class="dom-chip">${esc(f.label)} (${esc(f.type)})</span>`).join('');
      const btns=(d.buttons||[]).map(b=>`<span class="dom-chip">${esc(b)}</span>`).join('');
      $('#brOut').innerHTML=`<strong>${esc(d.title)}</strong><br>${esc((d.description||d.summary||'').slice(0,220))}`
        +(fields?`<div class="dom-chips">${fields}</div>`:'')
        +(btns?`<div class="dom-chips">${btns}</div>`:'');
    }catch{$('#brOut').textContent=lang==='ar'?'تعذّر فحص هذا الرابط. تأكد أنه رابط HTTPS عام.':'Could not inspect URL. Ensure it is a public HTTPS site.'}
  };
  $('#brInspectBtn').onclick=doInspect;
  if(prefillUrl)doInspect();

  $('#brPlanBtn').onclick=async()=>{
    const url=$('#brUrl').value.trim()||lastInspectedUrl;
    const goal=$('#brGoal').value.trim();
    if(!url||!goal){$('#brOut').textContent=lang==='ar'?'أدخل الرابط والهدف أولاً.':'Enter URL and goal first.';return}
    $('#brOut').textContent=lang==='ar'?'جارٍ إعداد خطة التصفح والتنفيذ…':'Building browser execution plan…';
    try{
      const r=await fetch('/api/browser/plan',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({url,goal,dom:lastInspectedDom,lang})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.plan)throw new Error(d.error||'failed');
      $('#brOut').innerHTML=renderMarkdown(d.plan);
    }catch{$('#brOut').textContent=t().err}
  };

  $('#linuxSaveBtn').onclick=()=>{
    const u=$('#linuxUrl').value.trim();
    if(!u.startsWith('https://')){return}
    localStorage.setItem('emperor_linux_browser_url',u);
    $('#linuxFrameWrap').innerHTML=`<iframe class="linux-frame" src="${esc(u)}" allow="clipboard-read; clipboard-write; fullscreen"></iframe>`;
  };
}

async function renderMemoryTab(){
  const pane=$('#studioPane');
  pane.innerHTML=`
    <div class="studio-box">
      <h3>${lang==='ar'?'ذاكرة الوكيل طويلة المدى (معزولة ومشفرة لك)':'Private Long-Term Memory'}</h3>
      <p class="studio-note">${lang==='ar'?'كل معلومة تحفظها هنا يتذكرها الإمبراطور تلقائياً في محادثاتك القادمة (أو اكتب في الدردشة: تذكر أن ...).':'Facts saved here are automatically injected into your future agent turns.'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="memInput" type="text" placeholder="${lang==='ar'?'مثال: أعمل من Termux على الهاتف وأفضل الحلول المجانية':'Example: I prefer concise Arabic replies'}">
        <button id="memAddBtn" class="studio-btn">${lang==='ar'?'حفظ':'Save'}</button>
      </div>
    </div>
    <div id="memList" class="studio-list"></div>`;
  const load=async()=>{
    try{
      const r=await fetch('/api/memory');const d=await r.json();
      const items=d.items||[];
      $('#memList').innerHTML=items.length?items.map(it=>`
        <div class="studio-item">
          <div class="studio-item-text">${esc(it.content)}</div>
          <div class="studio-item-acts"><button class="studio-btn ghost" data-del-mem="${esc(it.id)}">${lang==='ar'?'حذف':'Delete'}</button></div>
        </div>`).join(''):`<p class="studio-note">${lang==='ar'?'لا توجد ذكريات محفوظة بعد.':'No memories saved yet.'}</p>`;
      pane.querySelectorAll('[data-del-mem]').forEach(b=>b.onclick=async()=>{
        await fetch('/api/memory?id='+encodeURIComponent(b.dataset.delMem),{method:'DELETE'}).catch(()=>{});
        load();
      });
    }catch{}
  };
  $('#memAddBtn').onclick=async()=>{
    const v=$('#memInput').value.trim();if(!v)return;
    await fetch('/api/memory',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:v,tag:'user'})}).catch(()=>{});
    $('#memInput').value='';load();
  };
  load();
}

async function renderTasksTab(){
  const pane=$('#studioPane');
  pane.innerHTML=`
    <div class="studio-box">
      <h3>${lang==='ar'?'برمجة وجدولة مهام الوكيل':'Scheduled Agent Tasks'}</h3>
      <p class="studio-note">${lang==='ar'?'احفظ مهامك المتكررة وشغّلها بضغطة زر أو عبر جدولك التلقائي (أو اكتب في الدردشة: برمج مهمة ...).':'Save recurring tasks and run them in one tap or via cron triggers.'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="taskPrompt" type="text" placeholder="${lang==='ar'?'اكتب المهمة المبرمجة (مثال: جهّز منشور فيسبوك يومي مع صورة عن التقنية)':'Task prompt'}">
        <button id="taskAddBtn" class="studio-btn">${lang==='ar'?'برمجة':'Schedule'}</button>
      </div>
    </div>
    <div id="taskList" class="studio-list"></div>`;
  const load=async()=>{
    try{
      const r=await fetch('/api/tasks');const d=await r.json();
      const items=d.items||[];
      $('#taskList').innerHTML=items.length?items.map(it=>`
        <div class="studio-item">
          <div class="studio-item-text">${esc(it.prompt)}<span class="studio-item-meta">${esc(it.schedule||'daily')}</span></div>
          <div class="studio-item-acts">
            <button class="studio-btn" data-run-task="${esc(it.prompt)}">${lang==='ar'?'تشغيل الآن':'Run'}</button>
            <button class="studio-btn ghost" data-del-task="${esc(it.id)}">${lang==='ar'?'حذف':'Delete'}</button>
          </div>
        </div>`).join(''):`<p class="studio-note">${lang==='ar'?'لا توجد مهام مبرمجة بعد.':'No scheduled tasks yet.'}</p>`;
      pane.querySelectorAll('[data-run-task]').forEach(b=>b.onclick=()=>{
        $('#studioDialog').close();
        runTextTask(b.dataset.runTask);
      });
      pane.querySelectorAll('[data-del-task]').forEach(b=>b.onclick=async()=>{
        await fetch('/api/tasks?id='+encodeURIComponent(b.dataset.delTask),{method:'DELETE'}).catch(()=>{});
        load();
      });
    }catch{}
  };
  $('#taskAddBtn').onclick=async()=>{
    const v=$('#taskPrompt').value.trim();if(!v)return;
    await fetch('/api/tasks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:v.slice(0,48),prompt:v,schedule:'daily'})}).catch(()=>{});
    $('#taskPrompt').value='';load();
  };
  load();
}

function renderPachatTab(){
  const pane=$('#studioPane');
  const inbound=`${location.origin}/api/pachat/webhook`;
  pane.innerHTML=`
    <div class="studio-box">
      <h3>${lang==='ar'?'جسر الربط مع Pachat (مجموعة الوكلاء)':'Pachat Multi-Agent Bridge'}</h3>
      <p class="studio-note">${lang==='ar'?'رابط الاستقبال الخاص بالإمبراطور (ضعه في Pachat ليرد الإمبراطور تلقائياً داخل المجموعة):':'Emperor Inbound Webhook URL (paste into Pachat):'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="pachatIn" type="text" readonly value="${esc(inbound)}">
        <button id="pachatCopy" class="studio-btn ghost">${lang==='ar'?'نسخ':'Copy'}</button>
      </div>
      <p class="studio-note" style="margin-top:12px">${lang==='ar'?'رابط الإرسال إلى Pachat (يُحفظ مشفراً بـ AES-256، ولا يُرسل إلا بعد موافقتك):':'Pachat Outbound Webhook URL (stored with AES-256-GCM):'}</p>
      <div class="studio-row" style="margin-top:8px">
        <input id="pachatOut" type="url" placeholder="https://pachat.../webhook">
        <button id="pachatSave" class="studio-btn">${lang==='ar'?'ربط Pachat':'Connect'}</button>
      </div>
      <div class="studio-row" style="margin-top:10px">
        <button id="pachatTest" class="studio-btn ghost">${lang==='ar'?'إرسال رسالة تجريبية بموافقتك':'Send Test via Approval'}</button>
      </div>
      <p id="pachatMsg" class="studio-note" style="margin-top:8px"></p>
    </div>`;
  $('#pachatCopy').onclick=()=>{
    navigator.clipboard?.writeText(inbound).catch(()=>{});
    $('#pachatMsg').textContent=lang==='ar'?'تم نسخ رابط الاستقبال.':'Inbound webhook copied.';
  };
  $('#pachatSave').onclick=async()=>{
    const webhookUrl=$('#pachatOut').value.trim();if(!webhookUrl)return;
    try{
      const r=await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({webhookUrl})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.ok)throw new Error(d.error||'failed');
      $('#pachatMsg').textContent=lang==='ar'?'تم ربط Pachat وتشفير الرابط بنجاح.':'Pachat connected and encrypted.';
    }catch{$('#pachatMsg').textContent=lang==='ar'?'تأكد أن الرابط يبدأ بـ https:// وهو رابط عام.':'Ensure it is a valid public https:// URL.'}
  };
  $('#pachatTest').onclick=()=>{
    $('#studioDialog').close();
    proposeApprovalCard('pachat',lastAnswer||(lang==='ar'?'تحية من Emperor Agent OS إلى مجموعة Pachat':'Hello from Emperor Agent OS to Pachat'));
  };
}

// --- connect apps & websites: one discreet button, protected sheet ---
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
