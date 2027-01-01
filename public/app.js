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
  $('#brandName').textContent=t().brand;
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
      <img src="${esc(im.url)}" alt="${esc(data.prompt||'image')}" loading="eager">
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
const CONN_GROUPS=[
  {
    key:'social',
    ar:'التواصل الاجتماعي والترفيه',en:'Social & Media',fr:'Réseaux sociaux',es:'Redes sociales',
    items:[
      ['whatsapp','WA','WhatsApp','#25D366'],
      ['telegram','TG','Telegram','#2AABEE'],
      ['messenger','MS','Messenger','#0084FF'],
      ['facebook','f','Facebook','#1877F2'],
      ['instagram','IG','Instagram','#E1306C'],
      ['threads','@','Threads','#111111'],
      ['x','X','X (Twitter)','#111111'],
      ['youtube','YT','YouTube','#FF0000'],
      ['tiktok','TT','TikTok','#111111'],
      ['linkedin','in','LinkedIn','#0A66C2'],
      ['discord','DC','Discord','#5865F2'],
      ['spotify','SP','Spotify','#1DB954'],
    ]
  },
  {
    key:'business',
    ar:'الأعمال والتطوير والوكلاء',en:'Business & Dev',fr:'Entreprise & Dev',es:'Empresa y Dev',
    items:[
      ['google','G','Gmail & Google','#EA4335'],
      ['github','GH','GitHub','#24292F'],
      ['cloudflare','CF','Cloudflare','#F38020'],
      ['meta','MB','Meta Business Manager','#0668E1'],
      ['slack','SL','Slack','#4A154B'],
      ['notion','N','Notion','#111111'],
      ['pachat','PC','Pachat Agents','#D4AF37'],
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
  pane.innerHTML=CONN_GROUPS.map(g=>`
    <div class="conn-cat">${esc(g[lang]||g.ar)}</div>
    <div class="conn-list">${g.items.map(([id,badge,name,bg])=>{
      const s=status[id]||{};
      const isConn=!!s.connected;
      const actLabel=isConn?t().connected:(s.configured||s.handoff||id==='pachat'?t().tapLink:t().tapLink);
      return `<div class="conn-row">
        <div class="conn-left">
          <span class="conn-badge" style="background:${bg}">${esc(badge)}</span>
          <span class="conn-name">${esc(name)}</span>
        </div>
        <button type="button" class="conn-act ${isConn?'connected':''}" data-conn-id="${id}">${esc(actLabel)}</button>
      </div>`;
    }).join('')}</div>`).join('')+`<p id="connPaneMsg" class="studio-note" style="margin-top:10px"></p>`;

  pane.querySelectorAll('[data-conn-id]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.connId, s=status[id]||{};
    if(id==='google'){location.href='/auth/google/start';return}
    if(id==='pachat'){
      const hook=prompt(lang==='ar'?'الصق رابط Webhook الخاص بـ Pachat (https://...):':'Paste your Pachat Webhook URL (https://...):');
      if(hook&&hook.startsWith('https://')){
        await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({webhookUrl:hook})}).catch(()=>{});
        renderConnectorsPane();
      }
      return;
    }
    if(s.connected){
      await fetch('/api/connect/'+id+'/disconnect',{method:'POST'}).catch(()=>{});
      renderConnectorsPane();
      return;
    }
    if(s.configured){location.href='/connect/'+id+'/start';return}
    if(s.handoff){
      $('#settingsDialog').close();
      proposeApprovalCard(id,lastAnswer||(lang==='ar'?'رسالة جاهزة من الإمبراطور':'Ready message from Emperor'));
      return;
    }
    $('#connPaneMsg').textContent=lang==='ar'
      ?'لربط '+id.toUpperCase()+' رسمياً بضغطة زر: أضف مفاتيح OAuth الخاصة به في Cloudflare Workers Secrets.'
      :'To enable official 1-tap OAuth for '+id.toUpperCase()+', add its OAuth client secret in Cloudflare Workers.';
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
  const verb=/(قم بزيارة|زيارة|زور|زر|ادخل|إفتح|افتح|تصفح|افحص|اذهب إلى|اذهب الى|visit|open|browse|go to|inspect|navigate to)/i;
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
    ['wikipedia','https://ar.wikipedia.org'],['ويكيبيديا','https://ar.wikipedia.org'],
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

// --- v12 In-UI Scramjet 2.x (WASM Virtual Browser) + Cloud Chrome Fallback ---
let _scramControllerPromise=null;
function loadClassicScript(src){
  return new Promise((resolve,reject)=>{
    if(document.querySelector(`script[src="${src}"]`))return resolve();
    const s=document.createElement('script');
    s.src=src;s.async=false;
    s.onload=resolve;
    s.onerror=()=>reject(new Error('Failed to load '+src));
    document.head.append(s);
  });
}
async function getScramjetController(){
  if(_scramControllerPromise)return _scramControllerPromise;
  _scramControllerPromise=(async()=>{
    if(!('serviceWorker' in navigator))throw new Error('ServiceWorker unsupported');
    const reg=await navigator.serviceWorker.register('/sw.js',{scope:'/'});
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller){
      await new Promise((res)=>{
        const t=setTimeout(res,2500);
        navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(t);res()},{once:true});
      });
    }
    await loadClassicScript('/scram/scramjet.js');
    await loadClassicScript('/scram/controller.api.js');
    const bareMod=await import('/scram/bare-transport.mjs');
    const BareClient=bareMod.default||bareMod.BareClient;
    const api=window.$scramjetController;
    if(!api||!api.Controller||!BareClient)throw new Error('Scramjet runtime unavailable');
    const controller=new api.Controller({
      serviceworker:reg,
      transport:new BareClient(new URL('/bare/',location.origin)),
      config:{
        scramjetPath:'/scram/scramjet.js',
        wasmPath:'/scram/scramjet.wasm',
        injectPath:'/scram/controller.inject.js'
      }
    });
    if(typeof controller.wait==='function')await controller.wait();
    return controller;
  })().catch(err=>{_scramControllerPromise=null;throw err});
  return _scramControllerPromise;
}

