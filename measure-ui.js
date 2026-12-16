/* The extension popup and the website ask separately. Do not initialize the
   popup until its worker has positively identified the non-demo context. */
(() => {
  'use strict';
  const analytics = globalThis.KRMeasure;
  const popup = location.protocol === 'chrome-extension:';
  if (!analytics || (!popup && !['https:', 'http:'].includes(location.protocol)) ||
      (popup && new URLSearchParams(location.search).has('demo'))) return;
  const get = id => document.getElementById(id);
  const box = get('krMeasure'), toggle = get('krStats'), options = get('krOptions');
  const status = get('krStatus'), yes = get('krAccept'), no = get('krDecline');
  const error = get('krError'), coffee = get('coffeeOut');
  if (!box || !toggle || !options || !status || !yes || !no || !error) return;

  let current = 'off', started = false, saving = false, paused = false, revision = 0;
  const opening = popup ? 'ext_open' : 'web_visit';
  const demo = () => popup && get('testLabel')?.hidden !== true;
  function hit(name) {
    if (current !== 'yes' || saving || paused || demo()) return;
    // Keep nonessential network work off the critical path of every action.
    try { Promise.resolve(analytics.hit(name)).catch(() => {}); } catch {}
  }
  function expand(show) {
    options.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
  }
  function render(value) {
    current = value;
    box.hidden = !['ask', 'yes', 'no'].includes(value) || demo();
    status.textContent = value === 'yes' ? '· bekapcsolva' : '· kikapcsolva';
    no.textContent = value === 'yes' ? 'Kikapcsolom' : 'Kikapcsolva hagyom';
    yes.textContent = value === 'yes' ? 'Bekapcsolva hagyom' : 'Engedélyezem';
    error.hidden = true;
    expand(value === 'ask');
  }
  async function refresh(initial) {
    if (saving || paused || demo()) return;
    const token = ++revision;
    let value;
    try { value = await analytics.state(); } catch { value = 'off'; }
    if (token !== revision || demo()) return;
    if (initial || value !== current) render(value);
    if (initial) hit(opening);
  }
  async function choose(allow) {
    if (saving || demo()) return;
    const before = current;
    revision++;
    saving = yes.disabled = no.disabled = true;
    error.hidden = true;
    try {
      const expected = allow ? 'yes' : 'no';
      const result = before === expected && !paused ? before : await analytics.choose(allow);
      if (result !== expected) throw new Error();
      paused = false;
      render(result);
      toggle.focus({ preventScroll: true });
    } catch {
      // Stop this page's measurements even when storage cannot save a revocation.
      if (!allow && before === 'yes') {
        paused = true;
        status.textContent = '· szünetel';
        yes.textContent = 'Engedélyezem';
      }
      error.textContent = paused
        ? 'Itt leállt a mérés, de a mentés nem sikerült. Újranyitás előtt próbáld meg ismét kikapcsolni.'
        : 'A beállítást nem sikerült menteni. Próbáld újra.';
      error.hidden = false;
      expand(true);
      return;
    } finally {
      saving = yes.disabled = no.disabled = false;
    }
    if (allow && before !== 'yes') hit(opening);
  }
  function ready() {
    if (started || demo()) return;
    started = true;
    toggle.addEventListener('click', () => expand(options.hidden));
    no.addEventListener('click', () => choose(false));
    yes.addEventListener('click', () => choose(true));
    function bindLink(link, name) {
      function follow(event) {
        if (event.defaultPrevented || link.hidden || !link.hasAttribute('href')) return;
        if (event.type === 'auxclick' && event.button !== 1) return;
        hit(name);
      }
      link.addEventListener('click', follow);
      link.addEventListener('auxclick', follow);
    }
    if (coffee) bindLink(coffee, popup ? 'ext_coffee' : 'web_coffee');
    if (!popup) {
      for (const link of document.querySelectorAll('a[download]')) bindLink(link, 'web_download');
      window.addEventListener('storage', () => refresh(false));
      window.addEventListener('pageshow', event => { if (event.persisted) refresh(false); });
    }
    refresh(true);
  }
  globalThis.KRMeasureUI = Object.freeze({ ready, hit });
  if (!popup) ready();
})();
