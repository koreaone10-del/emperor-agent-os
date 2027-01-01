// Emperor v9 Pro — Auto Device Lang + Instant Message-Lang Replies + Live Same-Origin Mini-Browser + Real Gmail OAuth + 1B Tokens Referral + Categorized Connecteurs + Saved Sessions.
const $=s=>document.querySelector(s);
const TEXT={
  ar:{dir:'rtl',brand:'الإمبراطور',title:'ماذا نُنجز؟',ph:'اكتب مهمتك…',swarm:'سرب',fast:'سريع',
      contribute:'ساهم بجهازي',strength:'قوة السرب',
      settingsMenu:'الإعدادات والحساب',connectorsMenu:'الموصّلات (Connect)',referralMenu:'الإحالة · 1B Tokens',
      err:'السرب مشغول لحظة. أعد المحاولة بعد قليل.',
      connected:'متصل',tapLink:'ربط',safeSend:'ربط آمن',soon:'قريباً',
      approveTitle:'طلب موافقة أمنية — بيئة محمية',approveBtn:'موافقة وتنفيذ',denyBtn:'رفض',
      approvedDone:'تمت الموافقة والتنفيذ الآمن.',deniedDone:'تم الرفض — لم يُنفَّذ أي إجراء خارجي.',
      disconnected:'تم فصل الحساب ومسح الرمز المشفّر بأمان.',
      sessionsTitle:'الجلسات المحفوظة',newSession:'جلسة جديدة',noSessions:'لا توجد جلسات محفوظة بعد.',
      settingsTitle:'الإعدادات',tabAccount:'الحساب',tabConn:'الموصّلات',tabRef:'الإحالة · 1B',
      download:'تحميل',shareImg:'مشاركة بموافقتك',
      memSaved:'تم الحفظ في ذاكرتك الخاصة: ',
      taskSaved:'تمت برمجة المهمة وحفظها: '},
  en:{dir:'ltr',brand:'Emperor',title:'What shall we build?',ph:'Your task…',swarm:'Swarm',fast:'Fast',
      contribute:'Contribute my device',strength:'Swarm strength',
      settingsMenu:'Settings & Account',connectorsMenu:'Connectors',referralMenu:'Referral · 1B Tokens',
      err:'The swarm is busy for a moment. Try again shortly.',
      connected:'Connected',tapLink:'Connect',safeSend:'Connect',soon:'Soon',
      approveTitle:'Protected Approval Gate',approveBtn:'Approve & Run',denyBtn:'Deny',
      approvedDone:'Approved and executed safely.',deniedDone:'Denied — no external action ran.',
      disconnected:'Account unlinked and encrypted token erased.',
      sessionsTitle:'Saved Sessions',newSession:'New Session',noSessions:'No saved sessions yet.',
      settingsTitle:'Settings',tabAccount:'Account',tabConn:'Connectors',tabRef:'Referral · 1B',
      download:'Download',shareImg:'Share safely',
      memSaved:'Saved to your private memory: ',
      taskSaved:'Task scheduled and saved: '},
  fr:{dir:'ltr',brand:'Emperor',title:'Que créons-nous ?',ph:'Votre tâche…',swarm:'Essaim',fast:'Rapide',
      contribute:'Contribuer',strength:"Force de l'essaim",
      settingsMenu:'Paramètres & Compte',connectorsMenu:'Connecteurs',referralMenu:'Parrainage · 1B Tokens',
      err:"L'essaim est occupé un instant. Réessayez bientôt.",
      connected:'Connecté',tapLink:'Connecter',safeSend:'Connecter',soon:'Bientôt',
      approveTitle:'Validation de sécurité',approveBtn:'Approuver',denyBtn:'Refuser',
      approvedDone:'Approuvé et exécuté en sécurité.',deniedDone:'Refusé — aucune action externe.',
      disconnected:'Compte déconnecté et jeton effacé.',
      sessionsTitle:'Sessions enregistrées',newSession:'Nouvelle session',noSessions:'Aucune session enregistrée.',
      settingsTitle:'Paramètres',tabAccount:'Compte',tabConn:'Connecteurs',tabRef:'Parrainage · 1B',
      download:'Télécharger',shareImg:'Partager',
      memSaved:'Enregistré dans votre mémoire privée : ',
      taskSaved:'Tâche programmée : '},
  es:{dir:'ltr',brand:'Emperor',title:'¿Qué creamos?',ph:'Tu tarea…',swarm:'Enjambre',fast:'Rápido',
      contribute:'Contribuir',strength:'Fuerza del enjambre',
      settingsMenu:'Ajustes y Cuenta',connectorsMenu:'Conectores',referralMenu:'Referidos · 1B Tokens',
      err:'El enjambre está ocupado un momento. Inténtalo pronto.',
      connected:'Conectado',tapLink:'Conectar',safeSend:'Conectar',soon:'Pronto',
      approveTitle:'Aprobación protegida',approveBtn:'Aprobar',denyBtn:'Rechazar',
      approvedDone:'Aprobado y ejecutado de forma segura.',deniedDone:'Rechazado — sin acción externa.',
      disconnected:'Cuenta desvinculada y token borrado.',
      sessionsTitle:'Sesiones guardadas',newSession:'Nueva sesión',noSessions:'Aún no hay sesiones guardadas.',
      settingsTitle:'Ajustes',tabAccount:'Cuenta',tabConn:'Conectores',tabRef:'Referidos · 1B',
      download:'Descargar',shareImg:'Compartir',
      memSaved:'Guardado en tu memoria privada: ',
      taskSaved:'Tarea programada: '},
};