function scanFrameDom(win){
  const doc=win.document;
  const out=[];const map=new Map();
  const sel='a,button,input,textarea,select,[role="button"],[role="link"],[role="searchbox"]';
  let idx=0;
  for(const el of doc.querySelectorAll(sel)){
    const r=el.getBoundingClientRect();
    if(r.width<6||r.height<6||r.bottom<0||r.top>win.innerHeight)continue;
    idx++;
    map.set(idx,el);
    out.push({
      id:idx,
      tag:el.tagName.toLowerCase(),
      type:(el.getAttribute('type')||'').toLowerCase(),
      text:(el.innerText||el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.value||'').trim().slice(0,80)
    });
    if(out.length>=50)break;
  }
  return {elements:out,map,url:win.location.href,title:doc.title||''};
}

async function runCloudChromeInCard(card,targetUrl,goal){
  const domain=targetUrl.replace(/^https?:\/\//,'').split('/')[0];
  let sessionId='';let targetId='';let liveViewUrl='';
  let viewport={width:900,height:640};let busy=false;

  card.innerHTML=`
    <div class="muse-bar">
      <div class="muse-url-wrap"><span class="muse-dot"></span><span class="muse-url" data-role="url">${esc(domain)}</span></div>
      <span class="muse-state" data-role="state">${lang==='ar'?'جارٍ تشغيل كروم السحابي...':'Starting Cloud Chrome...'}</span>
    </div>
    <div class="cloud-screen-wrap" data-role="wrap">
      <img class="cloud-screen" data-role="screen" alt="${esc(domain)}">
      <div class="cloud-loading" data-role="loader">${lang==='ar'?'جارٍ فتح كروم السحابي...':'Launching Cloud Chrome...'}</div>
    </div>
    <div class="cloud-log hidden" data-role="log"></div>
    <div class="cloud-type-bar hidden" data-role="typeBar">
      <input type="text" class="cloud-type-input" data-role="typeInput" placeholder="${lang==='ar'?'اكتب النص واضغط إرسال...':'Type text and press Send...'}">
      <button type="button" class="muse-btn primary" data-act="sendType">${lang==='ar'?'إرسال':'Send'}</button>
    </div>
    <div class="muse-controls"><div class="muse-ctrl-group">
      <button type="button" class="muse-btn primary" data-act="aiStep">${lang==='ar'?'وكيل AI':'AI Step'}</button>
      <button type="button" class="muse-btn" data-act="toggleType">${lang==='ar'?'كتابة':'Type'}</button>
      <button type="button" class="muse-btn" data-act="scrollDown">${lang==='ar'?'تمرير لأسفل':'Scroll Down'}</button>
      <button type="button" class="muse-btn" data-act="scrollUp">${lang==='ar'?'تمرير لأعلى':'Scroll Up'}</button>
      <button type="button" class="muse-btn" data-act="back">${lang==='ar'?'رجوع':'Back'}</button>
      <button type="button" class="muse-btn" data-act="refresh">${lang==='ar'?'تحديث':'Refresh'}</button>
      <a class="muse-btn hidden" data-role="liveLink" target="_blank" rel="noopener">${lang==='ar'?'بث حي':'Live View'}</a>
      <button type="button" class="muse-btn" data-act="close">${lang==='ar'?'إغلاق':'Close'}</button>
    </div></div>`;

  const dot=card.querySelector('.muse-dot');
  const urlEl=card.querySelector('[data-role="url"]');
  const stateEl=card.querySelector('[data-role="state"]');
  const wrap=card.querySelector('[data-role="wrap"]');
  const screen=card.querySelector('[data-role="screen"]');
  const loader=card.querySelector('[data-role="loader"]');
  const logEl=card.querySelector('[data-role="log"]');
  const typeBar=card.querySelector('[data-role="typeBar"]');
  const typeInput=card.querySelector('[data-role="typeInput"]');
  const liveLink=card.querySelector('[data-role="liveLink"]');

  const setLog=(msg)=>{if(!msg){logEl.classList.add('hidden');return}logEl.textContent=msg;logEl.classList.remove('hidden')};
  const setLoading=(on,label)=>{busy=on;loader.style.display=on?'flex':'none';if(label)loader.textContent=label};
  const applyState=(d)=>{
    if(d.frame)screen.src=d.frame;
    if(d.url)urlEl.textContent=d.url.replace(/^https?:\/\//,'').slice(0,48);
    stateEl.textContent=lang==='ar'?'كروم سحابي — انقر على الشاشة':'Cloud Chrome — Tap to Interact';
    dot.classList.add('live');
  };

  try{
    const r=await fetch('/api/browser/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:targetUrl})});
    const d=await r.json();
    if(!r.ok||!d.ok){
      setLoading(false);
      stateEl.textContent=lang==='ar'?'كروم السحابي غير متاح حالياً':'Cloud Chrome unavailable';
      setLog(d.error||'Error');
      liveLink.href=targetUrl;liveLink.textContent=lang==='ar'?'فتح مباشر':'Open Direct';liveLink.classList.remove('hidden');
      return;
    }
    sessionId=d.sessionId;targetId=d.targetId||'';liveViewUrl=d.liveViewUrl||'';
    if(d.viewport)viewport=d.viewport;
    applyState(d);
    if(liveViewUrl){liveLink.href=liveViewUrl;liveLink.classList.remove('hidden')}
    setLoading(false);
  }catch(e){setLoading(false);setLog(String(e?.message||e));return}

  const sendCdp=async(payload,label)=>{
    if(!sessionId||busy)return;
    setLoading(true,label||(lang==='ar'?'جارٍ التنفيذ...':'Executing...'));
    try{
      const r=await fetch('/api/browser/cdp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId,targetId,...payload})});
      const d=await r.json();
      if(d.ok){applyState(d);if(d.aiAction&&d.aiAction.reason)setLog(`${d.aiAction.action}: ${d.aiAction.reason}`)}
      else setLog(d.error||'Action failed');
    }catch(e){setLog(String(e?.message||e))}finally{setLoading(false)}
  };
  screen.onclick=(ev)=>{
    if(!sessionId||busy)return;
    const rect=screen.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const rx=(ev.clientX-rect.left)/rect.width;const ry=(ev.clientY-rect.top)/rect.height;
    const tap=document.createElement('span');tap.className='cloud-tap';tap.style.left=(rx*100)+'%';tap.style.top=(ry*100)+'%';
    wrap.append(tap);setTimeout(()=>tap.remove(),600);
    sendCdp({action:'click',x:Math.round(rx*viewport.width),y:Math.round(ry*viewport.height)},lang==='ar'?'جارٍ النقر...':'Clicking...');
  };
  card.querySelector('[data-act="toggleType"]').onclick=()=>{typeBar.classList.toggle('hidden');if(!typeBar.classList.contains('hidden'))typeInput.focus()};
  const doType=()=>{const val=typeInput.value.trim();if(!val)return;typeInput.value='';sendCdp({action:'type',text:val},lang==='ar'?'جارٍ الكتابة...':'Typing...')};
  card.querySelector('[data-act="sendType"]').onclick=doType;
  typeInput.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();doType()}};
  card.querySelector('[data-act="scrollDown"]').onclick=()=>sendCdp({action:'scroll',deltaY:420});
  card.querySelector('[data-act="scrollUp"]').onclick=()=>sendCdp({action:'scroll',deltaY:-420});
  card.querySelector('[data-act="back"]').onclick=()=>sendCdp({action:'back'});
  card.querySelector('[data-act="refresh"]').onclick=()=>sendCdp({action:'refresh'});
  card.querySelector('[data-act="aiStep"]').onclick=()=>sendCdp({action:'ai_step',goal:goal||targetUrl,lang},lang==='ar'?'الوكيل ينفذ خطوة...':'AI Agent acting...');
  card.querySelector('[data-act="close"]').onclick=async()=>{
    if(sessionId){
      await fetch('/api/browser/close',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId})}).catch(()=>{});
      sessionId='';dot.classList.remove('live');stateEl.textContent=lang==='ar'?'تم إغلاق الجلسة':'Session closed';
    }
  };
}

