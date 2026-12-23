'use strict';
/* ==========================================================================
   EXTRAS — quick bar (Ctrl+K), guided tour, start animation, written guide
   ========================================================================== */
const GUIDE = [
  ['Today', ['The ring is your 24 hours. The outer band is your plan, the thin inner band is what you really focused on.', 'Add a block with <b>14:00–15:30 Gym</b>. End it with <b>daily</b>, <b>weekdays</b> or <b>weekly</b> to repeat it.', 'Drag a task from the left onto the ring to give it a time.', 'Click any block, task or deadline to change it.']],
  ['Tasks', ['Type naturally: <b>lab report fri 14:00 !1 #physics</b>. !1 is high priority, # is a tag.', '<b>every day</b>, <b>every mon</b> or <b>every month</b> makes it come back after you finish it.', 'Every planet is a day. The bigger it is, the more there is to do. Click one to open it.', 'Drag a task onto a planet to move it to that day.', 'Click a task to see its steps, notes and dates on the right. <b>↑ ↓</b> moves through the list.']],
  ['Focus', ['Tap a type of work and it starts. Tap it again to pause.', 'Doing something else now? Tap that. The last block is saved with its times and the next one starts.', 'Forgot to track? Type <b>9-10:30 study integrals</b> or <b>45m coding</b>, drag around the ring, or fill a gap in the log.', '<b>Week</b> shows seven days side by side. Copy gives you the week as text.', 'Click a block to change its type, times or note.']],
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
  ['tasks', '.tkr', 'Your week as planets', 'Bigger means more to do. Click a day to open it, or drag a task onto it to move it there.'],
  ['tasks', '.tkd', 'Everything about one task', 'Click a task and its date, steps and notes are right here. Nothing opens on top of your list.'],
  ['focus', '.fx-l', 'One tap to track', 'Tap what you are doing and it starts. Tap something else and the last block is saved for you.'],
  ['focus', '.fx-c', 'From when to when', 'The thick ring is what you did, the thin one is your plan. Drag around it to add something you forgot.'],
  ['focus', '.fx-r', 'The log', 'Every block with its start and end. Type “9-10:30 study integrals” to add one by hand.'],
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

/* ---------- start animation ----------
   You fly in through the stars, slow down, a ring of light draws itself, then it
   flies into place as the ring of the page and the cards settle around it. */
let introOn = false;
function introPlay() {
  const e = $('#intro'); if (!e || introOn) return; introOn = true;
  const B = document.body, ring = $('.i-ring', e), word = $('.i-word', e), A = [], ez = 'cubic-bezier(.16,1,.3,1)';
  const an = (el, kf, o) => { if (!el) return null; const x = el.animate(kf, { fill: 'both', easing: ez, ...o }); A.push(x); return x; };
  e.className = 'intro go'; B.classList.add('booting');
  BG.warp(2.2, 2100);
  an($('.i-core', e), [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .35 }, { transform: 'scale(7)', opacity: 0 }], { duration: 900, delay: 60, easing: 'ease-out' });
  an($('.i-a', e), [{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 1050, delay: 260, easing: 'cubic-bezier(.6,0,.15,1)' });
  an($('.i-b', e), [{ strokeDashoffset: -1, opacity: 0 }, { opacity: .55, offset: .1 }, { strokeDashoffset: 0, opacity: .55 }], { duration: 950, delay: 420, easing: 'cubic-bezier(.6,0,.15,1)' });
  an($('.i-sat', e), [{ transform: 'rotate(0deg)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'rotate(360deg)', opacity: 1 }], { duration: 1050, delay: 260, easing: 'cubic-bezier(.6,0,.15,1)' });
  an(ring, [{ transform: 'rotate(-50deg) scale(.7)' }, { transform: 'none' }], { duration: 1300, delay: 200 });
  $$('span', word).forEach((s, i) => an(s, [{ opacity: 0, transform: `translateX(${(i - 3) * 16}px)` }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 520 + Math.abs(i - 3) * 45 }));
  let step = 0; const timers = [];
  const land = () => {
    if (step) return; step = 1; timers.forEach(clearTimeout);
    B.classList.remove('booting');
    const dial = $('#view .dial'), r0 = ring.getBoundingClientRect(), cx = innerWidth / 2, cy = innerHeight / 2;
    let to = 'scale(5)';
    if (dial && r0.width) { const d = dial.getBoundingClientRect(), z = Math.min(d.width, d.height); to = `translate(${d.left + d.width / 2 - (r0.left + r0.width / 2)}px,${d.top + d.height / 2 - (r0.top + r0.height / 2)}px) scale(${z * .77 / (r0.width * .7)})`; }
    an(ring, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: to, opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.5,0,.1,1)' });
    an(word, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: 320, easing: 'ease-in' });
    // the page gathers itself from the middle outwards
    [...$$('.top > *, .bar > *'), ...$$('#view .card')].forEach(c => {
      const r = c.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, dist = Math.hypot(dx, dy), k = 46 / Math.max(1, dist);
      an(c, [{ opacity: 0, transform: `translate(${dx * k}px,${dy * k}px) scale(.965)` }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 260 + dist * .28, fill: 'backwards' });
    });
    setTimeout(() => { e.className = 'intro off'; A.forEach(x => x.cancel()); introOn = false; removeEventListener('keydown', land); }, 1450);
  };
  timers.push(setTimeout(land, 1480));
  e.onclick = land; addEventListener('keydown', land);
}
ACT['intro-play'] = () => { introPlay(); return false; };