const deviceLang=()=>{
  const nav=(navigator.language||'ar').slice(0,2).toLowerCase();
  return TEXT[nav]?nav:'ar';
};
let langPref=localStorage.getItem('lang_pref')||'auto';
let lang=langPref==='auto'?deviceLang():(TEXT[langPref]?langPref:deviceLang());
let mode='swarm', history=[], accountInfo=null;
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
  lang=langPref==='auto'?deviceLang():(TEXT[langPref]?langPref:deviceLang());
  document.documentElement.lang=lang;
  document.documentElement.dir=t().dir;
  const customNm=localStorage.getItem('emperor_agent_name')||'';
  $('#brandName').textContent=customNm||t().brand;
  const nmLbl=$('#agentNameLabel');
  if(nmLbl)nmLbl.textContent=customNm||t().brand;
  $('#title').textContent=t().title;
  $('#input').placeholder=t().ph;
  $('#modeSwarm').textContent=t().swarm;
  $('#modeFast').textContent=t().fast;
  $('#contributeLabel').textContent=t().contribute;
  $('#settingsMenuLabel').textContent=t().settingsMenu;
  $('#connectorsMenuLabel').textContent=t().connectorsMenu;
  $('#referralMenuLabel').textContent=t().referralMenu;
  $('#strength').title=t().strength;
  document.querySelectorAll('#langRow button').forEach(b=>b.classList.toggle('on',b.dataset.lang===langPref));
  localStorage.setItem('lang_pref',langPref);
}
document.querySelectorAll('#langRow button').forEach(b=>b.onclick=()=>{langPref=b.dataset.lang;applyLang()});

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
const closeMenu=()=>{menu.hidden=true;menuBtn.setAttribute('aria-expanded','false')};
menuBtn.onclick=e=>{
  e.stopPropagation();
  menu.hidden=!menu.hidden;
  menuBtn.setAttribute('aria-expanded',String(!menu.hidden));
};
document.addEventListener('click',e=>{
  if(!menu.hidden&&!menu.contains(e.target))closeMenu();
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

function fmtTokens(n){
  const v=Number(n||0);
  if(v>=1e9)return (v/1e9).toFixed(2).replace(/\.00$/,'')+'B Tokens';
  if(v>=1e6)return (v/1e6).toFixed(1)+'M Tokens';
  return v.toLocaleString()+' Tokens';
}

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
    pill.innerHTML=BOLT+(data.latencyMs!=null?'<span>'+(data.latencyMs/1000).toFixed(2)+'s</span>':'');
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
  if(Array.isArray(data.suggestions)&&data.suggestions.length){
    const chips=document.createElement('div');
    chips.className='smart-chips';
    for(const sug of data.suggestions.slice(0,3)){
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='smart-chip';
      btn.textContent=sug;
      btn.onclick=()=>runTextTask(sug);
      chips.append(btn);
    }
    d.append(chips);
  }
  $('#thread').append(d);scrollThread();
  return d;
}
function notifyUser(title,body){
  try{
    const toast=document.createElement('div');
    toast.className='emp-toast';
    toast.textContent=body?(title+' — '+body):title;
    document.body.appendChild(toast);
    setTimeout(()=>toast.remove(),4200);
    if('Notification' in window&&Notification.permission==='granted'){
      new Notification(title,{body:body||''});
    }
  }catch{}
}

function addImageGallery(data){
  const imgs=(data&&Array.isArray(data.images))?data.images:[];
  if(!imgs.length)return;
  document.body.classList.add('has-thread');
  const wrap=document.createElement('div');
  wrap.className='msg bot';
  wrap.innerHTML=`<div class="img-grid">${imgs.map((im,idx)=>`
    <div class="img-card">
      <img src="${esc(im.url)}" alt="${esc(data.prompt||'image')}" loading="eager">
      <div class="img-card-foot">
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

// --- Real Account & 1B-Tokens Referral Init ---
async function loadAccount(){
  try{
    const r=await fetch('/api/me');
    const d=await r.json().catch(()=>null);
    if(d&&d.ok)accountInfo=d;
  }catch{}
  return accountInfo;
}
(async()=>{
  const qs=new URLSearchParams(location.search);
  const ref=qs.get('ref');
  if(ref){
    await fetch('/api/referral/claim',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({refCode:ref})}).catch(()=>{});
    history.replaceState({},'',location.pathname);
  }
  if(qs.get('auth')){
    const st=qs.get('auth');
    history.replaceState({},'',location.pathname);
    await loadAccount();
    if(st==='setup_required')openSettings('account');
  }else{
    await loadAccount();
  }
})();

// --- Unified Settings Hub (Account/Gmail + Categorized Connecteurs + 1B Tokens Referral) ---
let settingsTab='account';
const BRAND_SVG={
  whatsapp:'<svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91A9.88 9.88 0 0 0 12.04 2zm5.79 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.34 2.4 1.49.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.96.3.15.5.22.57.35.07.12.07.72-.17 1.4z"/></svg>',
  telegram:'<svg viewBox="0 0 24 24"><path d="M21.94 4.21a1.1 1.1 0 0 0-1.18-.17L2.64 11.1a1.05 1.05 0 0 0 .06 1.98l4.53 1.5 1.74 5.38a.95.95 0 0 0 1.56.41l2.53-2.42 4.69 3.45a1.12 1.12 0 0 0 1.76-.66l3.01-15.42a1.1 1.1 0 0 0-.58-1.11zM9.2 14.35l8.8-5.6-6.98 6.95-.27 3.05-1.55-4.4z"/></svg>',
  messenger:'<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.14 2 11.25c0 2.91 1.45 5.51 3.72 7.21V22l3.41-1.87c.91.25 1.87.39 2.87.39 5.52 0 10-4.14 10-9.27S17.52 2 12 2zm1.04 12.48-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.33-.04-1.56-.14-2.86-.14-2.71 0-4.64 1.66-4.64 4.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24"><path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
  threads:'<svg viewBox="0 0 24 24"><path d="M12.18 2C6.9 2 3 5.85 3 12s3.9 10 9.18 10c3.6 0 6.42-1.55 7.98-4.2l-1.85-1.1C17.1 18.7 14.95 19.8 12.18 19.8 8.15 19.8 5.2 16.75 5.2 12S8.15 4.2 12.18 4.2c3.55 0 6.2 2.35 6.42 5.75.1 1.6-.45 2.75-1.55 2.75-.75 0-1.2-.55-1.1-1.55l.35-3.65h-2.1l-.15 1.25c-.55-.85-1.45-1.35-2.55-1.35-2.25 0-3.95 1.9-3.95 4.55 0 2.6 1.6 4.45 3.85 4.45 1.25 0 2.3-.55 2.9-1.5.5 1 1.5 1.55 2.75 1.55 2.35 0 3.95-1.95 3.8-4.85C20.5 5.65 16.95 2 12.18 2zm-.55 12.4c-1.15 0-1.95-1.05-1.95-2.45 0-1.45.85-2.55 2-2.55 1.15 0 1.95 1.05 1.95 2.55 0 1.4-.8 2.45-2 2.45z"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/></svg>',
  youtube:'<svg viewBox="0 0 24 24"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.6 15.5V8.5l6.2 3.5-6.2 3.5z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V8.9a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 10.86 4.43 6.28 6.28 0 0 0 1.81-4.43V8.54a8.24 8.24 0 0 0 4.77 1.52V6.69h-1z"/></svg>',
  linkedin:'<svg viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
  discord:'<svg viewBox="0 0 24 24"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.48 0c-.17-.39-.41-.87-.62-1.25a.08.08 0 0 0-.08-.04A19.74 19.74 0 0 0 3.67 4.37a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.22-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01c.12.1.24.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.11c.36.7.77 1.37 1.22 2a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z"/></svg>',
  spotify:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.86.21c-2.35-1.44-5.31-1.76-8.8-.96a.62.62 0 1 1-.28-1.22c3.82-.87 7.09-.5 9.73 1.11.29.18.39.57.21.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.16a.78.78 0 0 1-.45-1.49c3.63-1.1 8.15-.57 11.23 1.32.37.23.48.71.26 1.07zm.11-2.83C14.69 8.95 9.37 8.78 6.29 9.71a.93.93 0 1 1-.54-1.78c3.53-1.07 9.4-.86 13.11 1.34a.93.93 0 0 1-.95 1.6z"/></svg>',
  google:'<svg viewBox="0 0 24 24"><path d="M21.35 11.1h-9.18v2.73h5.26c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.86-1.71 2.93-4.23 2.93-7.21 0-.69-.06-1.35-.22-1.99zM12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.17-2.48c-.88.59-2 .94-3.34.94-2.57 0-4.74-1.73-5.52-4.07H3.38v2.56A9.99 9.99 0 0 0 12.17 22zM6.65 14.01a5.98 5.98 0 0 1 0-4.02V7.43H3.38a10 10 0 0 0 0 9.14l3.27-2.56zm5.52-8.09c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.99 14.82 2 12.17 2A9.99 9.99 0 0 0 3.38 7.43l3.27 2.56c.78-2.34 2.95-4.07 5.52-4.07z"/></svg>',
  github:'<svg viewBox="0 0 24 24"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>',
  cloudflare:'<svg viewBox="0 0 24 24"><path d="M16.5 17.5H6.1a3.6 3.6 0 0 1-.4-7.18A5.5 5.5 0 0 1 16.2 8.7a3.9 3.9 0 0 1 3.8 3.9c0 2.7-1.6 4.9-3.5 4.9z"/></svg>',
  meta:'<svg viewBox="0 0 24 24"><path d="M6.9 6.5c-2.6 0-4.9 2.7-4.9 6.1 0 2.9 1.6 4.9 3.8 4.9 1.8 0 3.1-1.2 4.5-3.6l1.7-2.9 1.7 2.9c1.4 2.4 2.7 3.6 4.5 3.6 2.2 0 3.8-2 3.8-4.9 0-3.4-2.3-6.1-4.9-6.1-1.8 0-3.3 1.2-5.1 4-1.8-2.8-3.3-4-5.1-4zm0 2.2c1.1 0 2.2 1 3.6 3.3l-1.3 2.2c-1 1.7-1.9 2.4-2.9 2.4-1.1 0-2-1-2-2.7 0-2.2 1.3-5.2 2.6-5.2zm10.2 0c1.3 0 2.6 3 2.6 5.2 0 1.7-.9 2.7-2 2.7-1 0-1.9-.7-2.9-2.4l-1.3-2.2c1.4-2.3 2.5-3.3 3.6-3.3z"/></svg>',
  slack:'<svg viewBox="0 0 24 24"><path d="M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5zM9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5zm9 2a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5zm-2 9a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z"/></svg>',
  notion:'<svg viewBox="0 0 24 24"><path d="M4.5 4.2 15.8 3c1.1-.1 1.5.2 2.2.7l2.5 1.8c.4.3.5.5.5.9v13.5c0 .9-.3 1.4-1.3 1.5l-13.2.8c-.8.1-1.2-.1-1.6-.6L3.2 19c-.4-.5-.6-.9-.6-1.5V5.7c0-.8.3-1.4 1.9-1.5zm3.3 4.3v9.2h1.9v-6.6l4.6 6.6h2.1V8.5h-1.9v6.2L10 8.5H7.8z"/></svg>',
  pachat:'<svg viewBox="0 0 24 24"><path d="M12 2a9.5 9.5 0 0 0-9.5 9.5c0 2.3.8 4.4 2.2 6L3 22l4.8-1.4a9.4 9.4 0 0 0 4.2 1A9.5 9.5 0 1 0 12 2zm-3.2 7.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6.4 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-6.1 4.6h5.8a3.2 3.2 0 0 1-5.8 0z"/></svg>'
};

const CONN_META={
  pachat:{url:'https://pachat.ai',ph:'SYBA-8X35 أو رسالة الربط الكاملة من Pachat',hint:'الصق رسالة Pachat الكاملة (مثل: connect with pairing code SYBA-8X35) أو رمز الإقران أو رابط Webhook.'},
  whatsapp:{url:'https://web.whatsapp.com',ph:'+213... أو رمز WhatsApp Cloud API',hint:'أدخل رقم واتساب الدولي للربط المباشر أو افتح WhatsApp Web داخل المتصفح.'},
  telegram:{url:'https://web.telegram.org',ph:'Bot Token من @BotFather أو اسم المستخدم @user',hint:'أسهل ربط: أنشئ بوت من @BotFather والصق الـ Token هنا، أو افتح Telegram Web.'},
  messenger:{url:'https://www.messenger.com',ph:'رابط الحساب أو رمز Page Token',hint:'الصق رابط حسابك أو افتح Messenger مباشرة لتسجيل الدخول.'},
  facebook:{url:'https://www.facebook.com',ph:'رابط الصفحة أو Access Token',hint:'الصق رابط صفحتك أو افتح Facebook لتسجيل الدخول المباشر.'},
  instagram:{url:'https://www.instagram.com',ph:'@username أو Access Token',hint:'أدخل اسم حسابك على Instagram أو افتحه لتسجيل الدخول.'},
  threads:{url:'https://www.threads.net',ph:'@username على Threads',hint:'أدخل حساب Threads الخاص بك أو افتحه مباشرة.'},
  x:{url:'https://x.com',ph:'@handle أو Bearer Token',hint:'أدخل حساب X (Twitter) أو رمز API أو افتحه لتسجيل الدخول.'},
  youtube:{url:'https://www.youtube.com',ph:'رابط القناة أو YouTube API Key',hint:'الصق رابط قناتك على YouTube أو افتحه مباشرة.'},
  tiktok:{url:'https://www.tiktok.com',ph:'@username على TikTok',hint:'أدخل اسم حسابك على TikTok أو افتحه مباشرة.'},
  linkedin:{url:'https://www.linkedin.com',ph:'رابط ملفك على LinkedIn',hint:'الصق رابط ملفك المهني أو افتح LinkedIn مباشرة.'},
  discord:{url:'https://discord.com/app',ph:'https://discord.com/api/webhooks/...',hint:'أسهل ربط: الصق رابط Discord Webhook للقناة أو افتح Discord.'},
  spotify:{url:'https://open.spotify.com',ph:'رابط حسابك أو Playlist على Spotify',hint:'الصق رابط Spotify الخاص بك أو افتحه مباشرة.'},
  google:{url:'https://mail.google.com',ph:'OAuth 2.0',hint:'ربط رسمي وآمن بحساب Gmail و Google.'},
  github:{url:'https://github.com',ph:'ghp_... (Personal Access Token)',hint:'الصق رمز GitHub Token للوصول لمستودعاتك أو افتح GitHub.'},
  cloudflare:{url:'https://dash.cloudflare.com',ph:'Cloudflare API Token',hint:'الصق رمز Cloudflare API لإدارة مشاريعك أو افتح لوحة التحكم.'},
  meta:{url:'https://business.facebook.com',ph:'Meta Business System Token',hint:'الصق رمز Meta Business أو افتح مدير الأعمال.'},
  slack:{url:'https://app.slack.com',ph:'https://hooks.slack.com/services/...',hint:'أسهل ربط: الصق رابط Slack Incoming Webhook.'},
  notion:{url:'https://www.notion.so',ph:'ntn_... أو secret_...',hint:'الصق رمز Notion Internal Integration Secret.'}
};

const CONN_GROUPS=[
  {
    key:'social',
    ar:'التواصل الاجتماعي والترفيه',en:'Social & Media',fr:'Réseaux sociaux',es:'Redes sociales',
    items:[
      ['whatsapp','WhatsApp','#25D366'],
      ['telegram','Telegram','#2AABEE'],
      ['messenger','Messenger','#0084FF'],
      ['facebook','Facebook','#1877F2'],
      ['instagram','Instagram','#E1306C'],
      ['threads','Threads','#18181B'],
      ['x','X (Twitter)','#18181B'],
      ['youtube','YouTube','#FF0000'],
      ['tiktok','TikTok','#18181B'],
      ['linkedin','LinkedIn','#0A66C2'],
      ['discord','Discord','#5865F2'],
      ['spotify','Spotify','#1DB954'],
    ]
  },
  {
    key:'business',
    ar:'الأعمال والتطوير والوكلاء',en:'Business & Dev',fr:'Entreprise & Dev',es:'Empresa y Dev',
    items:[
      ['pachat','Pachat','#D4AF37'],
      ['google','Gmail & Google','#EA4335'],
      ['github','GitHub','#24292F'],
      ['cloudflare','Cloudflare','#F38020'],
      ['meta','Meta Business','#0668E1'],
      ['slack','Slack','#4A154B'],
      ['notion','Notion','#18181B'],
    ]
  }
];


async function openSettings(tab='account'){
  closeMenu();
  settingsTab=tab;
  const dlg=$('#settingsDialog');
  if(!dlg.open)dlg.showModal();
  await renderSettings();
}
$('#openSettingsBtn').onclick=()=>openSettings('account');
$('#openConnectorsMenuBtn').onclick=()=>openSettings('connectors');
$('#openReferralMenuBtn').onclick=()=>openSettings('referral');

async function renderSettings(){
  const dlg=$('#settingsDialog');
  dlg.innerHTML=`
    <div class="sheet-head">
      <h2>${esc(t().settingsTitle)}</h2>
      <button id="setClose" class="icon-btn" aria-label="close">${CLOSE_SVG}</button>
    </div>
    <div class="studio-tabs" role="tablist">
      <button class="studio-tab ${settingsTab==='account'?'active':''}" data-settab="account">${esc(t().tabAccount)}</button>
      <button class="studio-tab ${settingsTab==='connectors'?'active':''}" data-settab="connectors">${esc(t().tabConn)}</button>
      <button class="studio-tab ${settingsTab==='referral'?'active':''}" data-settab="referral">${esc(t().tabRef)}</button>
    </div>
    <div id="setPane" class="studio-pane"></div>`;
  $('#setClose').onclick=()=>dlg.close();
  dlg.querySelectorAll('[data-settab]').forEach(b=>b.onclick=()=>{settingsTab=b.dataset.settab;renderSettings()});
  if(settingsTab==='account')await renderAccountPane();
  else if(settingsTab==='connectors')await renderConnectorsPane();
  else await renderReferralPane();
}

async function renderAccountPane(){
  const pane=$('#setPane');
  const acc=await loadAccount()||{};
  const savedLinux=localStorage.getItem('emperor_linux_browser_url')||'';
  pane.innerHTML=`
    <div class="acc-card">
      <div class="acc-info">
        ${acc.picture?`<img class="acc-avatar" src="${esc(acc.picture)}" alt="">`:`<div class="acc-avatar">G</div>`}
        <div>
          <div style="font-weight:600;color:var(--ink)">${esc(acc.signedIn?(acc.name||acc.email):(lang==='ar'?'حساب Gmail غير مربوط بعد':'Gmail Not Connected'))}</div>
          <div style="font-size:12.5px;color:var(--muted)">${esc(acc.signedIn?acc.email:(lang==='ar'?'سجّل بحسابك الحقيقي لمزامنة جلساتك وذاكرتك ورصيدك':'Sign in with real Google/Gmail to sync sessions, memory & tokens'))}</div>
        </div>
      </div>
      ${acc.signedIn
        ? `<button id="logoutBtn" class="studio-btn ghost">${lang==='ar'?'تسجيل الخروج':'Sign Out'}</button>`
        : `<button id="gmailLoginBtn" class="studio-btn">${lang==='ar'?'تسجيل الدخول بـ Gmail':'Sign in with Gmail'}</button>`}
    </div>
    <p id="accNote" class="studio-note">${!acc.googleAuthConfigured&&!acc.signedIn?(lang==='ar'?'لتفعيل تسجيل الدخول الرسمي بـ Gmail على السيرفر: أضف GOOGLE_CLIENT_ID و GOOGLE_OAUTH_SECRET في إعدادات Cloudflare Workers مع رابط العودة: '+location.origin+'/auth/google/callback':'To activate official Gmail OAuth on your Worker, add GOOGLE_CLIENT_ID and GOOGLE_OAUTH_SECRET with callback: '+location.origin+'/auth/google/callback'):''}</p>
    <div class="studio-box">
      <h3>${lang==='ar'?'متصفح لينيكس السحابي (اختياري لجلسات GitHub و Cloudflare)':'Cloud Linux Browser (Optional for Authenticated Sessions)'}</h3>
      <div class="studio-row" style="margin-top:8px">
        <input id="setLinuxUrl" type="url" placeholder="https://your-space.hf.space" value="${esc(savedLinux)}">
        <button id="setLinuxSave" class="studio-btn">${lang==='ar'?'حفظ':'Save'}</button>
      </div>
    </div>`;
  const loginBtn=$('#gmailLoginBtn');
  if(loginBtn)loginBtn.onclick=()=>{location.href='/auth/google/start'};
  const logoutBtn=$('#logoutBtn');
  if(logoutBtn)logoutBtn.onclick=async()=>{
    await fetch('/auth/logout',{method:'POST'}).catch(()=>{});
    accountInfo=null;
    renderAccountPane();
  };
  $('#setLinuxSave').onclick=()=>{
    const u=$('#setLinuxUrl').value.trim();
    if(!u){localStorage.removeItem('emperor_linux_browser_url');return}
    if(u.startsWith('https://'))localStorage.setItem('emperor_linux_browser_url',u);
  };
}

async function renderConnectorsPane(){
  const pane=$('#setPane');
  let status={};
  try{const r=await fetch('/api/connectors');const d=await r.json();(d.providers||[]).forEach(p=>status[p.id]=p)}catch{}
  pane.innerHTML=`<div id="connSetupHost"></div>`+CONN_GROUPS.map(g=>`
    <div class="conn-cat">${esc(g[lang]||g.ar)}</div>
    <div class="conn-list">${g.items.map(([id,name,bg])=>{
      const s=status[id]||{};
      const isConn=!!s.connected;
      const actLabel=isConn?t().connected:t().tapLink;
      return `<div class="conn-row">
        <div class="conn-left">
          <span class="conn-badge" style="background:${bg}">${BRAND_SVG[id]||esc(name.slice(0,2))}</span>
          <span class="conn-name">${esc(name)}</span>
        </div>
        <button type="button" class="conn-act ${isConn?'connected':''}" data-conn-id="${id}" data-conn-name="${esc(name)}">${esc(actLabel)}</button>
      </div>`;
    }).join('')}</div>`).join('')+`<p id="connPaneMsg" class="studio-note" style="margin-top:10px"></p>`;

  const host=$('#connSetupHost');
  const openConnectorSetup=(id,name)=>{
    const meta=CONN_META[id]||{url:'https://'+id+'.com',ph:'Token / URL',hint:''};
    host.innerHTML=`
      <div class="conn-setup-box">
        <div class="conn-setup-head">
          <span class="conn-setup-title">${lang==='ar'?'ربط ':'Connect '}${esc(name)}</span>
          <button type="button" class="conn-act" id="connSetupCancel">${lang==='ar'?'إغلاق':'Close'}</button>
        </div>
        <div class="conn-setup-hint">${esc(meta.hint)}</div>
        <input type="text" class="conn-setup-input" id="connSetupVal" placeholder="${esc(meta.ph)}">
        <div class="conn-setup-acts">
          <button type="button" class="muse-btn primary" id="connSetupSave">${lang==='ar'?'حفظ والربط الآن':'Save & Connect'}</button>
          <button type="button" class="muse-btn" id="connSetupBrowser">${lang==='ar'?'فتح '+name+' لتسجيل الدخول':'Open '+name+' Login'}</button>
        </div>
      </div>`;
    host.scrollIntoView({behavior:'smooth',block:'nearest'});
    $('#connSetupCancel').onclick=()=>{host.innerHTML=''};
    $('#connSetupBrowser').onclick=()=>{
      $('#settingsDialog').close();
      runInlineBrowserTask(meta.url, (lang==='ar'?'تسجيل الدخول وربط ':'Sign in to ')+name, {startTakeover:true});
    };
    $('#connSetupSave').onclick=async()=>{
      const val=($('#connSetupVal').value||'').trim();
      if(!val)return;
      const msg=$('#connPaneMsg');
      try{
        if(id==='pachat'){
          const r=await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:val,pairingCode:val,webhookUrl:val})});
          const d=await r.json();
          if(!r.ok||!d.ok){msg.textContent=d.error||'Error';return}
          msg.textContent=lang==='ar'?`تم ربط Pachat بنجاح${d.pairingCode?' (الرمز: '+d.pairingCode+')':''}.`:`Pachat connected${d.pairingCode?' ('+d.pairingCode+')':''}.`;
        }else{
          const r=await fetch('/api/connectors/save',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({provider:id,value:val,mode:'direct'})});
          const d=await r.json();
          if(!r.ok||!d.ok){msg.textContent=d.error||'Error';return}
          msg.textContent=lang==='ar'?`تم ربط ${name} وحفظه في الخزنة المشفّرة بنجاح.`:`${name} connected securely.`;
        }
        host.innerHTML='';
        await renderConnectorsPane();
      }catch(e){msg.textContent=String(e?.message||e)}
    };
  };

  pane.querySelectorAll('[data-conn-id]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.connId, name=b.dataset.connName||id, s=status[id]||{};
    if(id==='google'){location.href='/auth/google/start';return}
    if(s.connected){
      await fetch('/api/connect/'+id+'/disconnect',{method:'POST'}).catch(()=>{});
      renderConnectorsPane();
      return;
    }
    if(s.configured){location.href='/connect/'+id+'/start';return}
    openConnectorSetup(id,name);
  });
}

