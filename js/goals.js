'use strict';
/* ==========================================================================
   GOALS + HABITS
   goal:  { n, cat, from, due, why, by(ms|time|num|hand), p(0-100 by hand), cur, tot, unit,
            ms[{id,t,d,at,due}], done, doneAt }
   habit: { n, target(1-7 per week), wd[0-6, chosen weekdays, or none], days{ 'YYYY-MM-DD': at(ms) }, order, ci(colour) }
   ========================================================================== */
const GCATS = ['Study', 'Health', 'Skills', 'Career', 'Money', 'Personal', 'Projects'];
// what the percentage follows: steps, the time between two dates, a number, or your own hand
const goalBy = g => g.by || ((g.ms || []).length ? 'ms' : g.from && g.due ? 'time' : 'hand');
const goalFrom = g => g.from || keyOf(g.created || Date.now());
// share of the time between two days that is over; the last day counts whole
const timeP = (a, b, now = Date.now()) => { const x = +parseKey(a).setHours(0, 0, 0, 0), y = +parseKey(addDays(b, 1)).setHours(0, 0, 0, 0); return y > x ? clamp((now - x) / (y - x) * 100, 0, 100) : 100; };
const goalP = g => { const ms = g.ms || [], by = goalBy(g); return by === 'time' ? g.due ? Math.floor(timeP(goalFrom(g), g.due)) : 0 : by === 'num' ? g.tot > 0 ? Math.floor(clamp((+g.cur || 0) / g.tot * 100, 0, 100)) : 0 : by === 'ms' ? ms.length ? Math.round(ms.filter(m => m.d).length / ms.length * 100) : 0 : clamp(g.p || 0, 0, 100); };
// what is really done. Time alone says nothing about it, so a goal that only counts days has no answer here
const goalReal = g => { const ms = g.ms || []; return goalBy(g) !== 'time' ? goalP(g) : ms.length ? Math.round(ms.filter(m => m.d).length / ms.length * 100) : null; };
// where the calendar says you should be, for goals that do not follow the time themselves
function goalPace(g) { if (!g.due || goalBy(g) === 'time' || g.done) return null; const a = goalFrom(g), n = diffDays(g.due, a); if (n < 7) return null; const e = timeP(a, g.due), d = Math.round((goalP(g) - e) / 100 * n); return { e, d, t: Math.abs(d) <= Math.max(2, n * .05) ? 'on pace' : d > 0 ? `${plural(d, 'day')} ahead` : `${plural(-d, 'day')} behind` }; }
const GSORT = { date: ['Nearest date', () => 0], prog: ['Most progress', (a, b) => goalP(b) - goalP(a)], low: ['Least progress', (a, b) => goalP(a) - goalP(b)], area: ['By area', (a, b) => String(a.cat).localeCompare(b.cat)], name: ['By name', (a, b) => a.n.localeCompare(b.n)] };
CHANGE['goal-sort'] = el => { L.gSort = el.value; saveL(); };
const activeGoals = () => all('goal').filter(g => !g.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.created || 0) - (b.created || 0));
const habits = () => all('habit').sort((a, b) => (a.order || 0) - (b.order || 0) || (a.created || 0) - (b.created || 0));

function habitWeek(h, k = today()) { const ws = weekStart(k); let n = 0; for (let i = 0; i < 7; i++) if (h.days && h.days[addDays(ws, i)]) n++; return n; }
// a habit can have its own weekdays: on the others it rests
const habWd = h => h.wd && h.wd.length && h.wd.length < 7 ? h.wd : null;
const habDue = (h, k) => { const w = habWd(h); return !w || w.includes(dayNo(k)); };
const habOn = (h, k) => !!(h.days && h.days[k]);
// what counts on a day: everything that is due, and what was done anyway
const habDay = k => habits().filter(h => habDue(h, k) || habOn(h, k));
const WDO = [1, 2, 3, 4, 5, 6, 0];
const habPlan = h => { const w = habWd(h); if (!w) return (h.target || 7) === 7 ? 'daily' : h.target + '× week'; const s = WDO.filter(d => w.includes(d)); return s.join() === '1,2,3,4,5' ? 'weekdays' : s.join() === '6,0' ? 'weekends' : mk(s.map(d => DAY3[d]).join(' ')); };
const habNext = (h, k) => { for (let i = 1; i < 8; i++) if (habDue(h, addDays(k, i))) return addDays(k, i); return k; };
function habitStreak(h) {
  const days = h.days || {}, t = today();
  if (habWd(h)) { const a = habFrom(h); let s = 0, k = days[t] ? t : addDays(t, -1); while (k >= a && s < 3650) { if (days[k]) s++; else if (habDue(h, k)) break; k = addDays(k, -1); } return { n: s, unit: 'day' }; }
  if ((h.target || 7) >= 7) { let s = 0, k = days[t] ? t : addDays(t, -1); while (days[k] && s < 3650) { s++; k = addDays(k, -1); } return { n: s, unit: 'day' }; }
  let s = 0, ws = weekStart(t);
  if (habitWeek(h, ws) < h.target) ws = addDays(ws, -7);
  while (habitWeek(h, ws) >= h.target && s < 520) { s++; ws = addDays(ws, -7); }
  return { n: s, unit: 'week' };
}
const streakTxt = h => { const s = habitStreak(h); return s.n ? `${s.n} ${s.unit}${s.n > 1 ? 's' : ''}` : '—'; };
function habitRate(h, days = 30) { let n = 0; for (let i = 0; i < days; i++) if (h.days && h.days[addDays(today(), -i)]) n++; return Math.min(100, Math.round(n / (days * (h.target || 7) / 7) * 100)); }

