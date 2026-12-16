'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const courses = byId('courses');
  const subjects = [...courses.querySelectorAll('details')].map(panel => ({
    panel,
    name: panel.querySelector('summary span').textContent,
    options: [...panel.querySelectorAll('input')]
  }));

  function selection() {
    return subjects.map(subject => ({
      ...subject,
      chosen: subject.options.filter(option => option.checked)
    })).filter(subject => subject.chosen.length > 0);
  }

  function count() {
    const entries = selection();
    const total = entries.reduce((sum, subject) => sum + subject.chosen.length, 0);
    byId('summary').textContent = entries.length + ' tárgy · ' + total + ' kurzus';
    byId('result').textContent = '';
    byId('run').hidden = true;
  }

  function reset() {
    subjects.forEach(({ panel, options }, index) => {
      panel.open = index === 0;
      options.forEach(option => { option.checked = option.defaultChecked; });
    });
    count();
  }

  courses.addEventListener('change', ({ target }) => {
    // Each fictional subject requires one choice from each available group.
    if (target.checked) {
      const current = subjects.find(subject => subject.panel.contains(target));
      for (const other of current.options) {
        if (other !== target && other.dataset.kind === target.dataset.kind) other.checked = false;
      }
    }
    count();
  });
  byId('reset').addEventListener('click', reset);
  byId('start').addEventListener('click', () => {
    subjects[0].panel.open = true;
    subjects[0].panel.querySelector('summary').focus({ preventScroll: true });
  });

  byId('check').addEventListener('click', () => {
    const entries = selection();
    let error = entries.length ? '' : 'Válassz legalább egy kurzust a mintához.';
    for (const { panel, options, chosen, name } of entries) {
      const missing = options.find(option =>
        !chosen.some(other => other.dataset.kind === option.dataset.kind)
      );
      if (!missing) continue;
      panel.open = true;
      error = name + ' · Válassz még egy ' + (missing.dataset.kind === 'előadás' ? 'előadást.' : 'gyakorlatot.');
      break;
    }
    byId('result').textContent = error || 'A mintalistádon minden szükséges kurzus megvan.';
    byId('result').classList.toggle('ok', !error);
    byId('run').hidden = Boolean(error);
  });

  // This is a local walkthrough. Advancing time never operates another tab.
  const race = byId('race');
  const scenes = [
    {
      text: 'A kezdésig még egy perc van. A mintában a Testnevelést már korábban felvetted.',
      next: '08:00 · Induljon a próba'
    },
    {
      text: 'Az első kurzus betelt. A Kreditrajt vár, közben a többi tárgy sorra kerülhet.',
      next: '08:01 · Újabb próbálkozás'
    },
    {
      text: 'A példában felszabadult egy hely. Csak a kimaradt tárgyat kellett újra megpróbálni. A Neptunban mindig ellenőrizd az eredményt.',
      next: 'Vissza a mintalistához'
    }
  ];
  let step = 0;

  function addRow(name, status, done) {
    const row = document.createElement('div');
    const label = document.createElement('b');
    const state = document.createElement('span');
    label.textContent = name;
    state.textContent = status;
    if (done) state.classList.add('ok');
    row.append(label, state);
    byId('steps').append(row);
  }

  function draw() {
    const times = ['07:59', '08:00', '08:01'];
    byId('raceTitle').textContent = 'Próbarajt · ' + times[step];
    byId('steps').replaceChildren();
    selection().forEach(({ name, chosen }, index) => {
      const title = name + ' · ' + chosen.map(option => option.value).join(', ');
      const done = step === 2 || (step === 1 && index !== 0);
      const status = done ? 'Felvéve' : step === 0 ? 'Sorban' : 'Betelt, vár';
      addRow(title, status, done);
    });
    addRow('Testnevelés', 'Már felvetted, kimarad', true);
    byId('explain').textContent = scenes[step].text;
    byId('next').textContent = scenes[step].next;
  }

  byId('run').addEventListener('click', () => {
    step = 0;
    draw();
    race.showModal();
    globalThis.KRMeasureUI?.hit('web_demo');
  });
  byId('next').addEventListener('click', () => {
    if (step === scenes.length - 1) return race.close();
    step++;
    draw();
  });
  for (const button of document.querySelectorAll('dialog .close')) {
    button.addEventListener('click', () => button.closest('dialog').close());
  }
  reset();
})();