async function renderReferralPane(){
  const pane=$('#setPane');
  const acc=await loadAccount()||{tokensBalance:1000000000,invitesCount:0,inviteUrl:location.origin+'/?ref=EMP',refCode:'EMP'};
  pane.innerHTML=`
    <div class="ref-hero">
      <div class="ref-sub">${lang==='ar'?'رصيدك الحالي من التوكنز':'Your Token Balance'}</div>
      <div class="ref-balance">${esc(fmtTokens(acc.tokensBalance))}</div>
      <div class="ref-sub">${lang==='ar'?'اربح 1B Tokens (مليار توكن) عن كل صديق ينضم عبر رابط الدعوة الخاص بك · عدد دعواتك: '+(acc.invitesCount||0):'Earn 1B Tokens for every verified invite · Your invites: '+(acc.invitesCount||0)}</div>
    </div>
    <div class="studio-box">
      <h3>${lang==='ar'?'رابط الدعوة الخاص بك':'Your Personal Invite Link'}</h3>
      <div class="studio-row" style="margin-top:8px">
        <input id="refUrlInput" type="text" readonly value="${esc(acc.inviteUrl)}">
        <button id="refCopyBtn" class="studio-btn">${lang==='ar'?'نسخ':'Copy'}</button>
      </div>
      <div class="studio-row" style="margin-top:10px">
        <button id="refShareBtn" class="studio-btn ghost">${lang==='ar'?'مشاركة الدعوة الآن':'Share Invite Link'}</button>
      </div>
      <p id="refMsg" class="studio-note" style="margin-top:8px"></p>
    </div>`;
  $('#refCopyBtn').onclick=()=>{
    navigator.clipboard?.writeText(acc.inviteUrl).catch(()=>{});
    $('#refMsg').textContent=lang==='ar'?'تم نسخ رابط الدعوة! كل صديق يدخل منه يضيف 1B Tokens لرصيدك فوراً.':'Invite link copied! Every friend who joins adds 1B Tokens.';
  };
  $('#refShareBtn').onclick=()=>{
    const msg=(lang==='ar'?'جرّب الإمبراطور مجاناً واحصل على 1B Tokens عبر رابط الدعوة: ':'Join Emperor AI and get 1B Tokens: ')+acc.inviteUrl;
    if(navigator.share)navigator.share({title:'Emperor AI',text:msg,url:acc.inviteUrl}).catch(()=>{});
    else{$('#settingsDialog').close();proposeApprovalCard('whatsapp',msg)}
  };
}