ACT['habit-day'] = el => {
  const h = R(el.dataset.id), k = el.dataset.k; if (!h) return false;
  if (k > today()) return false;
  const days = { ...(h.days || {}) };
  if (days[k]) delete days[k]; else days[k] = Date.now();
  upd(h.id, { days });
  if (k === today() && days[k]) {
    const hs = habDay(k), doneAll = hs.every(x => x.id === h.id || habOn(x, k));
    if (doneAll && hs.length > 1) toast('Every habit done today');
  }
};
ACT['habit-open'] = el => openDrawer('habit', el.dataset.id);
FORM['habit-add'] = f => {
  const n = f.querySelector('input').value.trim(), v = f.querySelector('select').value, wd = v === 'wd' ? [1, 3, 5] : v === 'wk' ? [1, 2, 3, 4, 5] : null, used = habits().map(habCi), ci = [1, 2, 3, 4, 5, 6, 7, 0].find(i => !used.includes(i));
  if (!n) return false;
  const h = add('habit', { n, target: wd ? wd.length : +v || 7, ...(wd ? { wd } : {}), ...(ci != null ? { ci } : {}), days: {}, order: Date.now() });
  f.querySelector('input').value = '';
  if (v === 'wd') openDrawer('habit', h.id);
};
// a new order keeps the colour every habit already has
SORT.habit = (_, ids) => { const c = {}; habits().forEach(h => { c[h.id] = habCi(h); }); ids.forEach((id, i) => { const h = R(id); if (h && (h.order !== i || h.ci == null)) upd(id, { order: i, ci: c[id] }); }); };
ACT['habit-move'] = el => { const ids = habits().map(h => h.id), i = ids.indexOf(el.dataset.id), n = i + +el.dataset.v; if (i < 0 || n < 0 || n >= ids.length) return false; ids.splice(n, 0, ids.splice(i, 1)[0]); SORT.habit('', ids); };
ACT['habit-mode'] = el => { const v = el.dataset.v, h = R(el.dataset.id); if (!h) return false; upd(h.id, v === 'day' ? { wd: null, target: 7 } : v === 'week' ? { wd: null, target: habWd(h) ? h.wd.length : (h.target || 7) < 7 ? h.target : 3 } : { wd: habWd(h) || [1, 3, 5], target: (habWd(h) || [1, 3, 5]).length }); };
ACT['habit-wd'] = el => {
  const h = R(el.dataset.id), d = +el.dataset.v; if (!h) return false; const a = habWd(h) || [], w = a.includes(d) ? a.filter(x => x !== d) : [...a, d];
  if (!w.length) { toast('At least one day has to stay'); return false; } upd(h.id, w.length === 7 ? { wd: null, target: 7 } : { wd: w, target: w.length });
};
ACT['habit-n'] = el => { upd(el.dataset.id, { target: +el.dataset.v }); };
INPUT['habit-name'] = el => later('hn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });

ACT['habit-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast(`Habit “${mk(r.n)}” deleted`, () => { restore(r); render(false); }); return false; };
DRAWERS.habit = id => {
  const h = R(id); if (!h) return null;
  const total = Object.keys(h.days || {}).length, md = habWd(h) ? 'days' : (h.target || 7) === 7 ? 'day' : 'week', hs = habits(), i = hs.findIndex(x => x.id === id);
  return drHead('Habit', `${total} times so far · ${habitRate(h)}% of target in 30 days`) + `
  <label class="fl">Name<input id="dHab" data-in="habit-name" data-id="${h.id}" value="${esc(h.n)}" autocomplete="off"></label>
  <div class="dsec"><h4>How often</h4><div class="segs hmode">${[['day', 'Every day'], ['days', 'On chosen days'], ['week', 'Times a week']].map(([v, l]) => `<button class="seg ${md === v ? 'on' : ''}" data-act="habit-mode" data-id="${h.id}" data-v="${v}">${l}</button>`).join('')}</div>
    ${md === 'days' ? `<div class="hwd">${WDO.map(d => `<button class="${h.wd.includes(d) ? 'on' : ''}" style="--c:${habCol(h)}" data-act="habit-wd" data-id="${h.id}" data-v="${d}" aria-pressed="${h.wd.includes(d)}">${mk(DAY3[d].replace('.', ''))}</button>`).join('')}</div><small class="dhint">On the other days it rests and your streak stays unbroken.</small>`
    : md === 'week' ? `<div class="hwd">${[1, 2, 3, 4, 5, 6].map(n => `<button class="${h.target === n ? 'on' : ''}" style="--c:${habCol(h)}" data-act="habit-n" data-id="${h.id}" data-v="${n}">${n}×</button>`).join('')}</div><small class="dhint">Any days you like, as long as the number is right by Sunday.</small>` : ''}</div>
  ${i >= 0 && hs.length > 1 ? `<div class="dsec"><h4>Place in the list</h4><div class="quick"><button class="pill" data-act="habit-move" data-id="${h.id}" data-v="-1" ${i ? '' : 'disabled'}>↑ Higher</button><button class="pill" data-act="habit-move" data-id="${h.id}" data-v="1" ${i < hs.length - 1 ? '' : 'disabled'}>↓ Lower</button></div></div>` : ''}
  <div class="dsec"><h4>Colour</h4><div class="swatches pcol">${(pcols() || PCOLS.soft).map((c, i) => `<button class="swc ${habCol(h) === c ? 'on' : ''}" style="--c:${c}" data-act="habit-col" data-id="${h.id}" data-v="${c}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>
  <div class="dsec"><h4>Last 12 weeks</h4>${habitHeat(h)}</div>
  <div class="dr-foot"><button class="btn danger" data-act="habit-del" data-id="${h.id}">Delete habit</button></div>`;
};

/* ---------- goals actions ---------- */
ACT['goal-open'] = el => openDrawer('goal', el.dataset.id);
FORM['goal-add'] = f => {
  const n = f.querySelector('input').value.trim(); if (!n) return false;
  const g = add('goal', { n, cat: f.querySelector('select').value, due: '', why: '', p: 0, ms: [], done: false, doneAt: 0 });
  f.querySelector('input').value = '';
  openDrawer('goal', g.id);
};
INPUT['goal-name'] = el => later('gn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
INPUT['goal-why'] = el => later('gw' + el.dataset.id, () => upd(el.dataset.id, { why: el.value }));
INPUT['goal-p'] = el => { const o = $('#gpOut'); if (o) o.textContent = el.value + '%'; el.style.setProperty('--v', el.value + '%'); later('gp' + el.dataset.id, () => upd(el.dataset.id, { p: +el.value })); };
CHANGE['goal-f'] = el => {
  const g = R(el.dataset.id), f = el.dataset.f, x = { [f]: el.value }; if (!g) return false; const from = f === 'from' ? el.value : g.from, due = f === 'due' ? el.value : g.due;
  if ((f === 'from' || f === 'due') && from && due && due < from) { toast('The end has to be after the start'); return; }
  upd(g.id, x);
};
ACT['goal-by'] = el => { const g = R(el.dataset.id), v = el.dataset.v; if (!g) return false; const x = { by: v }; if (v === 'time' && !g.from) x.from = goalFrom(g); if (v === 'hand') x.p = goalP(g); if (v === 'num' && !g.tot) { x.tot = 10; x.cur = 0; } upd(g.id, x); };
CHANGE['goal-num'] = el => { const v = parseFloat(String(el.value).replace(',', '.')); if (!(v >= 0)) return; upd(el.dataset.id, { [el.dataset.f]: v }); };
INPUT['goal-unit'] = el => later('gu' + el.dataset.id, () => upd(el.dataset.id, { unit: el.value.trim().slice(0, 20) }));
ACT['goal-add1'] = el => { const g = R(el.dataset.id); if (!g) return false; const cur = Math.max(0, Math.round(((+g.cur || 0) + +el.dataset.v * (g.tot >= 500 ? Math.pow(10, Math.floor(Math.log10(g.tot)) - 1) : 1)) * 100) / 100); upd(g.id, { cur }); if (g.tot > 0 && cur >= g.tot && (+g.cur || 0) < g.tot) toast('That is 100%. Mark the goal as achieved?'); };
INPUT['ms-name'] = el => later('mn' + el.dataset.m, () => { const g = R(el.dataset.id), v = el.value.trim(); if (g && v) upd(g.id, { ms: g.ms.map(m => m.id === el.dataset.m ? { ...m, t: v } : m) }); });
CHANGE['ms-due'] = el => { const g = R(el.dataset.id); if (g) upd(g.id, { ms: g.ms.map(m => m.id === el.dataset.m ? { ...m, due: el.value } : m) }); };
ACT['ms-up'] = el => { const g = R(el.dataset.id), l = [...(g && g.ms || [])], i = l.findIndex(m => m.id === el.dataset.m); if (i < 1) return false; [l[i], l[i - 1]] = [l[i - 1], l[i]]; upd(g.id, { ms: l }); };
// a step can become a task for today; finishing that task finishes the step
const msTask = (g, m) => openTasks().find(t => t.gid === g.id && t.mid === m.id);
ACT['ms-task'] = el => { const g = R(el.dataset.id), m = g && (g.ms || []).find(x => x.id === el.dataset.m); if (!m) return false; const t = msTask(g, m); if (t) { openDrawer('task', t.id); return false; } const r = add('task', { title: m.t, notes: '', pri: 0, due: today(), s: '', e: '', tag: '', subs: [], done: false, doneAt: 0, gid: g.id, mid: m.id }); toast('Added to your tasks for today', () => { remove(r.id); render(false); }); };
function msDone(t) { const g = t.gid && R(t.gid); if (g && (g.ms || []).some(m => m.id === t.mid && !m.d)) upd(g.id, { ms: g.ms.map(m => m.id === t.mid ? { ...m, d: true, at: Date.now() } : m) }); }
FORM['ms-add'] = f => {
  const g = R(f.dataset.id), i = f.querySelector('input'), v = i.value.trim(); if (!g || !v) return false;
  upd(g.id, { ms: [...(g.ms || []), { id: uid(), t: v, d: false, at: 0 }] }); i.value = '';
};
ACT['ms-toggle'] = el => {
  const g = R(el.dataset.id); if (!g) return false;
  const ms = (g.ms || []).map(m => m.id === el.dataset.m ? { ...m, d: !m.d, at: m.d ? 0 : Date.now() } : m);
  upd(g.id, { ms });
  if (ms.length && ms.every(m => m.d) && !g.done) toast('All milestones done — mark the goal as achieved?');
};
ACT['ms-del'] = el => { const g = R(el.dataset.id); if (!g) return false; upd(g.id, { ms: (g.ms || []).filter(m => m.id !== el.dataset.m) }); };
ACT['goal-done'] = el => {
  const g = R(el.dataset.id); if (!g) return false;
  upd(g.id, { done: !g.done, doneAt: g.done ? 0 : Date.now() });
  if (!g.done) { closeDrawer(); toast(`Goal achieved: ${mk(g.n)}`); return false; }
};
ACT['goal-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Goal deleted', () => { restore(r); render(false); }); return false; };
ACT['goals-achieved'] = () => { L.gAch = !L.gAch; saveL(); };
DRAWERS.goal = id => {
  const g = R(id); if (!g) return null;
  const ms = g.ms || [], p = goalP(g), by = goalBy(g), pc = goalPace(g);
  return drHead(g.done ? 'Achieved goal' : 'Goal', g.done ? `Achieved ${fmtDate(keyOf(g.doneAt))}` : `Started ${fmtDate(goalFrom(g))}`) + `
  <div class="g-hero" style="--c:${areaCol(g.cat)}">${ring(p, 84, 7, p + '%')}<div><label class="fl">Goal<input id="dGoal" data-in="goal-name" data-id="${g.id}" value="${esc(g.n)}" autocomplete="off"></label><label class="fl">Area<select data-ch="goal-f" data-f="cat" data-id="${g.id}">${GCATS.map(c => `<option ${g.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div></div>
  <div class="frow">
    <label class="fl">Start<input type="date" data-ch="goal-f" data-f="from" data-id="${g.id}" value="${g.from || ''}"></label>
    <label class="fl">End<input type="date" data-ch="goal-f" data-f="due" data-id="${g.id}" value="${g.due || ''}"></label>
  </div>
  <div class="gby"><h4>Progress is measured by</h4><div class="segs">${[['ms', 'Steps'], ['num', 'A number'], ['hand', 'My hand'], ['time', 'Only time']].map(([v, l]) => `<button class="seg ${by === v ? 'on' : ''}" data-act="goal-by" data-id="${g.id}" data-v="${v}">${l}</button>`).join('')}</div>
    ${by === 'time' ? g.due ? `<div class="gtime"><i style="width:${p}%"></i></div><p class="hint">${gDays(g)}. Good for a semester or a diet. For something you build, choose steps: time passes by itself, the work does not.</p>` : '<p class="hint">Choose an end date above and it starts counting.</p>'
    : by === 'num' ? `<div class="frow gnum"><label class="fl">Now<input type="number" min="0" step="any" data-ch="goal-num" data-f="cur" data-id="${g.id}" value="${+g.cur || 0}"></label><label class="fl">Of<input type="number" min="1" step="any" data-ch="goal-num" data-f="tot" data-id="${g.id}" value="${+g.tot || 0}"></label><label class="fl">What<input data-in="goal-unit" id="dUnit" data-id="${g.id}" value="${esc(g.unit || '')}" placeholder="books, km…" autocomplete="off"></label></div>`
    : by === 'hand' ? `<label class="fl">Progress <b id="gpOut">${p}%</b><input type="range" class="rng" style="--v:${p}%" min="0" max="100" step="5" value="${p}" data-in="goal-p" data-id="${g.id}"></label>` : `<p class="hint">${ms.length ? `${ms.filter(m => m.d).length} of ${ms.length} steps are done` : 'Add the first step below.'}</p>`}${by === 'time' ? '' : goalBars(g)}${pc ? `<p class="hint">By the calendar you are ${pc.t}.</p>` : ''}</div>
  <label class="fl">Why it matters<textarea data-in="goal-why" data-id="${g.id}" rows="2" placeholder="The reason you will remember on a hard day">${esc(g.why || '')}</textarea></label>
  <div class="fl gms">Steps <small>${ms.length ? `${ms.filter(m => m.d).length} of ${ms.length}` : 'the small things that take you there'}</small>
    <div class="subs">${ms.map(m => `<div class="sub ${m.d ? 'done' : ''}"><button class="chk sm" data-act="ms-toggle" data-id="${g.id}" data-m="${m.id}" aria-label="Toggle milestone"></button><input class="msn" id="ms${m.id}" data-in="ms-name" data-id="${g.id}" data-m="${m.id}" value="${esc(m.t)}" autocomplete="off" aria-label="Step">${m.d ? `<small>${m.at ? fmtDate(keyOf(m.at), { day: false }) : ''}</small>` : `<label class="msd ${m.due ? 'set' : ''}">${m.due ? fmtDate(m.due, { day: false }) : 'date'}<input type="date" data-ch="ms-due" data-id="${g.id}" data-m="${m.id}" value="${m.due || ''}" aria-label="Date of this step"></label><button class="ic" data-act="ms-task" data-id="${g.id}" data-m="${m.id}" title="Make it a task for today">${msTask(g, m) ? 'task ✓' : '→ task'}</button>`}${ms.length > 1 ? `<button class="x" data-act="ms-up" data-id="${g.id}" data-m="${m.id}" aria-label="Move up">↑</button>` : ''}<button class="x" data-act="ms-del" data-id="${g.id}" data-m="${m.id}" aria-label="Remove milestone">×</button></div>`).join('')}</div>
    <form class="adder" data-form="ms-add" data-id="${g.id}"><input id="dMs" placeholder="Add a step…" autocomplete="off"><button class="plus" aria-label="Add milestone">+</button></form>
  </div>
  <div class="dr-foot">
    <button class="btn primary" data-act="goal-done" data-id="${g.id}">${g.done ? 'Reopen goal' : 'Mark as achieved'}</button>
    <button class="btn danger" data-act="goal-del" data-id="${g.id}">Delete</button>
  </div>`;
};

/* ---------- Goals tab ----------
   Every goal is a trail up a hill: tap a stone on it when that step is done.
   Habits are round buttons on top: one tap for today, the ring around it is the week. */
const areaCol = c => { const i = GCATS.indexOf(c); return (pcols() || PCOLS.soft)[(i < 0 ? 8 : i) % 10]; };
const habCi = h => h.ci != null ? h.ci : (Math.max(0, habits().findIndex(x => x.id === h.id)) + 1) % 8;
const habCol = h => h.c || (pcols() || PCOLS.soft)[habCi(h)];
const GICO = { Study: '<path d="M3.5 9L12 5l8.5 4L12 13z"/><path d="M7 11v4.4c2.8 2 7.200 2 10 0V11M20.500 9v5"/>', Health: '<path d="M12 19.500S4.500 15 4.500 9.700A3.900 3.900 0 0 1 12 8a3.900 3.900 0 0 1 7.500 1.700c0 5.300-7.500 9.800-7.500 9.800z"/>', Skills: '<path d="M12 4l2.300 5 5.400.600-4 3.700 1.100 5.300L12 16l-4.800 2.600 1.100-5.300-4-3.700 5.400-.6z"/>', Career: '<rect x="4" y="8" width="16" height="11" rx="2.500"/><path d="M9 8V5.500h6V8M4 12.500h16"/>', Money: '<circle cx="12" cy="12" r="8"/><path d="M14.800 9.200c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.700.8-2.700 2 0 2.900 5.600 1.300 5.600 4.300 0 1.300-1.200 2.100-2.900 2.100-1.300 0-2.400-.5-3-1.500M12 6.200v11.600"/>', Personal: '<circle cx="12" cy="8.500" r="3.700"/><path d="M4.800 19.500c.8-3.600 3.700-5.500 7.200-5.500s6.400 1.900 7.200 5.500"/>', Projects: '<path d="M14.500 5.500a4.500 4.500 0 0 0-5.700 5.700L4 16v4h4l4.800-4.800a4.500 4.500 0 0 0 5.700-5.700l-2.800 2.800-2.700-.6-.6-2.700z"/>' };
// the hill: one smooth line from the bottom left to the flag
const trailY = t => 88 - 62 * Math.pow(t, 1.12) + Math.sin(t * 8.2) * 6 * (1 - t * .55), trailX = t => 16 + 272 * t;
const gNum = v => Number.isInteger(+v || 0) ? num(+v || 0) : dec(+v, 1);
const gDays = g => { const a = goalFrom(g), n = diffDays(g.due, a) + 1, i = clamp(diffDays(today(), a) + 1, 0, n); return today() < a ? `Starts in ${plural(diffDays(a), 'day')}` : `Day ${i} of ${n}`; };
function trail(g) {
  const ms = g.ms || [], n = ms.length, p = goalP(g) / 100, pts = (a, b) => { let s = ''; for (let i = 0; i <= 44; i++) { const t = a + (b - a) * i / 44; s += `${i ? 'L' : 'M'}${trailX(t).toFixed(1)} ${trailY(t).toFixed(1)}`; } return s; };
  const by = goalBy(g), pc = goalPace(g), at = i => by === 'time' && ms[i].due ? clamp(timeP(goalFrom(g), ms[i].due, +parseKey(ms[i].due)) / 100, .03, 1) : (i + 1) / n, x1 = trailX(1), y1 = trailY(1), big = n > 9 ? 4.5 : 6.5, cur = ms.findIndex(m => !m.d);
  return `<svg class="trail" viewBox="0 0 320 104" aria-hidden="true"><path class="tr-h" d="${pts(0, 1)}L${trailX(1).toFixed(1)} 104L16 104Z"/><path class="tr-b" d="${pts(0, 1)}"/>${p > 0 ? `<path class="tr-p" d="${pts(0, p)}"/>` : ''}
    <path class="tr-f ${p >= 1 ? 'on' : ''}" d="M${x1} ${y1}v-22l15 5.500-15 5.500"/>${ms.map((m, i) => { const x = trailX(at(i)).toFixed(1), y = trailY(at(i)).toFixed(1); return `<g class="tr-s ${m.d ? 'on' : ''} ${i === cur ? 'cur' : ''}" data-act="ms-toggle" data-id="${g.id}" data-m="${m.id}" data-tip="${esc(m.t)}"><circle class="hit" cx="${x}" cy="${y}" r="${n > 9 ? 11 : 15}"/><circle cx="${x}" cy="${y}" r="${big}"/></g>`; }).join('')}
    ${pc ? `<path class="tr-g" d="M${trailX(pc.e / 100).toFixed(1)} ${(trailY(pc.e / 100) - 9).toFixed(1)}v18"/>` : ''}${n && by === 'ms' ? '' : `<circle class="tr-w" cx="${trailX(p).toFixed(1)}" cy="${trailY(p).toFixed(1)}" r="7"/>`}</svg>`;
}
ACT['goal-step'] = el => { const g = R(el.dataset.id); if (!g) return false; const p = clamp((g.p || 0) + +el.dataset.v, 0, 100); upd(g.id, { p }); if (p === 100) toast('That is 100%. Mark the goal as achieved?'); };
// two separate answers: how much is done and how much time is gone
function goalBars(g) {
  const r = goalReal(g), a = goalFrom(g); if (r == null || !g.due || g.due < a) return ''; const t = Math.floor(timeP(a, g.due)), row = (c, l, v) => `<div class="${c}"><span>${l}</span><i><b style="width:${v}%"></b></i><em>${v}%</em></div>`;
  const pc = goalPace(g); return `<div class="gt2" ${pc ? `data-tip="${esc(`By the calendar you are ${pc.t}`)}"` : ''}>${row('p', 'Done', r)}${row('t', 'Time', t)}</div>`;
}
function goalCard(g) {
  const p = goalP(g), ms = g.ms || [], next = ms.find(m => !m.d), x = g.due ? diffDays(g.due) : null;
  const by = goalBy(g), pc = goalPace(g), unit = g.unit ? ' ' + esc(g.unit) : '';
  const due = x == null ? '' : x < 0 ? `${plural(-x, 'day')} over` : x === 0 ? 'due today' : `${plural(x, 'day')} left`;
  return `<article class="gc" style="--c:${areaCol(g.cat)}" data-act="goal-open" data-id="${g.id}">
    <header><span class="gc-i">${svgI(GICO[g.cat] || GICO.Skills)}</span><div><b>${esc(g.n)}</b><small>${esc(g.cat || '')}${due ? ` · <em class="${x < 0 ? 'over' : ''}">${due}</em>` : ''}</small></div><strong>${p}<i>%</i>${by === 'time' ? '<small>of the time</small>' : ''}</strong></header>
    ${trail(g)}${goalBars(g)}
    ${by === 'num' ? `<div class="gc-m"><button class="btn" data-act="goal-add1" data-id="${g.id}" data-v="-1" aria-label="Less progress">−</button><span><b>${gNum(g.cur)}</b> of ${gNum(g.tot)}${unit}</span><button class="btn" data-act="goal-add1" data-id="${g.id}" data-v="1" aria-label="More progress">+</button></div>` : ''}
    ${by === 'num' && p < 100 ? '' : next ? `<div class="gc-w"><button class="gc-n" data-act="ms-toggle" data-id="${g.id}" data-m="${next.id}"><i></i><span><small>Next step${next.due ? ` · ${relDay(next.due)}` : ''}</small>${esc(next.t)}</span></button><button class="gc-t" data-act="ms-task" data-id="${g.id}" data-m="${next.id}" data-tip="${msTask(g, next) ? 'Already in your tasks' : 'Make it a task for today'}" aria-label="Make it a task for today">${svgI(msTask(g, next) ? '<path d="M6 12.500l4 4L18 8"/>' : '<path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500"/>')}</button></div>`
      : by === 'time' && p < 100 ? `<div class="gc-m t"><span>${gDays(g)}</span><span>until ${fmtDate(g.due, { day: false })}</span></div>`
      : ms.length || p >= 100 ? `<button class="gc-n fin" data-act="goal-done" data-id="${g.id}"><i></i><span><small>${by === 'time' ? 'The time is up' : 'Every step is done'}</small>Mark as achieved</span></button>`
      : `<div class="gc-m"><button class="btn" data-act="goal-step" data-id="${g.id}" data-v="-10" aria-label="Less progress">−</button><span>Move it by hand</span><button class="btn" data-act="goal-step" data-id="${g.id}" data-v="10" aria-label="More progress">+</button></div>`}
  </article>`;
}
function habitBtn(h, k) {
  // the ring has one piece for every time planned this week; a piece lights up when it is done
  const on = habOn(h, k), rest = !on && !habDue(h, k), tg = h.target || 7, wk = habitWeek(h, k), s = habitStreak(h), c = 2 * Math.PI * 34, p = c / tg, gap = tg > 1 ? 10 : 0;
  return `<button class="hb ${on ? 'on' : ''} ${rest ? 'rest' : ''}" style="--c:${habCol(h)}" data-hold="habit" data-act="habit-day" data-id="${h.id}" data-k="${k}" aria-pressed="${on}"><span class="hb-r"><svg viewBox="0 0 76 76">${[...Array(tg)].map((_, i) => `<circle class="${i < wk ? 'p' : ''}" cx="38" cy="38" r="34" style="stroke-dasharray:${(p - gap).toFixed(1)} ${c.toFixed(1)};stroke-dashoffset:${(-i * p - gap / 2).toFixed(1)}"/>`).join('')}</svg><i>${on ? svgI('<path d="M6 12.500l4 4L18 8"/>') : esc((h.n || '·').trim()[0].toUpperCase())}</i></span><b>${esc(h.n)}</b><small>${rest ? `rests until ${mk(DAY3[dayNo(habNext(h, k))])}` : s.n > 1 ? `${plural(s.n, s.unit)} in a row` : `${wk} of ${tg} this week`}</small></button>`;
}
// the week as rings inside each other, one per habit in its own colour, with the name where it starts
function habitRings(hs, k, now) {
  const l = hs.slice(0, 8), n = l.length, st = n ? Math.min(17, 92 / n) : 0, w = Math.max(5, st * .6), fs = Math.min(12.5, Math.max(10.5, st * .9));
  return `<svg class="hbrs" viewBox="0 0 300 300" role="img" aria-label="This week">${l.map((h, i) => { const r = 140 - i * st, tg = h.target || 7, v = habitWeek(h, k), a = 270 * Math.min(1, v / tg), L = Math.PI * r / 180, nm = h.n.length > 19 ? h.n.slice(0, 18) + '…' : h.n;
    return `<g style="--c:${habCol(h)}" data-act="habit-open" data-id="${h.id}"><circle class="t" cx="150" cy="150" r="${r.toFixed(1)}" stroke-width="${w.toFixed(1)}" stroke-dasharray="${(270 * L).toFixed(1)} 999"/><circle class="v ${v ? '' : 'z'}" cx="150" cy="150" r="${r.toFixed(1)}" stroke-width="${w.toFixed(1)}" style="stroke-dasharray:${(a * L).toFixed(1)} 999"/><text x="139" y="${(150 - r + fs * .35).toFixed(1)}" style="font-size:${fs.toFixed(1)}px"><tspan class="m">${esc(nm)}</tspan><tspan dx="6">${v}/${tg}</tspan></text></g>`; }).join('')}<text class="b" x="150" y="${n > 6 ? 158 : 160}">${now || 0}%</text></svg>`;
}
// days in a row melt into one band that gets brighter the longer it goes on; its last day says
// how long it is. Days of rest are bridged by a thin line and do not break it.
// gives for every day: { c: classes, q: strength 0-1, n: number to show }
function habitChain(h, ds) {
  const v = ds.map(d => habOn(h, d) ? 1 : habDue(h, d) ? 0 : null), near = (i, s) => { while (i >= 0 && i < v.length && v[i] == null) i += s; return v[i] === 1; };
  let run = 0; for (let k = addDays(ds[0], -1), i = 0; i < 400; i++, k = addDays(k, -1)) { if (habOn(h, k)) run++; else if (habDue(h, k)) break; }
  return ds.map((d, i) => {
    if (v[i] === 0) { run = 0; return { c: '', q: 0, n: '' }; } if (v[i] == null) return { c: 'hoff' + (near(i, -1) && near(i, 1) ? ' hbr' : ''), q: Math.min(1, run / 14), n: '' };
    run++; const l = i ? v[i - 1] === 1 : habOn(h, addDays(d, -1)), r = i < v.length - 1 && v[i + 1] === 1, last = !near(i + 1, 1);
    return { c: `on ${l ? 'hl' : ''} ${r ? 'hr' : ''}`, q: Math.min(1, run / 14), p: Math.min(1, (l ? run - 1 : run) / 14), n: last && run > 2 ? run : '' };
  });
}
function habitHeat(h) {
  const k = today(), ws = addDays(weekStart(k), -77), ks = Object.keys(h.days || {}).sort(); let best = 0, run = 0, prev = null; ks.forEach(d => { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  return `<div class="hdetail" style="--c:${habCol(h)}"><div class="heat"><div class="hrowlab">${WL.map((x, i) => `<span>${i % 2 ? '' : x}</span>`).join('')}</div>${[...Array(12)].map((_, w) => `<div class="hcol">${[...Array(7)].map((_, d) => { const day = addDays(ws, w * 7 + d), on = h.days && h.days[day]; return `<i class="${day > k ? 'fut' : on ? 'on' : ''}" ${day > k ? '' : `data-act="habit-day" data-id="${h.id}" data-k="${day}"`} data-tip="${fmtDate(day)}${on ? ' · done' : ''}"></i>`; }).join('')}</div>`).join('')}</div>
    <div class="hstats"><div><b>${habitRate(h)}%</b><span>of target, 30 days</span></div><div><b>${streakTxt(h)}</b><span>current streak</span></div><div><b>${best}</b><span>best run (days)</span></div><div><b>${ks.length}</b><span>times in total</span></div></div></div>`;
}
ACT['habit-col'] = el => { upd(el.dataset.id, { c: el.dataset.v }); };

/* ---------- Goals as lines in time ----------
   Every goal is one line from its start to its end, all on the same calendar. The coloured part
   is what is done, the white line is today: colour that reaches it means you are on time.
   A tap on a goal opens its steps right there. */
const gView = () => SET().gv === 'trail' ? 'trail' : 'line';
// the days shown: from the earliest start (at most five months back) to the last end (at most eight months ahead)
function gRange(gs) {
  const t = today(), a = gs.map(goalFrom).sort()[0] || t, b = gs.map(g => g.due || '').sort().pop() || '', lo = addDays(t, -150), hi = addDays(t, 240);
  const x = a < lo ? lo : a > addDays(t, -21) ? addDays(t, -21) : a, y = b > hi ? hi : b < addDays(t, 45) ? addDays(t, 45) : addDays(b, 6); return [x, y, diffDays(y, x)];
}
const goalNote = g => { const x = g.due ? diffDays(g.due) : null, pc = goalPace(g), by = goalBy(g); return { due: x == null ? '' : x < 0 ? `${plural(-x, 'day')} over` : x === 0 ? 'due today' : `${plural(x, 'day')} left`, over: x != null && x < 0, pace: pc ? pc.t : by === 'time' && g.due ? gDays(g) : '' }; };
function goalLine(g, [x0, x1, n], own) {
  const a = goalFrom(g), t = today(), r = goalReal(g), p = r == null ? goalP(g) : r, end = g.due && g.due >= a ? g.due : '', A = own ? a : x0, N = own ? Math.max(1, diffDays(end || addDays(t, 30), a) + 1) : n, X = k => clamp((diffDays(k, A) + (k === end ? 1 : .5)) / N * 100, 0, 100);
  const l = own ? 0 : X(a), e = end ? X(end) : 100, w = Math.max(2, e - l), now = X(t), ms = (g.ms || []), by = goalBy(g);
  // a goal that began before the first month shown keeps its true scale, so the white line stays honest
  const len = end ? diffDays(end, a) + 1 : 0, off = own || !len || a >= A ? 0 : diffDays(A, a) / len, vis = q => off ? (q / 100 - off) / (1 - off) * 100 : q;
  return `<div class="glt ${end ? '' : 'open'}"><u style="left:${now.toFixed(2)}%"></u><div class="glb" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%"><i style="width:${clamp(vis(p), p ? 3 : 0, 100).toFixed(1)}%"></i>${by === 'ms' && ms.length > 1 && ms.length < 25 ? ms.slice(0, -1).map((m, i) => [m, vis((i + 1) / ms.length * 100)]).filter(x => x[1] > 1).map(([m, v]) => `<s class="${m.d ? 'on' : ''}" style="left:${v.toFixed(1)}%"></s>`).join('') : ''}</div></div>`;
}
const gOpen = gs => L.gOpen === 0 ? '' : gs.some(g => g.id === L.gOpen) ? L.gOpen : (gs[0] || {}).id;
ACT['goal-tap'] = el => { L.gOpen = gOpen(activeGoals()) === el.dataset.id ? 0 : el.dataset.id; saveL(); };
function goalRow(g, rg, open) {
  const ms = g.ms || [], p = goalP(g), by = goalBy(g), nt = goalNote(g), next = ms.find(m => !m.d), unit = g.unit ? ' ' + esc(g.unit) : '', done = ms.filter(m => m.d).length;
  const quick = by === 'num' ? `<span class="glq"><button class="ic" data-act="goal-add1" data-id="${g.id}" data-v="-1" aria-label="Less progress">−</button><span><b>${gNum(g.cur)}</b> of ${gNum(g.tot)}${unit}</span><button class="ic" data-act="goal-add1" data-id="${g.id}" data-v="1" aria-label="More progress">+</button></span>`
    : by === 'hand' && !next ? `<span class="glq"><button class="ic" data-act="goal-step" data-id="${g.id}" data-v="-10" aria-label="Less progress">−</button><span>Move it by hand</span><button class="ic" data-act="goal-step" data-id="${g.id}" data-v="10" aria-label="More progress">+</button></span>`
    : p >= 100 && (by !== 'time' || !next) ? `<button class="gln fin" data-act="goal-done" data-id="${g.id}"><i></i><span>Mark as achieved</span></button>`
    : next ? `<button class="gln" data-act="ms-toggle" data-id="${g.id}" data-m="${next.id}" title="Done? Tap it."><i></i><span>${esc(next.t)}</span></button>` : `<button class="gln add" data-act="goal-tap" data-id="${g.id}"><span>${open ? '' : 'Add a first step'}</span></button>`;
  return `<article class="glr ${open ? 'open' : ''}" id="gl-${g.id}" style="--c:${areaCol(g.cat)}">
    <div class="glh"><button class="gl-n" data-act="goal-tap" data-id="${g.id}" aria-expanded="${open}"><span class="gc-i">${svgI(GICO[g.cat] || GICO.Skills)}</span><span class="glx"><b>${esc(g.n)}</b><small>${[nt.due && `<em class="${nt.over ? 'over' : ''}">${nt.due}</em>`, nt.pace && `<em>${nt.pace}</em>`].filter(Boolean).join(' · ') || esc(g.cat || '')}</small></span><strong>${p}<i>%</i></strong></button>
      ${goalLine(g, rg, innerWidth <= 760)}${quick}</div>
    ${open ? `<div class="glo">${g.why ? `<p class="glw">${esc(g.why)}</p>` : ''}<div class="gls">${ms.map(m => `<div class="gl-s ${m.d ? 'done' : ''}"><button class="chk" data-act="ms-toggle" data-id="${g.id}" data-m="${m.id}" aria-label="Toggle milestone"></button><span>${esc(m.t)}${m.due && !m.d ? `<small>${relDay(m.due)}</small>` : ''}</span>${m.d ? '' : `<button class="ic" data-act="ms-task" data-id="${g.id}" data-m="${m.id}" title="Make it a task for today">${msTask(g, m) ? 'task ✓' : '→ task'}</button>`}</div>`).join('')}</div>
      <div class="glf"><form class="adder" data-form="ms-add" data-id="${g.id}"><input id="glMs${g.id}" placeholder="Add a step…" autocomplete="off" enterkeyhint="done"><button class="plus" aria-label="Add milestone">+</button></form><span class="meta">${ms.length ? `${done} of ${ms.length}` : ''}</span><button class="btn" data-act="goal-open" data-id="${g.id}">Edit goal</button></div></div>` : ''}</article>`;
}
function goalLines(gs) {
  const rg = gRange(gs), [x0, x1, n] = rg, X = k => diffDays(k, x0) / n * 100, op = gOpen(gs), ms = []; let k = monthKey(x0) + '-01';
  while (k <= x1) { if (k >= x0) ms.push(k); k = monthKey(addDays(k, 32)) + '-01'; }
  const near = d => Math.abs(X(d) - X(today()) - .5 / n * 100) < 6.5;
  return `<div class="gll">${gs.length ? `<div class="glm" aria-hidden="true"><div>${ms.map(d => `<span class="${near(d) ? 'nr' : ''}" style="left:${X(d).toFixed(2)}%">${MON3[+d.slice(5, 7) - 1]}</span>`).join('')}<b style="left:${((diffDays(today(), x0) + .5) / n * 100).toFixed(2)}%">Today</b></div></div>` : ''}${gs.map(g => goalRow(g, rg, g.id === op)).join('')}</div>`;
}
VIEWS.goals = {
  html() {
    const line = gView() === 'line', so = GSORT[L.gSort] ? L.gSort : 'date', gs = activeGoals().sort(GSORT[so][1]), ach = all('goal').filter(g => g.done).sort((a, b) => b.doneAt - a.doneAt);
    return `<div class="gp one">
      <section class="card gp-g g-goals"><div class="ch"><h2>Goals</h2><span class="meta">${gs.length} active${ach.length ? ` · ${ach.length} achieved` : ''}</span><div class="segs gvs">${[['line', 'Timeline'], ['trail', 'Trails']].map(([v, l]) => `<button class="seg ${gView() === v ? 'on' : ''}" data-act="pref" data-f="gv" data-v="${v}">${l}</button>`).join('')}</div>${gs.length > 1 ? `<select class="tsel gso" data-ch="goal-sort" aria-label="Order of the goals">${Object.keys(GSORT).map(x => `<option value="${x}" ${x === so ? 'selected' : ''}>${GSORT[x][0]}</option>`).join('')}</select>` : ''}</div>
        <div class="list" data-scroll="gp-g">${line ? goalLines(gs) : `<div class="gcs">${gs.map(goalCard).join('')}</div>`}${gs.length ? '' : `<div class="tk0"><b>What do you want to reach?</b><small>Write it below. Then add a few small steps.</small></div>`}
          ${ach.length ? `<button class="more" data-act="goals-achieved">${L.gAch ? 'Hide' : 'Show'} achieved (${ach.length})</button>${L.gAch ? `<div class="ach">${ach.map(g => `<button class="achip" data-act="goal-open" data-id="${g.id}" style="--c:${areaCol(g.cat)}">${esc(g.n)} <small>${fmtDate(keyOf(g.doneAt), { day: false })}</small></button>`).join('')}</div>` : ''}` : ''}</div>
        <form class="adder" data-form="goal-add"><input id="inGoal" data-quick placeholder="A new goal…" autocomplete="off" aria-label="New goal"><select aria-label="Area">${GCATS.map(c => `<option>${c}</option>`).join('')}</select><button class="plus" aria-label="Add goal">+</button></form></section></div>`;
  },
  // the phone gives every goal a line of its own, so turning the screen draws it again
  mount(v) { const s = innerWidth <= 760; if (v._sm !== s) { const f = v._sm != null; v._sm = s; if (f) patch(v, VIEWS.goals.html()); } }
};

/* ---------- Habits tab ----------
   Today on top, one tap each. Below it the last weeks, one row per habit, which can be moved
   up and down. On the right this week as rings inside each other, and how the weeks went. */
const habFrom = h => Object.keys(h.days || {}).concat(keyOf(h.created || Date.now())).sort()[0];
const habN = () => innerWidth <= 760 ? 7 : innerWidth < 1340 ? 14 : innerWidth < 1500 ? 21 : 28;
let habShown = 0;
// share of what was meant to happen in a week, for the habits that existed then
function habitShare(ws) { const l = habits().filter(h => habFrom(h) <= addDays(ws, 6)), g = l.reduce((a, h) => a + (h.target || 7), 0); return g ? Math.round(l.reduce((a, h) => a + Math.min(h.target || 7, habitWeek(h, ws)), 0) / g * 100) : null; }
VIEWS.habits = {
  html() {
    const hs = habits(), k = today(), nd = habShown = habN(), ds = [...Array(nd)].map((_, i) => addDays(k, i - nd + 1)), td = habDay(k), n = td.filter(h => habOn(h, k)).length, all1 = td.length && n === td.length, btn = [...td, ...hs.filter(h => !td.includes(h))], mon = ds.map(d => dayNo(d) === 1 ? 'hwm' : ''), ws = weekStart(k), now = habitShare(ws);
    const wk = [...Array(12)].map((_, i) => addDays(ws, (i - 11) * 7)).map(w => [w, habitShare(w)]), rate = hs.filter(h => diffDays(k, habFrom(h)) >= 14).map(h => [h, habitRate(h)]).sort((a, b) => b[1] - a[1]), best = rate[0], low = rate.length > 1 ? rate[rate.length - 1] : null;
    const dl = ds.map(d => fmtDate(d)), say = (h, l, t) => `<button class="hsay" style="--c:${habCol(h)}" data-act="habit-open" data-id="${h.id}"><i></i><span><small>${l}</small><b>${esc(h.n)}</b></span><em>${t}</em></button>`;
    return `<div class="gp hp">
      <section class="card gp-t ${all1 ? 'hall' : ''}"><div class="ch"><h2>Habits today</h2><span class="meta">${td.length ? all1 ? 'every one done' : `${n} of ${td.length} done` : ''}</span></div>
        <div class="hbs">${btn.map(h => habitBtn(h, k)).join('') || empty('Add your first habit below. It becomes a button here.')}</div></section>
      <section class="card gp-w g-habits"><div class="ch"><h2>${nd === 7 ? 'Last seven days' : `Last ${nd / 7} weeks`}</h2><span class="meta">Forgot one? Tap the day</span></div>
        <div class="list ${hs.length < 8 ? 'few' : ''}" data-scroll="gp-w" style="--n:${nd}"><div class="hw hw-h"><span></span><span></span>${ds.map((d, i) => `<span class="${d === k ? 'td' : ''} ${mon[i]}">${DS[dayNo(d)]}<small>${+d.slice(8)}</small></span>`).join('')}<span class="hw-s">in a row</span></div>
          <div class="hrws" data-sort="habit">${hs.map(h => { const ch = habitChain(h, ds), nm = esc(h.n); return `<div class="hw" id="hw-${h.id}" data-sid="${h.id}" style="--c:${habCol(h)}">${grip()}<button class="hw-n" data-act="habit-open" data-id="${h.id}"><b>${nm}</b><small>${habPlan(h)}</small></button>${ds.map((d, i) => `<button class="hcell ${ch[i].c} ${d === k ? 'td' : ''} ${mon[i]}" style="--q:${ch[i].q.toFixed(2)};--p:${(ch[i].p || 0).toFixed(2)}" data-act="habit-day" data-id="${h.id}" data-k="${d}" data-tip="${dl[i]}" aria-label="${nm} on ${dl[i]}" aria-pressed="${habOn(h, d)}"><i>${ch[i].n}</i></button>`).join('')}<span class="hw-s">${streakTxt(h)}</span></div>`; }).join('')}</div>${hs.length ? '' : empty('Small things work best: ten minutes of reading, a glass of water, a walk.')}</div>
        <form class="adder" data-form="habit-add"><input id="inHabit" placeholder="A new habit…" autocomplete="off" aria-label="New habit"><select aria-label="How often"><option value="7">Daily</option><option value="wk">Weekdays</option><option value="wd">Chosen days…</option>${[6, 5, 4, 3, 2, 1].map(x => `<option value="${x}">${x}× week</option>`).join('')}</select><button class="plus" aria-label="Add habit">+</button></form></section>
      <section class="card gp-s"><div class="ch"><h2>This week</h2><span class="meta">of what you planned</span></div>
        <div class="hp-r">${habitRings(hs, k, now)}</div>
        <h4>The last twelve weeks</h4><div class="hbars" role="img" aria-label="Habits done each week">${wk.map(([w, v], i) => `<span class="${i === 11 ? 'on' : ''}" data-tip="${esc(`${fmtDate(w, { day: false })} – ${fmtDate(addDays(w, 6), { day: false })}: ${v == null ? '–' : v + '%'}`)}"><i style="height:${v || 0}%"></i></span>`).join('')}</div><div class="hbar-l"><span>${fmtDate(wk[0][0], { day: false })}</span><span>now</span></div>
        <div class="hsays">${best ? say(best[0], 'Strongest this month', best[1] + '%') : ''}${low && low[1] < 80 ? say(low[0], 'Needs some care', low[1] + '%') : ''}</div></section></div>`;
  },
  mount(v) { if (habShown !== habN()) patch(v, VIEWS.habits.html()); }
};
