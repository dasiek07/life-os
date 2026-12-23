'use strict';
/* ==========================================================================
   TODAY — the orbit of your day (plan + timed tasks + real focus sessions),
   deadlines, and the home screen that ties every module together.
   plan: { n, s, e, date, rep: once|daily|weekdays|weekly, skip[] }
   dl:   { n, d, notes, done, doneAt }
   ========================================================================== */
function planFor(k) {
  const wd = parseKey(k).getDay();
  return all('plan').filter(p => {
    if ((p.skip || []).includes(k)) return false;
    const from = p.date || '0000-00-00';
    if (p.rep === 'daily') return k >= from;
    if (p.rep === 'weekdays') return k >= from && wd > 0 && wd < 6;
    if (p.rep === 'weekly') return k >= from && parseKey(from).getDay() === wd;
    return p.date === k;
  });
}
const blockEnd = (s, e) => { const a = toMin(s); let b = e ? toMin(e) : a + 30; if (b <= a) b = Math.min(a + 30, 1439); return b; };
function blocksFor(k) {
  const b = planFor(k).map(p => ({ id: p.id, kind: 'plan', n: p.n, s: p.s, e: p.e, a: toMin(p.s), b: blockEnd(p.s, p.e), rep: p.rep }));
  all('task').filter(t => t.due === k && t.s).forEach(t => b.push({ id: t.id, kind: 'task', n: t.title, s: t.s, e: t.e || fromMin(blockEnd(t.s, t.e)), a: toMin(t.s), b: blockEnd(t.s, t.e), done: t.done }));
  return b.sort((x, y) => x.a - y.a || x.b - y.b);
}
const REP = { once: 'Once', daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' };
function parsePlan(v) {
  const m = v.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?)?\s+(.+)$/i);
  if (!m) return 'Start with a time, e.g. 14:00–15:30 Gym';
  const h1 = +m[1], m1 = +(m[2] || 0);
  if (h1 > 23 || m1 > 59) return 'That start time does not exist';
  let e;
  if (m[3] != null) { const h2 = +m[3], m2 = +(m[4] || 0); if (h2 > 23 || m2 > 59) return 'That end time does not exist'; e = pad(h2) + ':' + pad(m2); }
  else e = fromMin(Math.min(h1 * 60 + m1 + 60, 1439));
  let n = m[5].trim(), rep = 'once';
  n = n.replace(/\s+(daily|every\s*day|weekdays|every\s*weekday|weekly|every\s*week)$/i, (x, r) => {
    r = r.toLowerCase().replace(/\s+/g, '');
    rep = r === 'daily' || r === 'everyday' ? 'daily' : r.startsWith('weekday') || r === 'everyweekday' ? 'weekdays' : 'weekly';
    return '';
  }).trim();
  if (!n) return 'Name the block, e.g. 14:00–15:30 Gym';
  return { s: pad(h1) + ':' + pad(m1), e, n, rep };
}
ACT['plan-copy'] = () => { const k = today(), l = planFor(addDays(k, -7)).filter(p => p.rep === 'once'); l.forEach(p => add('plan', { n: p.n, s: p.s, e: p.e, rep: 'once', date: k, skip: [] })); toast(plural(l.length, 'block') + ' copied'); };
FORM['plan-add'] = f => {
  const i = f.querySelector('input'), p = parsePlan(i.value.trim());
  if (typeof p === 'string') { if (i.value.trim()) toast(p); return false; }
  add('plan', { ...p, date: today(), skip: [] });
  i.value = '';
  if (p.rep !== 'once') toast(`Added · ${REP[p.rep].toLowerCase()}`);
};
ACT['block-open'] = el => el.dataset.kind === 'task' ? openDrawer('task', el.dataset.id) : openDrawer('plan', el.dataset.id, today());
INPUT['plan-name'] = el => later('pn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
CHANGE['plan-f'] = el => {
  const p = R(el.dataset.id); if (!p || !el.value) return false;
  const f = { [el.dataset.f]: el.value };
  if (el.dataset.f === 'rep' && el.value !== 'once' && drawer && drawer.k && drawer.k < p.date) f.date = drawer.k;
  upd(p.id, f);
};
ACT['plan-skip'] = el => { const p = R(el.dataset.id); if (!p) return false; upd(p.id, { skip: [...(p.skip || []), el.dataset.k] }); closeDrawer(); toast('Skipped for this day'); return false; };
ACT['plan-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Block removed', () => { restore(r); render(false); }); return false; };
DRAWERS.plan = (id, k) => {
  const p = R(id); if (!p) return null;
  return drHead('Plan block', p.rep && p.rep !== 'once' ? `${REP[p.rep]} since ${fmtDate(p.date)}` : fmtDate(p.date)) + `
  <label class="fl">Name<input id="dPlan" data-in="plan-name" data-id="${p.id}" value="${esc(p.n)}" autocomplete="off"></label>
  <div class="frow">
    <label class="fl sm">Start<input type="time" data-ch="plan-f" data-f="s" data-id="${p.id}" value="${p.s}"></label>
    <label class="fl sm">End<input type="time" data-ch="plan-f" data-f="e" data-id="${p.id}" value="${p.e || ''}"></label>
    <label class="fl">Repeat<select data-ch="plan-f" data-f="rep" data-id="${p.id}">${Object.keys(REP).map(r => `<option value="${r}" ${(p.rep || 'once') === r ? 'selected' : ''}>${REP[r]}</option>`).join('')}</select></label>
  </div>
  <div class="dr-foot">
    ${p.rep && p.rep !== 'once' && k ? `<button class="btn" data-act="plan-skip" data-id="${p.id}" data-k="${k}">Skip ${k === today() ? 'today' : fmtDate(k)}</button>` : ''}
    <button class="btn danger" data-act="plan-del" data-id="${p.id}">${p.rep && p.rep !== 'once' ? 'Delete all repeats' : 'Delete'}</button>
  </div>`;
};