// --- Saved Sessions (localStorage + D1 /api/sessions) ---
function readLocalSessions(){try{return JSON.parse(localStorage.getItem('emperor_saved_sessions')||'[]')}catch{return[]}}
function writeLocalSessions(list){try{localStorage.setItem('emperor_saved_sessions',JSON.stringify(list.slice(0,30)))}catch{}}
function persistCurrentSession(){
  if(!history.length)return;
  const title=(history.find(m=>m.role==='user')?.content||t().newSession).slice(0,70);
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
        if(m.content)addAnswer(m.content,{});
        if(m.images&&m.images.length)addImageGallery({images:m.images,prompt:m.content});
      }
    }
  }else document.body.classList.remove('has-thread');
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
          <div class="session-meta">${(s.messages||[]).length}</div>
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
  const re=/^(ارسم|ولّد|ولد|صمم|اصنع|أنشئ|انشئ|اعمل|سوي|أعطني|اعطني|اعطيني|أريد|اريد|أبغى|ابغى|عايز|بدي|إعلان|اعلان|generate|create|draw|make|give\s+me|i\s+want)\s+(لي\s+)?(توليد\s+)?(صورة|صوره|تصميم|شعار|غلاف|بوستر|رسمة|an?\s+image|a\s+photo|a\s+picture|picture|logo|poster)/i;
  if(re.test(s))return s.replace(re,'').replace(/^(لـ|ل|عن|من|of|for)\s*/i,'').trim()||s;
  if(/^(صورة|صوره|بوستر|شعار|غلاف)\s+(.{3,})/i.test(s))return s.replace(/^(صورة|صوره|بوستر|شعار|غلاف)\s+(لـ|ل|عن|من)?\s*/i,'').trim()||s;
  if(/(إعلان صورة|اعلان صورة|توليد صورة|توليد صوره|أريد صورة|اريد صورة|أريد صوره|اريد صوره|ابغى صورة|عايز صورة|مع صورة|مع صوره|ولد لي صورة|ارسم لي|صمم لي|image of|draw me|with an? image|generate an? image|want an? image)/i.test(s))return s;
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
  if(/^(افتح|إفتح|شغل|شغّل|open|launch)\s+(ال)?متصفح( فقط)?$/i.test(s)||/^open\s+(the\s+)?browser$/i.test(s)){
    return {url:'https://www.google.com',goal:s};
  }
  const verb=/(قم بزيارة|زيارة|زور|زر|ادخل|إفتح|افتح|تصفح|افحص|اذهب إلى|اذهب الى|visit|open|browse|go to|inspect|navigate to)/i;
  const urlMatch=s.match(/https?:\/\/[^\s]+/i);
  if(urlMatch)return {url:urlMatch[0].replace(/[.,،؛!?)]+$/,''),goal:s};
  const domMatch=s.match(/\b((?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|ai|app|co|dz|fr|gg|me|tv|space|cloud|pages\.dev|workers\.dev)(?:\/[^\s]*)?)/i);
  if(domMatch&&(verb.test(s)||s.split(/\s+/).length<=3)){
    return {url:'https://'+domMatch[1].replace(/[.,،؛!?)]+$/,''),goal:s};
  }
  const known=[
    [/youtube|يو\s*تيوب/i,'https://www.youtube.com'],
    [/google|جو\s*جل|قو\s*قل/i,'https://www.google.com'],
    [/github|جيت\s*هاب|غيت\s*هاب/i,'https://github.com'],
    [/cloudflare|كلاود\s*فلير/i,'https://dash.cloudflare.com'],
    [/facebook|فيس\s*بوك|الفيس\s*بوك/i,'https://www.facebook.com'],
    [/instagram|انست[غق]رام|إنست[غق]رام/i,'https://www.instagram.com'],
    [/tiktok|تيك\s*توك/i,'https://www.tiktok.com'],
    [/twitter|تويتر|\bx\.com\b/i,'https://x.com'],
    [/whatsapp|واتس\s*اب/i,'https://web.whatsapp.com'],
    [/telegram|تي?لي\s*غرام|تلجرام/i,'https://web.telegram.org'],
    [/wikipedia|ويكيبيديا/i,'https://ar.wikipedia.org'],
  ];
  if(verb.test(s)){
    for(const [re,u] of known)if(re.test(s))return {url:u,goal:s};
  }
  return null;
}
function detectInlineLinkSetup(text){
  const s=String(text||'').trim();
  const u=s.match(/https:\/\/[^\s]+/i);
  if(!u)return null;
  if(/(متصفح لينيكس|linux browser|hf\.space)/i.test(s))return {kind:'linux',url:u[0]};
  if(/(pachat|باشات|باتشات)/i.test(s))return {kind:'pachat',url:u?u[0]:'',prompt:s};
  return null;
}
function detectInlineListRequest(text){
  const s=String(text||'').trim();
  if(/(ما هي ذاكرتي|اعرض ذاكرتي|ذاكرتي|my memory|show memory)/i.test(s))return 'memory';
  if(/(اعرض مهامي|ما هي مهامي|مهامي المجدولة|my tasks|show tasks)/i.test(s))return 'tasks';
  return null;
}