async function runInlineBrowserTask(targetUrl,goal){
  document.body.classList.add('has-thread');
  const card=document.createElement('div');
  card.className='muse-browser';
  const linuxUrl=localStorage.getItem('emperor_linux_browser_url')||'';
  const domain=targetUrl.replace(/^https?:\/\//,'').split('/')[0];
  let expanded=false;

  if(linuxUrl){
    card.innerHTML=`
      <div class="muse-bar">
        <div class="muse-url-wrap"><span class="muse-dot live"></span><span class="muse-url">${esc(domain)}</span></div>
        <span class="muse-state">${lang==='ar'?'متصفح لينيكس مباشر':'Live Linux Browser'}</span>
      </div>
      <div class="muse-stage expanded"><iframe class="live-proxy" src="${esc(linuxUrl)}" allow="clipboard-read; clipboard-write; fullscreen; autoplay"></iframe></div>
      <div class="muse-controls"><div class="muse-ctrl-group">
        <a class="muse-btn primary" href="${esc(targetUrl)}" target="_blank" rel="noopener">${lang==='ar'?'فتح في تبويب كامل':'Open Full Tab'}</a>
      </div></div>`;
    $('#thread').append(card);scrollThread();
    history.push({role:'assistant',content:`[${domain}] ${targetUrl}`});
    persistCurrentSession();
    return;
  }

  card.innerHTML=`
    <div class="muse-bar">
      <div class="muse-url-wrap">
        <span class="muse-dot"></span>
        <span class="muse-url" data-role="url">${esc(domain)}</span>
      </div>
      <span class="muse-state" data-role="state">${lang==='ar'?'جارٍ تشغيل محرك Scramjet WASM...':'Booting Scramjet WASM...'}</span>
    </div>
    <div class="muse-stage expanded" data-role="stage">
      <div class="cloud-loading" data-role="loader">${lang==='ar'?'جارٍ تهيئة المتصفح الافتراضي داخل الواجهة...':'Initializing Virtual Browser inside UI...'}</div>
    </div>
    <div class="cloud-log hidden" data-role="log"></div>
    <div class="muse-controls">
      <div class="muse-ctrl-group">
        <button type="button" class="muse-btn primary" data-act="aiStep">${lang==='ar'?'وكيل AI':'AI Step'}</button>
        <button type="button" class="muse-btn" data-act="expand">${lang==='ar'?'توسيع':'Expand'}</button>
        <button type="button" class="muse-btn" data-act="reload">${lang==='ar'?'تحديث':'Reload'}</button>
        <button type="button" class="muse-btn" data-act="cloud">${lang==='ar'?'كروم سحابي':'Cloud Chrome'}</button>
        <a class="muse-btn" href="${esc(targetUrl)}" target="_blank" rel="noopener">${lang==='ar'?'تبويب جديد':'New Tab'}</a>
      </div>
    </div>`;

  $('#thread').append(card);
  scrollThread();

  const dot=card.querySelector('.muse-dot');
  const stateEl=card.querySelector('[data-role="state"]');
  const stage=card.querySelector('[data-role="stage"]');
  const loader=card.querySelector('[data-role="loader"]');
  const logEl=card.querySelector('[data-role="log"]');
  const setLog=(msg)=>{if(!msg){logEl.classList.add('hidden');return}logEl.textContent=msg;logEl.classList.remove('hidden')};

  let scramFrame=null;
  let iframeEl=null;

  try{
    const controller=await getScramjetController();
    scramFrame=controller.createFrame();
    iframeEl=scramFrame.frame;
    iframeEl.className='live-proxy';
    iframeEl.setAttribute('allow','clipboard-read; clipboard-write; fullscreen; autoplay');
    stage.append(iframeEl);
    scramFrame.go(targetUrl);
    loader.style.display='none';
    dot.classList.add('live');
    stateEl.textContent=lang==='ar'?'متصفح Scramjet WASM مباشر':'Scramjet WASM Live';
  }catch(e){
    setLog((lang==='ar'?'تحويل تلقائي إلى كروم السحابي: ':'Auto-switching to Cloud Chrome: ')+String(e?.message||e));
    await runCloudChromeInCard(card,targetUrl,goal);
    history.push({role:'assistant',content:`[${domain}] ${targetUrl}`});
    persistCurrentSession();
    return;
  }

  const expBtn=card.querySelector('[data-act="expand"]');
  expBtn.onclick=()=>{
    expanded=!expanded;
    iframeEl.style.height=expanded?'68vh':'440px';
    expBtn.textContent=expanded?(lang==='ar'?'تصغير':'Collapse'):(lang==='ar'?'توسيع':'Expand');
    scrollThread();
  };
  card.querySelector('[data-act="reload"]').onclick=()=>{try{scramFrame.go(targetUrl)}catch{iframeEl.src=iframeEl.src}};
  card.querySelector('[data-act="cloud"]').onclick=()=>runCloudChromeInCard(card,targetUrl,goal);

  card.querySelector('[data-act="aiStep"]').onclick=async()=>{
    try{
      const win=iframeEl.contentWindow;
      if(!win||!win.document)throw new Error('Frame not ready');
      setLog(lang==='ar'?'الوكيل يقرأ الصفحة وينفذ خطوة...':'AI Agent reading page and acting...');
      const snap=scanFrameDom(win);
      const r=await fetch('/api/browser/act',{
        method:'POST',
        headers:{'content-type':'application/json'},
        body:JSON.stringify({goal:goal||targetUrl,url:snap.url,title:snap.title,elements:snap.elements,steps:[],lang})
      });
      const d=await r.json();
      if(!d.ok){setLog(d.error||'Agent error');return}
      setLog(`${d.action}: ${d.reason||''}`);
      const el=d.elementId?snap.map.get(Number(d.elementId)):null;
      if(el){
        const prev=el.style.outline;
        el.style.outline='3px solid #d4af37';
        setTimeout(()=>{try{el.style.outline=prev}catch{}},1500);
      }
      if(d.action==='click'&&el)el.click();
      else if(d.action==='type'&&el&&d.value){
        el.focus();
        el.value=String(d.value);
        el.dispatchEvent(new Event('input',{bubbles:true}));
        el.dispatchEvent(new Event('change',{bubbles:true}));
        el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      }else if(d.action==='scroll'){
        win.scrollBy({top:d.value==='up'?-420:420,behavior:'smooth'});
      }else if(d.action==='navigate'&&d.value){
        scramFrame.go(String(d.value));
      }
    }catch(e){
      setLog((lang==='ar'?'لم تكتمل قراءة الصفحة بعد — جرّب بعد ثانية أو اضغط كروم سحابي. ':'Page not ready yet — retry or use Cloud Chrome. '));
    }
  };

  history.push({role:'assistant',content:`[${domain}] ${targetUrl}`});
  persistCurrentSession();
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

async function send(){
  const input=$('#input');
  const text=input.value.trim();
  if(!text||$('#send').disabled)return;
  input.value='';input.style.height='auto';
  addUser(text);
  history.push({role:'user',content:text});
  persistCurrentSession();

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
        await fetch('/api/pachat/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({webhookUrl:setupReq.url})});
        addAnswer(lang==='ar'?'تم ربط Pachat بنجاح.':'Pachat connected.',{});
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
    setTimeout(()=>setOrb('idle'),1400);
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
