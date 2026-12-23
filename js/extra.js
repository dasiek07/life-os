'use strict';
/* ==========================================================================
   EXTRAS — quick bar (Ctrl+K), guided tour, start animation, written guide
   ========================================================================== */
const GUIDE = [
  ['Today', ['The ring is your 24 hours. The outer band is your plan, the thin inner band is what you really focused on.', 'Add a block with <b>14:00–15:30 Gym</b>. End it with <b>daily</b>, <b>weekdays</b> or <b>weekly</b> to repeat it.', 'Drag a task from the left onto the ring to give it a time.', 'Click any block, task or deadline to change it.']],
  ['Tasks', ['Type naturally: <b>lab report fri 14:00 !1 #physics</b>. !1 is high priority, # is a tag.', '<b>every day</b>, <b>every mon</b> or <b>every month</b> makes it come back after you finish it.', 'Switch to <b>Board</b> and drag cards between days, priorities or tags.', 'Point at a task for quick buttons: focus on it, or move it.']],
  ['Focus', ['Pick a type of work and press <b>Start</b>. Start and end times are saved for you.', 'Doing something else? Click its type. The last block is saved and the next one starts.', 'Forgot to track? Drag along the timeline, or fill a gap in the list.', '<b>Week</b> shows seven days side by side. Copy gives you the week as text.', 'Click a block to change its type, times or note.']],
  ['Journal', ['Pick a moon for your mood, write one sentence, tag the day.', 'Click any day in the year to open it in the Vault.', 'Search your lines, or press ↻ for another question.']],
  ['Vault', ['Every star is a day. Brighter means more happened.', 'Choose what the stars show in the top right of the galaxy.', 'Search looks through everything you ever wrote.']],
  ['Money', ['Add an expense in two steps: amount, category. Known notes pick the category for you.', 'Open a transaction and press <b>Repeat every month</b> for rent or subscriptions.', 'Tap the balance to match it with your bank.']],
  ['Goals & Body', ['Both are hidden at first. Turn them on in Settings, Tabs.', 'Goals move forward with milestones, habits with a weekly target.']],
  ['Keyboard', ['<b>Ctrl K</b> quick bar: add, jump, start, search', '<b>1–8</b> switch tabs, <b>N</b> new item, <b>Esc</b> close', '<b>← →</b> day before and after', '<b>Space</b> start or pause on Focus']],
];