// --- v13 Minimal Autonomous Agent Browser (Compact Agent Mode + Full-Width Take Control + Approval Card + Auto-Hide) ---
function showAgentApprovalCard(actionLabel,detail,onApprove,onReject){
  const box=document.createElement('div');
  box.className='agent-approve-card';
  const title=lang==='ar'?`هل أنت موافق على: ${actionLabel}`:(lang==='fr'?`Approuvez-vous : ${actionLabel}`:`Do you approve: ${actionLabel}`);
  box.innerHTML=`
    <div class="agent-approve-title">${esc(title)}</div>
    ${detail?`<div class="agent-approve-detail">${esc(detail)}</div>`:''}
    <div class="agent-approve-acts">
      <button type="button" class="muse-btn primary" data-ans="yes">${lang==='ar'?'موافق':(lang==='fr'?'Approuver':'Approve')}</button>
      <button type="button" class="muse-btn" data-ans="no">${lang==='ar'?'أرفض':(lang==='fr'?'Refuser':'Reject')}</button>
    </div>`;
  $('#thread').append(box);
  scrollThread();
  box.querySelector('[data-ans="yes"]').onclick=()=>{box.remove();if(onApprove)onApprove()};
  box.querySelector('[data-ans="no"]').onclick=()=>{box.remove();if(onReject)onReject()};
}

function agentStatusLabel(action){
  if(lang==='fr'){
    if(action==='type')return 'L’agent écrit...';
    if(action==='click')return 'L’agent clique...';
    if(action==='scroll')return 'L’agent fait défiler...';
    if(action==='navigate')return 'L’agent navigue...';
    if(action==='register')return 'L’agent s’inscrit...';
    if(action==='ask_user')return 'En attente de votre validation...';
    return 'L’agent travaille...';
  }
  if(lang==='en'){
    if(action==='type')return 'Agent is typing...';
    if(action==='click')return 'Agent is clicking...';
    if(action==='scroll')return 'Agent is scrolling...';
    if(action==='navigate')return 'Agent is navigating...';
    if(action==='register')return 'Agent is submitting...';
    if(action==='ask_user')return 'Waiting for your approval...';
    return 'Agent is working...';
  }
  if(action==='type')return 'الوكيل يكتب...';
  if(action==='click')return 'الوكيل ينقر...';
  if(action==='scroll')return 'الوكيل يتصفح الصفحة...';
  if(action==='navigate')return 'الوكيل ينتقل إلى الصفحة...';
  if(action==='register')return 'الوكيل يسجّل...';
  if(action==='ask_user')return 'الوكيل ينتظر موافقتك...';
  return 'الوكيل يعمل...';
}

