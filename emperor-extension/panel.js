// Emperor Live Browser Agent — Autonomous Loop with Instant User Takeover
const API_URL = 'https://emperor-agent-os.koreaone10.workers.dev/api/browser/act';
const $ = s => document.querySelector(s);
let running = false, paused = false, steps = [];

function addLog(text, cls = '') {
  const d = document.createElement('div');
  d.className = 'step ' + cls;
  d.textContent = text;
  $('#log').appendChild(d);
  $('#log').scrollTop = $('#log').scrollHeight;
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function snapshotTab(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'EMPEROR_SNAPSHOT' });
    if (res && res.ok) return res.data;
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }).catch(() => {});
    const res = await chrome.tabs.sendMessage(tabId, { type: 'EMPEROR_SNAPSHOT' }).catch(() => null);
    if (res && res.ok) return res.data;
  }
  return null;
}

async function runLoop() {
  const goal = $('#goal').value.trim();
  if (!goal) return;
  running = true; paused = false;
  $('#runBtn').disabled = true;
  $('#pauseBtn').disabled = false;
  $('#status').textContent = 'الوكيل يعمل…';

  for (let i = 0; i < 8 && running && !paused; i++) {
    const tab = await getActiveTab();
    if (!tab?.id) { addLog('لا يوجد تبويب نشط.', 'ask'); break; }
    const snap = await snapshotTab(tab.id) || { url: tab.url || '', title: tab.title || '', elements: [] };

    let act;
    try {
      const r = await fetch(API_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ goal, url: snap.url, title: snap.title, elements: snap.elements, steps, lang: 'ar' }),
      });
      act = await r.json();
    } catch {
      addLog('تعذّر الاتصال بخادم الإمبراطور.', 'ask');
      break;
    }

    if (!act || !act.ok) {
      addLog(act?.error || 'الخادم مشغول لحظة.', 'ask');
      break;
    }

    steps.push(`${act.action}: ${act.reason || ''}`);
    if (act.action === 'done') {
      addLog('تم: ' + (act.reason || 'اكتملت المهمة بنجاح.'), 'done');
      break;
    }
    if (act.action === 'ask_user') {
      addLog('بانتظار تدخلك: ' + (act.reason || 'أكمل هذه الخطوة ثم اضغط تنفيذ للمتابعة.'), 'ask');
      paused = true;
      break;
    }

    addLog((act.reason || act.action));
    if (act.action === 'navigate' && act.value && act.value.startsWith('https://')) {
      await chrome.runtime.sendMessage({ type: 'EMPEROR_NAVIGATE', url: act.value });
      await new Promise(res => setTimeout(res, 2200));
    } else {
      const execRes = await chrome.tabs.sendMessage(tab.id, { type: 'EMPEROR_ACT', act }).catch(() => null);
      if (execRes && execRes.needsUser) {
        addLog('خانة كلمة مرور محمية — أدخلها بنفسك ثم اضغط تنفيذ للمتابعة.', 'ask');
        paused = true;
        break;
      }
      await new Promise(res => setTimeout(res, 1400));
    }
  }

  running = false;
  $('#runBtn').disabled = false;
  $('#pauseBtn').disabled = true;
  $('#status').textContent = paused ? 'تحكم المستخدم' : 'جاهز';
}

$('#runBtn').onclick = runLoop;
$('#pauseBtn').onclick = () => {
  paused = true; running = false;
  $('#status').textContent = 'تم تسليم التحكم لك';
  addLog('تم إيقاف الوكيل — يمكنك التدخل الآن بحرية ثم الضغط على تنفيذ للمتابعة.', 'ask');
};