/* ---------- orbit dial ---------- */
const C0 = 200, ang = m => m / 1440 * Math.PI * 2 - Math.PI / 2, pt = (r, a) => [C0 + Math.cos(a) * r, C0 + Math.sin(a) * r];
function arc(r, m1, m2) {
  if (m2 - m1 >= 1439) m2 = m1 + 1439;
  const a1 = ang(m1), a2 = ang(m2), [x1, y1] = pt(r, a1), [x2, y2] = pt(r, a2), large = (m2 - m1) > 720 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}
let hoverEv = null;
// where on the ring is the pointer? (quarter hours)
function dialMin(el, e) { const r = el.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2; return Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 96) % 96 * 15; }
function dialSVG(k) {
  const nm = nowMin(), isToday = k === today(), blocks = blocksFor(k), R1 = 154;
  let s = '';
  for (let h = 0; h < 24; h++) {
    const a = ang(h * 60), major = h % 6 === 0, [x1, y1] = pt(major ? 182 : 188, a), [x2, y2] = pt(196, a);
    s += `<line class="tick ${major ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    if (major) { const [lx, ly] = pt(172, a); s += `<text class="hl" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${pad(h)}</text>`; }
  }
  s += `<circle class="track" cx="200" cy="200" r="${R1}" stroke-width="14"/>`;
  blocks.forEach(e => {
    const st = !isToday ? (k < today() ? 'past' : 'future') : nm >= e.b ? 'past' : nm >= e.a ? 'now' : 'future';
    s += `<path class="ev ${st} ${e.kind === 'task' ? 'tk' : ''} ${hoverEv === e.id ? 'hi' : ''}" data-ev="${e.id}" data-kind="${e.kind}" data-act="block-open" data-id="${e.id}" d="${arc(R1, e.a, Math.max(e.b, e.a + 8))}" stroke-width="14"><title>${esc(e.s + '–' + e.e + ' ' + e.n)}</title></path>`;
  });
  // what really happened: focus sessions on the inner ring
  s += `<circle class="track" cx="200" cy="200" r="136" stroke-width="6"/>`;
  sessOn(k).forEach(x => {
    const ty = typeOf(x.cat);
    segsOf(x).forEach(g => { const [m1, m2] = span(g, k); s += `<path class="fs" style="stroke:${ty.c}" data-act="sess-open" data-id="${x.id}" data-s="${g[0]}" d="${arc(136, m1, Math.min(1439, Math.max(m1 + 4, m2)))}" stroke-width="6"><title>${esc(`${hm(x.start)}–${hm(endOf(x))} ${ty.n}${x.label ? ' · ' + x.label : ''}`)}</title></path>`; });
  });
  if (isToday) liveSegs().filter(g => keyOf(g[0]) === k).forEach(g => { const [m1, m2] = span(g, k); s += `<path class="fs live" d="${arc(136, m1, Math.max(m1 + 3, m2))}" stroke-width="6"/>`; });
  s += `<circle class="track" cx="200" cy="200" r="124" stroke-width="2"/>`;
  if (isToday && nm > 1) s += `<path class="prog" d="${arc(124, 0, nm)}" stroke-width="2"/>`;
  if (isToday) {
    const an = ang(nm), [hx1, hy1] = pt(124, an), [hx2, hy2] = pt(198, an), [dx, dy] = pt(R1, an);
    s += `<line class="hand" x1="${hx1.toFixed(1)}" y1="${hy1.toFixed(1)}" x2="${hx2.toFixed(1)}" y2="${hy2.toFixed(1)}"/>`;
    s += `<circle class="nowdot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="5"/>`;
  }
  return s;
}
// the moving parts are separate layers, so the ring itself is never repainted
const dialOrbits = (k, r = 154) => { const [x, y] = pt(r, ang(nowMin())); return `<i class="oring o1"></i><i class="oring o2"></i><i class="osat s1" data-v="-3" data-h="1"></i><i class="osat s2" data-v="6" data-h="1"></i>${k === today() ? `<i class="ohalo" data-h="${nowMin()}${r}" style="--x:${((x - 200) / 4).toFixed(2)};--y:${((y - 200) / 4).toFixed(2)}"></i>` : ''}`; };
function centerText(k) {
  const nm = nowMin(), blocks = blocksFor(k), hov = hoverEv && blocks.find(b => b.id === hoverEv);
  if (hov) return [`${hov.s} – ${hov.e}`, hov.n];
  if (k !== today()) return ['', blocks.length ? plural(blocks.length, 'block') : 'Nothing planned'];
  const now = blocks.find(e => nm >= e.a && nm < e.b && !e.done), next = blocks.find(e => e.a > nm);
  if (now) return [`Now · ${dur(now.b - nm)} left`, now.n];
  if (next) return [`Next · in ${dur(next.a - nm)}`, next.n];
  return ['Day complete', blocks.length ? 'Nothing else planned' : 'Plan your day below'];
}
function paintCenter() {
  const l = $('#dcLabel'), s = $('#dcSub'); if (!l) return;
  const [a, b] = centerText(today()); l.textContent = a; s.textContent = b;
}
function setHover(id) {
  if (hoverEv === id) return; hoverEv = id;
  $$('#dial .ev').forEach(p => p.classList.toggle('hi', p.dataset.ev === id));
  $$('#planList .blk').forEach(c => c.classList.toggle('hi', c.dataset.ev === id));
  paintCenter();
}
function orbitCard() {
  const k = today(), n = new Date(), blocks = blocksFor(k), nm = nowMin();
  const left = blocks.filter(e => e.b > nm && !e.done).length, [lab, sub] = centerText(k);
  const focusMin = sessOn(k).reduce((a, x) => a + x.min, 0);
  const list = blocks.map(e => {
    const st = nm >= e.b || e.done ? 'past' : nm >= e.a ? 'now' : '';
    return `<button class="blk ${st} ${e.kind === 'task' ? 'tk' : ''}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}"><b>${e.s}–${e.e}${e.rep && e.rep !== 'once' ? ' <i title="Repeats">↻</i>' : ''}${e.kind === 'task' ? ` <i>${e.done ? '✓ task' : 'task'}</i>` : ''}</b><span>${esc(e.n)}</span></button>`;
  }).join('') || `<div class="empty">No plan yet. Add the first block below${planFor(addDays(k, -7)).some(p => p.date === addDays(k, -7)) ? ' or' : '.'}</div>${planFor(addDays(k, -7)).some(p => p.date === addDays(k, -7) && p.rep === 'once') ? '<button class="btn" data-act="plan-copy">Copy the same day last week</button>' : ''}`;
  return `<section class="card h-orbit">
    <div class="ch"><h2>Your day</h2><span class="meta">${left ? plural(left, 'block') + ' left' : 'nothing left'} · ${dur(focusMin)} focused</span></div>
    <div class="orbit-body">
      <div class="dial-wrap" data-drop="task-dial">${dialOrbits(k)}<svg class="dial" id="dial" viewBox="0 0 400 400">${dialSVG(k)}</svg>
        <div class="dial-center"><div class="dc-time" id="dcTime">${pad(n.getHours())}:${pad(n.getMinutes())}</div><div class="dc-label" id="dcLabel">${esc(lab)}</div><div class="dc-sub" id="dcSub">${esc(sub)}</div></div>
      </div>
      <div class="plan-list" id="planList" data-scroll="plan">${list}</div>
    </div>
    <div class="legend"><span><i class="lg-plan"></i>Plan</span><span><i class="lg-task"></i>Timed task</span><span><i class="lg-focus"></i>Focus done</span></div>
    <form class="adder" data-form="plan-add"><input id="inPlan" placeholder="Add a block… e.g. 14:00–15:30 Gym · add “daily” or “weekdays” to repeat" autocomplete="off"><button class="plus" aria-label="Add block">+</button></form>
  </section>`;
}