async function runInlineBrowserTask(targetUrl,goal,opts={}){
  document.body.classList.add('has-thread');
  const card=document.createElement('div');
  card.className='muse-browser compact';
  const placeholder=document.createComment('emperor-browser-slot');
  const domain=targetUrl.replace(/^https?:\/\//,'').split('/')[0];

  let sessionId='';
  let targetId='';
  let currentUrl=targetUrl;
  let liveViewUrl='';
  let viewport={width:900,height:640};
  let takingOver=false;
  let usingFallback=false;
  let busy=false;
  let stopped=false;

  const lblReturn=lang==='ar'?'إرجاع للوكيل':(lang==='fr'?'Retour Agent':'Return to Agent');
  const lblTake=lang==='ar'?'تولّي القيادة':(lang==='fr'?'Prendre la main':'Take Control');
  const lblTab=lang==='ar'?'فتح في تبويب':(lang==='fr'?'Ouvrir onglet':'Open Tab');

  card.innerHTML=`
    <div class="muse-bar">
      <div class="muse-url-wrap">
        <span class="muse-dot"></span>
        <span class="muse-url" data-role="url">${esc(domain)}</span>
      </div>
      <div class="muse-bar-acts">
        <span class="muse-state" data-role="modeTag">${lang==='ar'?'الوكيل يقود المتصفح':'Agent Driving'}</span>
        <a class="muse-btn" data-role="extLink" href="${esc(targetUrl)}" target="_blank" rel="noopener">${esc(lblTab)}</a>
        <button type="button" class="muse-btn primary muse-top-back" data-act="topBack">${esc(lblReturn)}</button>
      </div>
    </div>
    <div class="cloud-screen-wrap" data-role="wrap">
      <img class="cloud-screen" data-role="screen" alt="">
      <div class="cloud-loading" data-role="loader">${agentStatusLabel('work')}</div>
    </div>
    <div class="cloud-type-bar hidden" data-role="typeBar">
      <input type="text" class="cloud-type-input" data-role="typeInput" placeholder="${lang==='ar'?'اكتب هنا واضغط إرسال للتفاعل مع الموقع...':'Type here and press Send...'}">
      <button type="button" class="muse-btn primary" data-act="sendType">${lang==='ar'?'إرسال':'Send'}</button>
    </div>
    <div class="agent-live-bar">
      <div class="agent-status-wrap">
        <span class="muse-dot live" data-role="sdot"></span>
        <span class="agent-status-text" data-role="status">${agentStatusLabel('work')}</span>
      </div>
      <button type="button" class="muse-btn primary" data-act="toggleControl">${esc(lblTake)}</button>
    </div>`;

  $('#thread').append(card);
  scrollThread();

  const dot=card.querySelector('.muse-dot');
  const urlEl=card.querySelector('[data-role="url"]');
  const extLink=card.querySelector('[data-role="extLink"]');
  const modeTag=card.querySelector('[data-role="modeTag"]');
  const wrap=card.querySelector('[data-role="wrap"]');
  const screen=card.querySelector('[data-role="screen"]');
  const loader=card.querySelector('[data-role="loader"]');
  const typeBar=card.querySelector('[data-role="typeBar"]');
  const typeInput=card.querySelector('[data-role="typeInput"]');
  const statusEl=card.querySelector('[data-role="status"]');
  const toggleBtn=card.querySelector('[data-act="toggleControl"]');
  const topBackBtn=card.querySelector('[data-act="topBack"]');

  const setStatus=(txt)=>{statusEl.textContent=txt};
  const setLoading=(on,txt)=>{
    busy=on;
    loader.style.display=on?'flex':'none';
    if(txt){loader.textContent=txt;statusEl.textContent=txt}
  };
  const applyState=(d)=>{
    if(d.sessionId)sessionId=d.sessionId;
    if(d.targetId)targetId=d.targetId;
    if(d.liveViewUrl)liveViewUrl=d.liveViewUrl;
    if(d.frame&&String(d.frame).startsWith('data:image/'))screen.src=d.frame;
    if(d.url){
      currentUrl=d.url;
      urlEl.textContent=d.url.replace(/^https?:\/\//,'').slice(0,48);
      extLink.href=d.url;
    }
    dot.classList.add('live');
  };

  const restoreToThread=()=>{
    card.classList.remove('takeover');
    card.classList.add('compact');
    if(placeholder.parentNode){
      placeholder.parentNode.insertBefore(card,placeholder);
      placeholder.remove();
    }
  };

  const setTakeoverState=(on)=>{
    takingOver=!!on;
    if(takingOver){
      if(card.parentNode!==document.body&&card.parentNode){
        card.parentNode.insertBefore(placeholder,card);
        document.body.appendChild(card);
      }
      card.classList.add('takeover');
      card.classList.remove('compact');
    }else{
      restoreToThread();
    }
    typeBar.classList.toggle('hidden',!takingOver||usingFallback);
    modeTag.textContent=takingOver?(lang==='ar'?'القيادة بيدك':'You are in control'):(lang==='ar'?'الوكيل يقود المتصفح':'Agent Driving');
    toggleBtn.textContent=takingOver?lblReturn:lblTake;
    if(takingOver){
      setStatus(usingFallback
        ?(lang==='ar'?'المتصفح الافتراضي مفتوح بملء الشاشة — اضغط إرجاع للوكيل بالأعلى للعودة':'Virtual browser fullscreen — tap Return to Agent above to go back')
        :(lang==='ar'?'انقر على أي مكان في الصفحة أو اكتب بالأسفل':'Tap anywhere on the page or type below'));
    }else if(!usingFallback){
      setStatus(agentStatusLabel('work'));
      runAutonomousLoop();
    }else{
      setStatus(lang==='ar'?'المتصفح الافتراضي جاهز — اضغط تولّي القيادة للتكبير':'Virtual browser ready — tap Take Control to expand');
    }
    scrollThread();
  };

  const mountVirtualFallback=(reasonMsg)=>{
    usingFallback=true;
    setLoading(false);
    screen.removeAttribute('src');
    let iframe=wrap.querySelector('.scram-frame');
    if(!iframe){
      iframe=document.createElement('iframe');
      iframe.className='scram-frame';
      iframe.setAttribute('sandbox','allow-scripts allow-forms allow-same-origin allow-popups');
      wrap.appendChild(iframe);
    }
    // Seamless Same-Origin Virtual Browser (zero daily quota limit)
    iframe.src='/api/browser/view?url='+encodeURIComponent(currentUrl);
    dot.classList.add('live');
    typeBar.classList.add('hidden');
    setStatus(lang==='ar'
      ?'تم التبديل تلقائياً للمتصفح الافتراضي السريع (بدون حد يومي) — اضغط تولّي القيادة للتكبير'
      :'Switched automatically to Fast Virtual Browser (unlimited) — tap Take Control to expand');
    if(reasonMsg&&/429|limit|quota/i.test(reasonMsg)){
      notifyUser(lang==='ar'?'تم تفعيل المتصفح الافتراضي':'Virtual Browser Active',lang==='ar'?'انتهت حصة Chrome السحابي اليومية فتم التبديل تلقائياً للمتصفح البديل.':'Switched to unlimited virtual browser.');
    }
  };

  const finishAndHide=(summaryText)=>{
    stopped=true;
    if(sessionId){
      fetch('/api/browser/close',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId})}).catch(()=>{});
      sessionId='';
    }
    restoreToThread();
    card.classList.add('auto-hidden');
    if(summaryText){
      addAnswer(summaryText,{});
      history.push({role:'assistant',content:summaryText});
      persistCurrentSession();
      notifyUser(lang==='ar'?'أتمّ الوكيل المهمة':'Agent Completed Task',summaryText.slice(0,90));
    }
  };

  const sendCdp=async(payload,label)=>{
    if(busy||usingFallback)return null;
    setLoading(true,label||agentStatusLabel(payload.action||'work'));
    try{
      const r=await fetch('/api/browser/cdp',{
        method:'POST',
        headers:{'content-type':'application/json'},
        body:JSON.stringify({sessionId,targetId,currentUrl,...payload})
      });
      const d=await r.json();
      if(d.ok){
        applyState(d);
        return d;
      }
      mountVirtualFallback(d.error||('HTTP '+r.status));
      return null;
    }catch(e){
      mountVirtualFallback(String(e?.message||e));
      return null;
    }finally{
      setLoading(false);
    }
  };

  const runAutonomousLoop=async()=>{
    if(takingOver||stopped||usingFallback)return;
    const isSimpleOpen=/^(افتح|إفتح|ادخل|اذهب|زور|open|go to|visit|ouvre)\s+\S+(\s+\S+)?$/i.test(String(goal||'').trim());
    if(isSimpleOpen){
      setStatus(lang==='ar'?'الموقع جاهز — اضغط تولّي القيادة للتفاعل أو اكتب مهمتك للوكيل':'Site ready — tap Take Control or give the agent a task');
      return;
    }
    for(let step=0;step<5;step++){
      if(takingOver||stopped||usingFallback)return;
      setStatus(lang==='ar'?`الوكيل يقرأ الصفحة وينفذ الخطوة ${step+1}...`:`Agent analyzing & executing step ${step+1}...`);
      const d=await sendCdp({action:'ai_step',goal:goal||targetUrl,lang},agentStatusLabel('work'));
      if(!d||!d.aiAction)return;
      const act=d.aiAction;
      if(act.action==='done'){
        finishAndHide(act.reason||(lang==='ar'?'أتمّ الوكيل المهمة بنجاح وأغلق المتصفح تلقائياً.':'Task completed and browser closed automatically.'));
        return;
      }
      if(act.action==='ask_user'){
        setStatus(agentStatusLabel('ask_user'));
        const label=/password|كلمة مرور|تسجيل|login|sign/i.test(String(act.reason||''))
          ?(lang==='ar'?'التسجيل / تسجيل الدخول':'Sign In / Registration')
          :(lang==='ar'?'تنفيذ هذا الإجراء':'Execute this action');
        notifyUser(lang==='ar'?'الوكيل يطلب موافقتك':'Approval Needed',label);
        showAgentApprovalCard(label,act.reason||'',()=>{
          if(!takingOver)setTakeoverState(true);
        },()=>{
          setStatus(lang==='ar'?'تم رفض الإجراء بناءً على طلبك.':'Action rejected by user.');
        });
        return;
      }
      setStatus(`${agentStatusLabel(act.action)} ${act.reason||''}`.trim());
      await new Promise(r=>setTimeout(r,650));
    }
    setStatus(lang==='ar'?'الوكيل أنهى الجولة — يمكنك تولّي القيادة أو إعطاؤه أمراً جديداً':'Agent paused — tap Take Control or send next instruction');
  };

  toggleBtn.onclick=()=>setTakeoverState(!takingOver);
  topBackBtn.onclick=()=>setTakeoverState(false);

  if(opts.startTakeover)setTakeoverState(true);

  screen.onclick=(ev)=>{
    if(!takingOver||busy||usingFallback)return;
    const rect=screen.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const rx=(ev.clientX-rect.left)/rect.width;
    const ry=(ev.clientY-rect.top)/rect.height;
    const tap=document.createElement('span');
    tap.className='cloud-tap';
    tap.style.left=(rx*100)+'%';
    tap.style.top=(ry*100)+'%';
    wrap.append(tap);
    setTimeout(()=>tap.remove(),600);
    sendCdp({action:'click',x:Math.round(rx*viewport.width),y:Math.round(ry*viewport.height)},lang==='ar'?'جارٍ النقر...':'Clicking...');
  };

  const doType=()=>{
    const val=typeInput.value.trim();
    if(!val)return;
    typeInput.value='';
    sendCdp({action:'type',text:val},lang==='ar'?'جارٍ الكتابة...':'Typing...');
  };
  card.querySelector('[data-act="sendType"]').onclick=doType;
  typeInput.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();doType()}};

  // Start real Cloud Chrome session (with automatic seamless fallback to Virtual Browser on 429/error)
  try{
    const r=await fetch('/api/browser/session',{
      method:'POST',
      headers:{'content-type':'application/json'},
      body:JSON.stringify({url:targetUrl})
    });
    const d=await r.json().catch(()=>({}));
    if(!r.ok||!d.ok){
      mountVirtualFallback(d.error||('HTTP '+r.status));
      return;
    }
    if(d.viewport)viewport=d.viewport;
    applyState(d);
    setLoading(false);
    if(!takingOver)await runAutonomousLoop();
  }catch(e){
    mountVirtualFallback(String(e?.message||e));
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

// --- protected approval card ---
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

let pendingAttachments=[];
let lastInputWasVoice=false;

async function send(){
  const input=$('#input');
  const text=input.value.trim();
  const hasAtt=pendingAttachments.length>0;
  if((!text&&!hasAtt)||$('#send').disabled)return;
  const voiceReply=lastInputWasVoice;
  lastInputWasVoice=false;
  const sentAtts=pendingAttachments.slice();
  pendingAttachments=[];
  renderAttachPreview();

  input.value='';input.style.height='auto';
  const userLabel=text||(lang==='ar'?('مرفق: '+sentAtts.map(a=>a.name).join('، ')):('Attached: '+sentAtts.map(a=>a.name).join(', ')));
  addUser(userLabel);
  history.push({role:'user',content:userLabel});
  persistCurrentSession();

  // v16: Instant custom 3D avatar & name commands
  if(text&&await handleIdentityCommand(text,sentAtts))return;

  if(isConnectIntent(text)){
    openSettings('connectors');return;
  }
  const setupReq=detectInlineLinkSetup(text);
  if(setupReq){
    if(setupReq.kind==='linux'){
      localStorage.setItem('emperor_linux_browser_url',setupReq.url);
      addAnswer(lang==='ar'?'تم ربط متصفح لينيكس مباشرة!':'Linux browser linked!',{});
      await runInlineBrowserTask('https://github.com',text);
      return;
    }
    if(setupReq.kind==='pachat'){
      try{
        const r=await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:setupReq.prompt||text,webhookUrl:setupReq.url||''})});
        const d=await r.json();
        if(d.ok){
          const msg=d.remotePaired
            ?(lang==='ar'?`تم إرسال طلب الربط الحقيقي إلى Pachat بالرمز ${d.pairingCode||''} (HTTP ${d.remoteStatus}). افتح تطبيق Pachat الآن واضغط قبول.`:`Live pairing sent to Pachat (${d.pairingCode||''}, HTTP ${d.remoteStatus}). Tap Accept in Pachat.`)
            :(lang==='ar'?`تم حفظ رمز Pachat (${d.pairingCode||''})، لكن خادم Pachat أعاد: ${d.remoteDetail||('HTTP '+d.remoteStatus)}. تأكد من أن الكود جديد ولم تنتهِ صلاحيته.`:`Saved Pachat code (${d.pairingCode||''}), server replied: ${d.remoteDetail||d.remoteStatus}`);
          addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
        }else{addAnswer(d.error||t().err,{})}
      }catch{addAnswer(t().err,{})}
      return;
    }
  }
  const listReq=detectInlineListRequest(text);
  if(listReq){await renderInlineListCard(listReq);return}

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
      if('Notification' in window&&Notification.permission==='default'){Notification.requestPermission().catch(()=>{})}
      notifyUser(lang==='ar'?'تمت برمجة المهمة':'Task Scheduled',taskReq.slice(0,80));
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
    const customAgentName=localStorage.getItem('emperor_agent_name')||'';
    const res=await fetch('/api/agent',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({
        message:text+(linkedSites().length?'\n\n[مواقع مرتبطة بالمستخدم: '+linkedSites().map(s=>s.title+' — '+s.url).join(' | ')+']':''),
        mode,lang,
        agentName:customAgentName,
        attachments:sentAtts,
        history:history.slice(-8).map(m=>({role:m.role,content:m.content})),
        sessionId,
        signals:contribute?localClassify(text):null
      })});
    const data=await res.json().catch(()=>({}));
    if(!res.ok||(!data.answer&&!(data.images&&data.images.length)))throw new Error(data.message||t().err);
    setOrb('happy');
    setTimeout(()=>setOrb('idle'),1800);
    if(data.answer){
      addAnswer(data.answer,data);
      if(voiceReply)speakAnswer(data.answer);
    }
    if(data.clientAction&&data.clientAction.type==='open_browser'){runInlineBrowserTask(data.clientAction.url,data.clientAction.goal)}
    if(data.images&&data.images.length)addImageGallery({images:data.images,prompt:text});
    history.push({role:'assistant',content:data.answer||'',images:data.images});
    persistCurrentSession();
    if(data.cacheKey&&!(data.images&&data.images.length)&&!hasAtt)localCachePut(text,data.answer);
    if(actionProvider)proposeApprovalCard(actionProvider,data.answer);
    refreshStats();
  }catch(e){
    setOrb('stressed');
    setTimeout(()=>setOrb('idle'),1600);
    addAnswer(e.message&&e.message.length>8?e.message:t().err,{});
  }finally{
    $('#activity').hidden=true;
    $('#send').disabled=false;
    input.focus();
  }
}
$('#send').onclick=send;
const input=$('#input');
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px'});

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

