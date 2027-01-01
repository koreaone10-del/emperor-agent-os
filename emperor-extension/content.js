// Emperor Live Browser Agent — DOM Mapper & Real Action Executor (Nanobrowser-style)
(() => {
  if (window.__emperorAgentInjected) return;
  window.__emperorAgentInjected = true;

  let elemMap = new Map();

  function isVisible(el) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) !== 0;
  }

  function highlight(el) {
    if (!el) return;
    const prevOutline = el.style.outline;
    const prevOffset = el.style.outlineOffset;
    el.style.outline = '2px solid #d4af37';
    el.style.outlineOffset = '2px';
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      el.style.outline = prevOutline;
      el.style.outlineOffset = prevOffset;
    }, 1800);
  }

  function snapshotDom() {
    elemMap.clear();
    const list = [];
    const selector = 'a[href], button, input, textarea, select, [role="button"], [contenteditable="true"]';
    const nodes = document.querySelectorAll(selector);
    let idx = 1;
    for (const el of nodes) {
      if (list.length >= 55) break;
      if (!isVisible(el)) continue;
      const tag = el.tagName.toLowerCase();
      const type = (el.getAttribute('type') || (tag === 'input' ? 'text' : tag)).toLowerCase();
      if (type === 'hidden') continue;
      const text = (
        el.innerText ||
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.getAttribute('name') ||
        el.getAttribute('title') ||
        ''
      ).replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!text && tag === 'a') continue;
      elemMap.set(idx, el);
      list.push({ id: idx, tag, type, text });
      idx++;
    }
    return {
      url: location.href,
      title: document.title,
      elements: list,
    };
  }

  function setNativeValue(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function executeAction(act) {
    if (!act || !act.action) return { ok: false, error: 'missing action' };
    if (act.action === 'scroll') {
      const dir = act.value === 'up' ? -520 : 520;
      window.scrollBy({ top: dir, behavior: 'smooth' });
      return { ok: true, detail: 'scrolled ' + (act.value || 'down') };
    }
    const el = elemMap.get(Number(act.elementId));
    if (!el) return { ok: false, error: 'element not found' };
    highlight(el);

    if (act.action === 'click') {
      el.focus();
      el.click();
      return { ok: true, detail: 'clicked #' + act.elementId };
    }
    if (act.action === 'type') {
      if ((el.getAttribute('type') || '').toLowerCase() === 'password') {
        return { ok: false, needsUser: true, error: 'password field requires manual input' };
      }
      el.focus();
      if (el.isContentEditable) {
        el.textContent = String(act.value || '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        setNativeValue(el, String(act.value || ''));
      }
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return { ok: true, detail: 'typed into #' + act.elementId };
    }
    return { ok: true };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === 'EMPEROR_SNAPSHOT') {
      sendResponse({ ok: true, data: snapshotDom() });
      return;
    }
    if (msg.type === 'EMPEROR_ACT') {
      sendResponse(executeAction(msg.act));
      return;
    }
  });
})();
