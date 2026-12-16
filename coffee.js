// Public creator URL supplied by the project owner. Never include a session identifier.
(() => {
  'use strict';
  const SUPPORT_URL = 'https://buymeacoffee.com/babszon';
  const blocked = new Set('login signup register settings explore dashboard privacy-policy terms search about support contact faq blog creator account app help widgets shop membership home payments creators donate'.split(' '));
  const canonical = SUPPORT_URL.match(/^https:\/\/buymeacoffee\.com\/([a-zA-Z0-9][a-zA-Z0-9_-]{2,29})$/);
  const target = canonical && canonical[0] === SUPPORT_URL && !blocked.has(canonical[1].toLowerCase()) ? canonical[0] : '';
  const $ = id => document.getElementById(id);
  const open = $('cheers'), dialog = $('coffee');
  if (!open || !dialog) return;
  const cta = $('coffeeOut'), trial = $('coffeeTrial'), note = $('coffeeNote');
  const creator = $('coffeeCreator'), close = $('coffeeClose'), back = $('coffeeBack');
  // No remote page, frame, pixel or script is loaded. A plain link is
  // attached only after a click in a non-demo context in a configured build.
  function reset(){
    cta.hidden = true;
    cta.removeAttribute('href');
    creator.hidden = true;
    creator.textContent = '';
    trial.hidden = true;
    note.textContent = '';
    back.textContent = 'Most nem';
  }
  open.addEventListener('click', () => {
    if (dialog.open || $('panel')?.open || $('race')?.open) return;
    reset();
    if (target && location.search !== '?demo' && !$('testLabel')?.matches(':not([hidden])')) {
      creator.textContent = target.slice('https://'.length);
      creator.hidden = false;
      note.textContent = 'A Buy Me a Coffee új lapon nyílik meg. Fizetés előtt ellenőrizd a címzettet, az összeget és azt, hogy egyszeri vagy havi támogatást választottál.';
      cta.href = target;
      cta.hidden = false;
    } else {
      note.textContent = 'Próbaüzem. Itt most pénzküldés nélkül nézheted meg, hogyan működik a támogatás.';
      trial.hidden = false;
    }
    dialog.showModal();
  });
  trial.addEventListener('click', () => {
    if (!dialog.open || trial.hidden) return;
    trial.hidden = true;
    note.textContent = 'A támogatói oldalon egyszeri vagy havi támogatást választhatsz. Jóváhagyás előtt ellenőrizd a címzettet és az összeget. Ez csak bemutató volt, pénzt nem küldtél.';
    back.textContent = 'Vissza';
    back.focus();
  });
  close.addEventListener('click', () => dialog.close());
  back.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open) reset();
  });
})();