// --- connect button opens categorized Connecteurs or legacy connectDialog ---
function isConnectIntent(text){
  const s=text.toLowerCase();
  const platform=/(واتساب|whatsapp|تيليغرام|تلغرام|telegram|جوجل|google|يوتيوب|youtube|فيسبوك|facebook|انستغرام|instagram|تويتر|twitter|ديسكورد|discord|سلاك|slack|نوشن|notion|github|جيتهاب|لينكدإن|linkedin|threads|messenger|spotify|tiktok)/.test(s);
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
$('#connectBtn').onclick=()=>openSettings('connectors');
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
  }catch{$('#connectMsg').textContent=lang==='ar'?'تعذّر ربط هذا الرابط.':'Could not link this URL.'}
};
document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{
  $('#connectDialog').close();
  proposeApprovalCard(b.dataset.share,lastAnswer||document.title);
});
if(new URLSearchParams(location.search).get('connected')){history.replaceState({},'',location.pathname);openSettings('connectors')}


// --- v16 Custom 3D Reactive Avatar & Agent Name (Factory Default Until Changed) ---
const DEFAULT_CROWN_SVG='<svg viewBox="0 0 24 24"><path d="M3 18.5h18M4.2 18.5 2.6 8.2l5.9 3.9L12 5l3.5 7.1 5.9-3.9-1.6 10.3z"/></svg>';

function applyCustomIdentity(){
  const savedName=localStorage.getItem('emperor_agent_name')||'';
  const savedAvatar=localStorage.getItem('emperor_agent_avatar')||'';
  const displayName=savedName||t().brand;
  const brandEl=$('#brandName');
  const lblEl=$('#agentNameLabel');
  if(brandEl)brandEl.textContent=displayName;
  if(lblEl)lblEl.textContent=displayName;
  const orb=$('#orb');
  const core=orb?.querySelector('.orb-core');
  if(orb&&core){
    if(savedAvatar){
      orb.classList.add('has-avatar');
      core.innerHTML=`<img class="avatar-3d" src="${esc(savedAvatar)}" alt="${esc(displayName)}">`;
    }else{
      orb.classList.remove('has-avatar');
      core.innerHTML=DEFAULT_CROWN_SVG;
    }
  }
}

// Allow tapping the 3D avatar to upload a custom image directly
const orbEl=$('#orb');
if(orbEl){
  orbEl.title=lang==='ar'?'اضغط لتغيير صورة الوكيل أو اطلب منه في المحادثة':'Tap to change agent avatar or ask in chat';
  orbEl.onclick=()=>{
    const picker=document.createElement('input');
    picker.type='file';
    picker.accept='image/*';
    picker.onchange=async()=>{
      const f=picker.files?.[0];
      if(!f)return;
      const dataUrl=await resizeImageFile(f,512,0.85);
      if(dataUrl){
        try{localStorage.setItem('emperor_agent_avatar',dataUrl)}catch{}
        applyCustomIdentity();
        setOrb('happy');
        setTimeout(()=>setOrb('idle'),1600);
        notifyUser(lang==='ar'?'تم تحديث صورة الوكيل':'Agent Avatar Updated');
      }
    };
    picker.click();
  };
}