/* ---------- quick bar ---------- */
let qb = null;
function qbItems(q) {
  const o = [], s = q.trim(), l = s.toLowerCase();
  const it = (k, t, sub, run) => o.push({ k, t, sub, run });
  const tabs = [...visTabs(), ['settings', 'Settings']].filter(t => !l || t[1].toLowerCase().startsWith(l));
  if (s) {
    const p = parseTask(s), mny = s.match(/^(\d+(?:[.,]\d{1,2})?)\s+(.+)$/);
    if (mny) it('Expense', `${mny[1]} ${cur()} · ${mny[2]}`, catFor(mny[2]), () => { add('tx', { date: today(), amt: Math.round(parseFloat(mny[1].replace(',', '.')) * 100) / 100, kind: 'out', cat: catFor(mny[2]), note: mny[2] }); toast('Expense added'); });
    if (l.length < 2 || !tabs.length) { /* words first */ } else tabs.forEach(t => it('Go to', t[1], '', () => { go(t[0]); return false; }));
    if (p.title) {
      it('New task', p.title, [p.due ? relDay(p.due) : 'no date', p.s, p.rep ? REPT[p.rep] : '', p.tag && '#' + p.tag, p.pri && PRI[p.pri]].filter(Boolean).join(' · '), () => { newTask(p); toast('Task added'); });
      it('Start now', s, 'focus · ' + typeOf(typeFor(s) || T.cat || (ftypes()[0] || {}).id).n, () => { if (active()) tmFinish(Date.now(), true); T.label = s; T.taskId = ''; T.cat = typeFor(s) || T.cat; tmStart(); toast('Started'); });
    }
    openTasks().filter(t => t.title.toLowerCase().includes(l)).slice(0, 4).forEach(t => it('Open', t.title, t.due ? relDay(t.due) : 'no date', () => { openDrawer('task', t.id); return false; }));
    if (l.length > 1 && isVis('vault')) it('Search', `“${s}” in everything`, 'vault', () => { L.vMode = 'search'; L.vq = s; saveL(); go('vault'); return false; });
  } else {
    it(T.run ? 'Pause' : 'Start', T.run ? typeOf(T.cat).n : 'Focus', '', () => { tmToggle(); });
    tabs.forEach(t => it('Go to', t[1], '', () => { go(t[0]); return false; }));
  }
  return o.slice(0, 9);
}
function qbPaint() {
  const l = qb.items = qbItems($('#qbIn').value); qb.i = clamp(qb.i, 0, Math.max(0, l.length - 1));
  $('#qbList').innerHTML = l.map((x, i) => `<button class="qi ${i === qb.i ? 'on' : ''}" data-i="${i}"><small>${x.k}</small><b>${esc(x.t)}</b><span>${esc(x.sub || '')}</span></button>`).join('');
}
function qbOpen() {
  if (qb) return; hideTip(); const e = $('#qb'); qb = { i: 0, items: [], from: document.activeElement };
  e.innerHTML = '<div class="qbox"><input id="qbIn" placeholder="Add a task, “12.50 lunch”, jump to a tab, search…" autocomplete="off" aria-label="Quick bar"><div id="qbList"></div><p>↑ ↓ choose · Enter do it · Esc close</p></div>';
  e.classList.add('on'); $('#qbIn').focus(); qbPaint();
}
function qbClose() { if (!qb) return; qb = null; $('#qb').classList.remove('on'); if (document.activeElement) document.activeElement.blur(); }
function qbRun(i) { const x = qb && qb.items[i]; if (!x) return; qbClose(); if (x.run() !== false) render(false); }
ACT['qb-open'] = () => { qbOpen(); return false; };
$('#qb').addEventListener('input', () => { qb.i = 0; qbPaint(); });
$('#qb').addEventListener('click', e => { const b = e.target.closest('.qi'); if (b) qbRun(+b.dataset.i); else if (!e.target.closest('.qbox')) qbClose(); });
$('#qb').addEventListener('keydown', e => {
  e.stopPropagation(); if (!qb) return;
  if (e.key === 'Escape') qbClose();
  else if (e.key === 'Enter') { e.preventDefault(); qbRun(qb.i); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = qb.items.length || 1; qb.i = (qb.i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; qbPaint(); }
});

/* ---------- guided tour ---------- */
const TOUR = [
  ['today', '.h-orbit', 'Your day', 'The ring is 24 hours. Outer band: your plan. Inner band: what you really focused on. Add a block below, like “14:00–15:30 Gym”.'],
  ['today', '.h-tasks', 'Tasks for today', 'Type “lab report fri 14:00 !1” and the date, time and priority are understood. Drag a task onto the ring to plan it.'],
  ['tasks', '.tmain', 'All your tasks', 'Sorted by when they are due. Switch to Board to drag them between days, or group them by priority or tag.'],
  ['focus', '.f-timer', 'What are you doing now?', 'Pick a type of work, press Start. When you change to something else, click its type and the last block is saved.'],
  ['focus', '.f-main', 'From when to when', 'Every block lands on this line with its start and end. Drag on an empty part to add something you forgot. Week shows all seven days.'],
  ['money', '.m-add', 'Money', 'An amount, a category, done. Open a transaction to make it repeat every month.'],
  ['journal', '.j-today', 'One line a day', 'Pick a moon for your mood and write one honest sentence.'],
  ['vault', '.v-galaxy', 'Your galaxy', 'Every star is a day you lived. Click one to see everything that happened.'],
  [null, '#qkBtn', 'Quick bar', 'Press Ctrl K anywhere to add a task, log an expense, jump to a tab or search.'],
  [null, '.gear', 'Make it yours', 'Tabs, colours, background, types of work and more are in Settings. This tour lives there too.'],
];
let tour = null;
ACT.tour = () => { tour = { i: 0, l: TOUR.filter(s => !s[0] || isVis(s[0])), back: route }; tourShow(); return false; };
function tourShow() {
  const s = tour.l[tour.i], box = $('#tour');
  if (s[0] && route !== s[0]) go(s[0]);
  setTimeout(() => {
    if (!tour) return;
    const el = $(s[1]); if (!el) { tourGo(1); return; }
    const r = el.getBoundingClientRect(), p = 8, last = tour.i === tour.l.length - 1;
    if (!box.firstChild) box.innerHTML = '<div class="hole"></div><div class="tcard" role="dialog"></div>';
    box.classList.add('on');
    Object.assign($('.hole', box).style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    const c = $('.tcard', box);
    c.innerHTML = `<small>${tour.i + 1} of ${tour.l.length}</small><h3>${s[2]}</h3><p>${s[3]}</p><div><button class="btn ghost" data-act="tour-end">Skip</button>${tour.i ? '<button class="btn" data-act="tour-go" data-v="-1">Back</button>' : ''}<button class="btn primary" data-act="tour-go" data-v="1">${last ? 'Finish' : 'Next'}</button></div>`;
    const w = 340, h = c.offsetHeight, right = r.right + p + 16 + w < innerWidth, left = r.left - p - 16 - w > 0;
    const x = right ? r.right + p + 16 : left ? r.left - p - 16 - w : clamp(r.left + r.width / 2 - w / 2, 16, innerWidth - w - 16);
    const y = right || left ? clamp(r.top + r.height / 2 - h / 2, 16, innerHeight - h - 16) : r.bottom + p + 16 + h < innerHeight ? r.bottom + p + 16 : Math.max(16, r.bottom - h - 24);
    c.style.left = x + 'px'; c.style.top = y + 'px';
    $('.primary', c).focus({ preventScroll: true });
  }, 60);
}
function tourGo(d) { if (!tour) return; tour.i += d; if (tour.i >= tour.l.length || tour.i < 0) tourEnd(); else tourShow(); }
function tourEnd() { if (!tour) return; const b = tour.back; tour = null; $('#tour').classList.remove('on'); go(b); }
ACT['tour-go'] = el => { tourGo(+el.dataset.v); return false; };
ACT['tour-end'] = () => { tourEnd(); return false; };
addEventListener('resize', () => { if (tour) tourShow(); });

/* ---------- start animation: an orbit draws itself, a dot goes round, the app opens ---------- */
function introPlay() {
  const e = $('#intro'); if (!e) return;
  e.classList.remove('out', 'off'); e.classList.add('go');
  document.body.classList.add('booting');
  let done = false;
  const end = () => { if (done) return; done = true; e.classList.add('out'); document.body.classList.remove('booting'); document.body.classList.add('booted'); setTimeout(() => { e.classList.add('off'); e.classList.remove('go', 'out'); document.body.classList.remove('booted'); }, 750); };
  setTimeout(end, 1750);
  e.onclick = end; addEventListener('keydown', end, { once: true });
}
ACT['intro-play'] = () => { introPlay(); return false; };