/* ---------- deadlines ---------- */
const openDl = () => all('dl').filter(d => !d.done).sort((a, b) => a.d.localeCompare(b.d));
function dlRow(d) {
  const x = diffDays(d.d), pd = parseKey(d.d);
  const cls = x < 0 ? 'past' : x === 0 ? 'today' : x <= 3 ? 'soon' : '';
  const big = x === 0 ? 'TODAY' : String(Math.abs(x)), small = x === 0 ? '' : x < 0 ? (Math.abs(x) === 1 ? 'day late' : 'days late') : (x === 1 ? 'day' : 'days');
  const c0 = keyOf(d.created || Date.now()), span = Math.max(1, diffDays(d.d, c0)), gone = clamp(diffDays(today(), c0) / span, 0, 1);
  return `<div class="row dl ${cls}" data-act="dl-open" data-id="${d.id}">
    <div class="cd"><b>${big}</b><small>${small}</small></div>
    <span class="t">${esc(d.n)}<small>${DAYS[pd.getDay()]}, ${MON3[pd.getMonth()]} ${pd.getDate()}</small><i class="tbar"><i style="width:${gone * 100}%"></i></i></span>
    <button class="chk" data-act="dl-done" data-id="${d.id}" title="Mark as done" aria-label="Mark as done"></button>
  </div>`;
}
function deadlinesCard() {
  const L2 = openDl(), wk = addDays(today(), 7);
  const soon = L2.filter(d => d.d <= wk), later2 = L2.filter(d => d.d > wk);
  const body = (soon.length ? `<div class="gl">This week</div>${soon.map(dlRow).join('')}` : '') + (later2.length ? `<div class="gl">Later</div>${later2.map(dlRow).join('')}` : '') || empty('No deadlines. Add one below.');
  return `<section class="card h-dl">
    <div class="ch"><h2>Deadlines</h2><span class="meta">${soon.length} this week</span></div>
    <div class="list" data-scroll="dl">${body}</div>
    <form class="adder" data-form="dl-add"><input id="inDl" placeholder="What is due?" autocomplete="off"><input id="inDlDate" type="date" aria-label="Due date" value="${L.dlDate || addDays(today(), 7)}" data-ch="dl-date"><button class="plus" aria-label="Add deadline">+</button></form>
  </section>`;
}
CHANGE['dl-date'] = el => { L.dlDate = el.value; saveL(); return false; };
FORM['dl-add'] = f => {
  const n = f.querySelector('#inDl').value.trim(), d = f.querySelector('#inDlDate').value;
  if (!n) { toast('Name the deadline first'); return false; }
  if (!d) { toast('Pick a date'); return false; }
  add('dl', { n, d, notes: '', done: false, doneAt: 0 });
  L.dlDate = ''; saveL();
};
ACT['dl-open'] = el => openDrawer('dl', el.dataset.id);
ACT['dl-done'] = el => {
  const d = R(el.dataset.id); if (!d) return false;
  const before = { ...d };
  upd(d.id, { done: !d.done, doneAt: d.done ? 0 : Date.now() });
  if (!d.done) toast(`“${d.n}” done`, () => { restore(before); render(false); });
};
ACT['dl-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Deadline deleted', () => { restore(r); render(false); }); return false; };
INPUT['dl-name'] = el => later('dn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
INPUT['dl-notes'] = el => later('dnn' + el.dataset.id, () => upd(el.dataset.id, { notes: el.value }));
CHANGE['dl-d'] = el => { if (el.value) upd(el.dataset.id, { d: el.value }); };
ACT['dl-prep'] = el => {
  const d = R(el.dataset.id); if (!d) return false;
  add('task', { title: 'Prepare: ' + d.n, notes: '', pri: 1, due: today(), s: '', e: '', tag: '', subs: [], done: false, doneAt: 0 });
  toast('Prep task added for today');
};
DRAWERS.dl = id => {
  const d = R(id); if (!d) return null;
  const x = diffDays(d.d);
  return drHead('Deadline', d.done ? `Done ${fmtDate(keyOf(d.doneAt))}` : x < 0 ? `${plural(-x, 'day')} late` : x === 0 ? 'Due today' : `In ${plural(x, 'day')}`) + `
  <label class="fl">What<input id="dDl" data-in="dl-name" data-id="${d.id}" value="${esc(d.n)}" autocomplete="off"></label>
  <label class="fl">Due date<input type="date" data-ch="dl-d" data-id="${d.id}" value="${d.d}"></label>
  <label class="fl">Notes<textarea data-in="dl-notes" data-id="${d.id}" rows="4" placeholder="Requirements, links, room…">${esc(d.notes || '')}</textarea></label>
  <div class="dr-foot">
    <button class="btn primary" data-act="dl-done" data-id="${d.id}">${d.done ? 'Reopen' : 'Mark as done'}</button>
    ${d.done ? '' : `<button class="btn" data-act="dl-prep" data-id="${d.id}">Add a prep task today</button>`}
    <button class="btn danger" data-act="dl-del" data-id="${d.id}">Delete</button>
  </div>`;
};

/* ---------- header tiles ---------- */
function summaryTiles() {
  const k = today(), nm = nowMin(), blocks = blocksFor(k);
  const now = blocks.find(e => nm >= e.a && nm < e.b && !e.done), next = blocks.find(e => e.a > nm);
  const soon = openDl().filter(d => diffDays(d.d) <= 3).length;
  const open = tasksDueToday().length;
  const cut = s => s.length > 24 ? s.slice(0, 23) + '…' : s;
  const hs = habits(), all4 = {
    habits: () => ({ go: 'goals', l: 'Habits today', b: `${hs.filter(h => h.days && h.days[k]).length} of ${hs.length}` }),
    water: () => ({ go: 'body', l: 'Water', b: num(DAY(k).water || 0) + ' ml' }),
    money: () => ({ go: 'money', l: 'Balance', b: dec(balance(), 0) + ' ' + cur() }),
    streak: () => ({ go: 'journal', l: 'Journal streak', b: plural(checkStreak(), 'day') }),
    live: () => ({ go: 'focus', l: 'Working on', b: cut(T.label || typeOf(T.cat).n) }),
  }, base = [
    { go: 'tasks', l: 'Tasks today', b: String(open), hot: tasksDueToday().some(isLate) },
    { go: 'focus', l: 'Focus today', b: dur(sessOn(k).reduce((a, x) => a + x.min, 0)) },
    { go: 'today', l: now ? 'Happening now' : 'Next up', b: now ? cut(now.n) : next ? `${next.s} · ${cut(next.n)}` : 'Day is clear' },
    { go: 'today', l: 'Due in 3 days', b: String(soon), hot: soon > 0 },
  ], ids = ['tasks', 'focus', 'next', 'due'];
  const on = SET().tiles, out = on.map(t => ids.includes(t) ? base[ids.indexOf(t)] : all4[t] ? all4[t]() : null).filter(Boolean);
  if (T.run && !T.brk) out.unshift(all4.live());
  return out;
}

/* ---------- home ---------- */
VIEWS.today = {
  html() {
    const h = SET().home, r = (h.includes('dl') ? deadlinesCard() : '') + (h.includes('focus') ? focusCard() : '');
    return `<div class="home ${h.includes('tasks') ? '' : 'no-t'} ${r ? '' : 'no-r'} ${h.includes('dl') && h.includes('focus') ? '' : 'one-r'}">
      ${h.includes('tasks') ? tasksCard() : ''}
      ${orbitCard()}
      ${r ? `<div class="col-right">${r}</div>` : ''}
    </div>`;
  },
  mount(v) {
    ['#dial', '#planList'].forEach(sel => {
      const el = $(sel, v); if (!el || el._on) return; el._on = 1;
      el.addEventListener('pointerover', e => { const t = e.target.closest('[data-ev]'); setHover(t ? t.dataset.ev : null); });
      el.addEventListener('pointerleave', () => setHover(null));
    });
  }
};