async function handleIdentityCommand(text,sentAtts){
  const s=String(text||'').trim();
  // Reset to factory default
  if(/(ارجع|استعد|اعادة ضبط|إعادة ضبط|رجّع|رجع).*(الاصلي|الأصلي|المصنع|الافتراضي)|reset\s+(your\s+)?(avatar|name|identity)/i.test(s)){
    localStorage.removeItem('emperor_agent_name');
    localStorage.removeItem('emperor_agent_avatar');
    applyCustomIdentity();
    setOrb('happy');
    setTimeout(()=>setOrb('idle'),1500);
    const msg=lang==='ar'?'تمت استعادة الاسم والصورة الافتراضية (ضبط المصنع) بنجاح.':'Restored factory default name and avatar.';
    addAnswer(msg,{});history.push({role:'assistant',content:msg});persistCurrentSession();
    return true;
  }

  const nameMatch=s.match(/(?:غيّر|غير|بدّل|بدل|سمّي|سمي|خلّي|خلي|change|set)\s+(?:إسمك|اسمك|نفسك|your\s+name)\s+(?:إلى|الى|لـ|ل|to)?\s*["«»']?([^\n,.،؛!?]{2,36})/i);
  const avatarMatch=s.match(/(?:غيّر|غير|بدّل|بدل|خلّي|خلي|اجعل|change|set)\s+(?:صورتك|شعارك|أفاتارك|افاتارك|your\s+avatar|your\s+picture|your\s+image)\s+(?:إلى|الى|لـ|ل|to)?\s*(.+)/i);

  if(!nameMatch&&!avatarMatch)return false;

  const doneParts=[];
  if(nameMatch){
    let newName=nameMatch[1].replace(/\s+(?:و\s*(?:غيّر|غير|بدل|خلي)|and\s+change)[\s\S]*$/i,'').replace(/["«»']/g,'').trim().slice(0,32);
    if(newName){
      localStorage.setItem('emperor_agent_name',newName);
      applyCustomIdentity();
      doneParts.push(lang==='ar'?`تم تغيير اسمي فوراً إلى **${newName}**.`:`My name is now **${newName}**.`);
    }
  }

  if(avatarMatch){
    const uploadedImg=sentAtts?.find(a=>a.images&&a.images.length)?.images?.[0];
    if(uploadedImg){
      try{localStorage.setItem('emperor_agent_avatar',uploadedImg)}catch{}
      applyCustomIdentity();
      doneParts.push(lang==='ar'?'تم تعيين صورتك المرفقة كصورة ثلاثية الأبعاد تفاعلية للوكيل.':'Updated my 3D avatar with your attached photo.');
    }else{
      const avPrompt=avatarMatch[1].replace(/["«»']/g,'').trim().slice(0,220);
      setOrb('thinking');
      $('#activity').hidden=false;
      try{
        const r=await fetch('/api/avatar/generate',{
          method:'POST',
          headers:{'content-type':'application/json'},
          body:JSON.stringify({prompt:avPrompt})
        });
        const d=await r.json().catch(()=>({}));
        if(r.ok&&d.ok&&d.avatarUrl){
          try{localStorage.setItem('emperor_agent_avatar',d.avatarUrl)}catch{}
          applyCustomIdentity();
          doneParts.push(lang==='ar'?`تم تصميم وتعيين صورتي ثلاثية الأبعاد الجديدة (${avPrompt}) بنجاح.`:`Generated and applied my new 3D avatar (${avPrompt}).`);
        }else{
          doneParts.push(lang==='ar'?'تعذّر توليد الصورة الجديدة الآن، حاول مرة أخرى بعد لحظة.':'Could not generate the new avatar right now.');
        }
      }catch{
        doneParts.push(lang==='ar'?'تعذّر توليد الصورة الجديدة الآن.':'Could not generate the new avatar right now.');
      }finally{
        $('#activity').hidden=true;
      }
    }
  }

  setOrb('happy');
  setTimeout(()=>setOrb('idle'),1800);
  const reply=doneParts.join(' ');
  addAnswer(reply,{});
  history.push({role:'assistant',content:reply});
  persistCurrentSession();
  return true;
}

// --- v16 File, Image, Large Video & Audio Uploader ---
function resizeImageFile(file,maxDim=1024,quality=0.82){
  return new Promise(resolve=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      let w=img.width,h=img.height;
      if(w>maxDim||h>maxDim){
        if(w>h){h=Math.round(h*maxDim/w);w=maxDim}
        else{w=Math.round(w*maxDim/h);h=maxDim}
      }
      const c=document.createElement('canvas');
      c.width=w;c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      resolve(c.toDataURL('image/jpeg',quality));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);resolve('')};
    img.src=url;
  });
}

function extractVideoKeyframes(file){
  return new Promise(resolve=>{
    const url=URL.createObjectURL(file);
    const vid=document.createElement('video');
    vid.muted=true;vid.playsInline=true;vid.preload='metadata';
    const frames=[];
    vid.onloadedmetadata=async()=>{
      const dur=isFinite(vid.duration)&&vid.duration>0?vid.duration:1;
      const points=dur>2?[dur*0.15,dur*0.5,dur*0.85]:[0.1];
      const w=Math.min(720,vid.videoWidth||640);
      const h=Math.round(w*((vid.videoHeight||360)/(vid.videoWidth||640)));
      const c=document.createElement('canvas');
      c.width=w;c.height=h;
      const ctx2d=c.getContext('2d');
      for(const tSec of points){
        await new Promise(resSeek=>{
          const tm=setTimeout(resSeek,1800);
          vid.onseeked=()=>{
            clearTimeout(tm);
            try{ctx2d.drawImage(vid,0,0,w,h);frames.push(c.toDataURL('image/jpeg',0.76))}catch{}
            resSeek();
          };
          try{vid.currentTime=tSec}catch{clearTimeout(tm);resSeek()}
        });
      }
      const meta=`Video duration: ${dur.toFixed(1)}s, resolution: ${vid.videoWidth}x${vid.videoHeight}`;
      URL.revokeObjectURL(url);
      resolve({frames,meta});
    };
    vid.onerror=()=>{URL.revokeObjectURL(url);resolve({frames:[],meta:'Video attached'})};
    vid.src=url;
  });
}

function renderAttachPreview(){
  const host=$('#attachPreview');
  if(!host)return;
  if(!pendingAttachments.length){host.hidden=true;host.innerHTML='';return}
  host.hidden=false;
  host.innerHTML=pendingAttachments.map((a,idx)=>`
    <span class="attach-pill">
      ${a.images&&a.images[0]?`<img src="${esc(a.images[0])}" alt="">`:''}
      <span>${esc(a.name.slice(0,26))} (${Math.max(1,Math.round((a.size||0)/1024))}KB)</span>
      <button type="button" data-rm-att="${idx}" aria-label="remove">×</button>
    </span>`).join('');
  host.querySelectorAll('[data-rm-att]').forEach(b=>b.onclick=()=>{
    pendingAttachments.splice(Number(b.dataset.rmAtt),1);
    renderAttachPreview();
  });
}

const attachBtn=$('#attachBtn');
if(attachBtn){
  attachBtn.onclick=()=>{
    const fileInput=document.createElement('input');
    fileInput.type='file';
    fileInput.multiple=true;
    fileInput.accept='image/*,video/*,audio/*,.pdf,.txt,.md,.csv,.json,.js,.ts,.py,.html,.css,.xml,.log,.zip';
    fileInput.onchange=async()=>{
      const files=[...(fileInput.files||[])].slice(0,4);
      if(!files.length)return;
      setOrb('thinking');
      for(const f of files){
        const entry={name:f.name,type:f.type||'application/octet-stream',size:f.size,text:'',images:[]};
        try{
          if(f.type.startsWith('image/')){
            const dataUrl=await resizeImageFile(f,1024,0.82);
            if(dataUrl)entry.images.push(dataUrl);
          }else if(f.type.startsWith('video/')){
            const v=await extractVideoKeyframes(f);
            entry.images=v.frames;
            entry.text=v.meta;
          }else if(f.type.startsWith('audio/')){
            const ab=await f.slice(0,12*1024*1024).arrayBuffer();
            const r=await fetch('/api/voice/transcribe',{method:'POST',headers:{'content-type':f.type||'audio/webm'},body:ab});
            const d=await r.json().catch(()=>({}));
            entry.text=d.text?('Audio transcript: '+d.text):'Audio file attached';
          }else{
            const sliceText=await f.slice(0,24000).text();
            entry.text=sliceText.replace(/\u0000/g,'');
          }
        }catch{}
        pendingAttachments.push(entry);
      }
      setOrb('idle');
      renderAttachPreview();
      notifyUser(lang==='ar'?'تم تجهيز الملفات':'Files Ready',files.map(f=>f.name).join(', ').slice(0,70));
    };
    fileInput.click();
  };
}

// --- v16 Live Microphone Voice Call (Whisper Large v3 Turbo: Arabic, Darija, FR, EN) ---
let mediaRec=null;
let audioChunks=[];
let isRecording=false;

function speakAnswer(text){
  try{
    if(!('speechSynthesis' in window))return;
    window.speechSynthesis.cancel();
    const clean=String(text||'').replace(/[*_`#]/g,'').slice(0,480);
    if(!clean)return;
    const ut=new SpeechSynthesisUtterance(clean);
    ut.lang=/[\u0600-\u06FF]/.test(clean)?'ar-SA':(lang==='fr'?'fr-FR':(lang==='es'?'es-ES':'en-US'));
    ut.onstart=()=>setOrb('speaking');
    ut.onend=()=>setOrb('idle');
    ut.onerror=()=>setOrb('idle');
    window.speechSynthesis.speak(ut);
  }catch{}
}

const micBtn=$('#micBtn');
if(micBtn){
  micBtn.onclick=async()=>{
    if(isRecording&&mediaRec){
      isRecording=false;
      micBtn.classList.remove('recording');
      setOrb('thinking');
      try{mediaRec.stop()}catch{}
      return;
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!SR){notifyUser(lang==='ar'?'الميكروفون غير مدعوم في هذا المتصفح':'Microphone not supported');return}
      const sr=new SR();
      sr.lang=lang==='ar'?'ar-DZ':(lang==='fr'?'fr-FR':'en-US');
      micBtn.classList.add('recording');
      setOrb('listening');
      sr.onresult=(ev)=>{
        const tr=ev.results?.[0]?.[0]?.transcript||'';
        micBtn.classList.remove('recording');
        if(tr){lastInputWasVoice=true;$('#input').value=tr;send()}
        else setOrb('idle');
      };
      sr.onerror=()=>{micBtn.classList.remove('recording');setOrb('idle')};
      sr.start();
      return;
    }
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      audioChunks=[];
      const mime=MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');
      mediaRec=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
      mediaRec.ondataavailable=(e)=>{if(e.data&&e.data.size>0)audioChunks.push(e.data)};
      mediaRec.onstop=async()=>{
        stream.getTracks().forEach(tr=>tr.stop());
        const blob=new Blob(audioChunks,{type:mediaRec.mimeType||'audio/webm'});
        if(blob.size<200){setOrb('idle');return}
        setOrb('thinking');
        try{
          const r=await fetch('/api/voice/transcribe',{
            method:'POST',
            headers:{'content-type':blob.type||'audio/webm'},
            body:blob
          });
          const d=await r.json().catch(()=>({}));
          if(r.ok&&d.ok&&d.text){
            lastInputWasVoice=true;
            $('#input').value=d.text;
            await send();
          }else{
            setOrb('stressed');
            setTimeout(()=>setOrb('idle'),1200);
            notifyUser(lang==='ar'?'لم يُسمع صوت واضح':'Could not hear clearly');
          }
        }catch{
          setOrb('idle');
        }
      };
      mediaRec.start();
      isRecording=true;
      micBtn.classList.add('recording');
      setOrb('listening');
      notifyUser(lang==='ar'?'جاري الاستماع... اضغط الميكروفون مجدداً للإرسال':'Listening... tap mic again to send');
    }catch{
      notifyUser(lang==='ar'?'يرجى السماح بصلاحية الميكروفون':'Please allow microphone access');
    }
  };
}

applyCustomIdentity();
