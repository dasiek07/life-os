'use strict';
/* ==========================================================================
   TASKS — quick add with natural language, priorities, tags, subtasks, notes
   task: { title, notes, pri(0-3), due(YYYY-MM-DD|''), s,e(HH:MM|''), tag, subs[{id,t,d}], done, doneAt }
   ========================================================================== */
const openTasks = () => all('task').filter(t => !t.done);
const isLate = t => !t.done && t.due && t.due < today();
function taskCmp(a, b) {
  const da = a.due || '9999', db = b.due || '9999';
  if (da !== db) return da < db ? -1 : 1;
  const pa = a.pri || 9, pb = b.pri || 9; if (pa !== pb) return pa - pb;
  const sa = a.s || '99', sb = b.s || '99'; if (sa !== sb) return sa < sb ? -1 : 1;
  return (a.created || 0) - (b.created || 0);
}
const tasksDueToday = () => { const k = today(); return openTasks().filter(t => t.due && t.due <= k).sort(taskCmp); };
const doneOn = k => all('task').filter(t => t.done && t.doneAt && keyOf(t.doneAt) === k).sort((a, b) => b.doneAt - a.doneAt);

/* ---------- natural language: "lab report tomorrow 14:00 !1 #physics" ---------- */
const WD = { sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6 };
const MO = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };
const MONRE = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
function mkDate(y, m, d) { const t = new Date(y, m, d, 12); return t.getMonth() === m && t.getDate() === d ? dkey(t) : null; }
function futureDate(m, d) { const t = today(), y = new Date().getFullYear(); let k = mkDate(y, m, d); if (k && k < t) k = mkDate(y + 1, m, d); return k; }
function parseTask(str) {
  let s = ' ' + str + ' ';
  const o = { pri: 0, tag: '', due: '', s: '', e: '', rep: '' };
  s = s.replace(/\severy\s+(day|weekday|week|month|(\d{1,2})\s*days?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)(?=\s)/i, (m, w, n) => {
    w = w.toLowerCase();
    if (n) o.rep = +n > 0 ? 'd' + (+n) : ''; else if (w === 'day') o.rep = 'daily'; else if (w === 'weekday') o.rep = 'weekdays'; else if (w === 'week') o.rep = 'weekly'; else if (w === 'month') o.rep = 'monthly';
    else { o.rep = 'weekly'; o.due = addDays(today(), (WD[w] - parseKey(today()).getDay() + 7) % 7); }
    return ' ';
  });
  s = s.replace(/\s!([1-3])(?=\s)/, (m, p) => { o.pri = +p; return ' '; });
  s = s.replace(/\s#([\p{L}\p{N}_-]+)(?=\s)/u, (m, t) => { o.tag = t.toLowerCase(); return ' '; });
  s = s.replace(/\s(?:at\s+)?(\d{1,2}):(\d{2})(?:\s*(?:-|–|—|to)\s*(\d{1,2}):(\d{2}))?(?=\s)/i, (m, h, mi, h2, m2) => {
    if (+h > 23 || +mi > 59) return m;
    o.s = pad(+h) + ':' + mi;
    if (h2 != null && +h2 < 24 && +m2 < 60) o.e = pad(+h2) + ':' + m2;
    return ' ';
  });
  if (!o.s) s = s.replace(/\sat\s+(\d{1,2})(?=\s)/i, (m, h) => { if (+h > 23) return m; o.s = pad(+h) + ':00'; return ' '; });
  const t = today();
  const rules = [
    [/\s(today|tod)(?=\s)/i, () => t],
    [/\s(tomorrow|tmrw?|tmr)(?=\s)/i, () => addDays(t, 1)],
    [/\sin\s+(\d{1,3})\s*(d|days?|w|weeks?)(?=\s)/i, (m, n, u) => addDays(t, +n * (/^w/i.test(u) ? 7 : 1))],
    [/\snext\s+week(?=\s)/i, () => addDays(weekStart(t), 7)],
    [/\s(?:on\s+)?(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|saturday|sunday)(?=\s)/i, (m, d) => {
      const i = WD[d.toLowerCase()]; const c = parseKey(t).getDay(); return addDays(t, (i - c + 7) % 7); }],
    [/\s(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?=\s)/, (m, dd, mm, yy) => yy ? mkDate(+yy, +mm - 1, +dd) : futureDate(+mm - 1, +dd)],
    [new RegExp('\\s(\\d{1,2})\\s+(' + MONRE + ')(?=\\s)', 'i'), (m, dd, mo) => futureDate(MO[mo.toLowerCase()], +dd)],
    [new RegExp('\\s(' + MONRE + ')\\s+(\\d{1,2})(?=\\s)', 'i'), (m, mo, dd) => futureDate(MO[mo.toLowerCase()], +dd)],
  ];
  for (const [re, fn] of rules) {
    if (o.due) break;
    s = s.replace(re, (...a) => { const v = fn(...a); if (v) { o.due = v; return ' '; } return a[0]; });
  }
  if (o.rep && !o.due) { o.due = t; while (o.rep === 'weekdays' && [0, 6].includes(parseKey(o.due).getDay())) o.due = addDays(o.due, 1); }
  o.title = s.replace(/\s+/g, ' ').trim();
  return o;
}
const PRI = { 1: 'High', 2: 'Medium', 3: 'Low' };
const REPT = { daily: 'every day', weekdays: 'weekdays', weekly: 'every week', monthly: 'every month' };
for (let i = 2; i < 100; i++) REPT['d' + i] = `every ${i} days`;
REPT.d1 = 'every day';
function nextDue(rep, due) {
  const k = today(), step = d => { if (rep === 'weekly') return addDays(d, 7); if (rep === 'monthly') { const x = parseKey(d), day = +due.slice(8), y = x.getFullYear(), m = x.getMonth() + 1; return dkey(new Date(y, m, Math.min(day, daysInMonth(y, m)), 12)); } return addDays(d, rep[0] === 'd' && rep !== 'daily' ? +rep.slice(1) : 1); };
  let d = due || k; do { d = step(d); } while (d <= k || (rep === 'weekdays' && [0, 6].includes(parseKey(d).getDay()))); return d;
}
const newTask = p => add('task', { title: p.title, notes: '', pri: p.pri, due: p.due, s: p.s, e: p.e, tag: p.tag, rep: p.rep || '', subs: [], done: false, doneAt: 0 });
function parseChips(p) {
  const c = [];
  if (p.due) c.push(`<span class="pc">${relDay(p.due)}</span>`);
  if (p.s) c.push(`<span class="pc">${p.s}${p.e ? '–' + p.e : ''}</span>`);
  if (p.rep) c.push(`<span class="pc">↻ ${REPT[p.rep]}</span>`);
  if (p.pri) c.push(`<span class="pc p${p.pri}">${PRI[p.pri]} priority</span>`);
  if (p.tag) c.push(`<span class="pc">#${esc(p.tag)}</span>`);
  return c.join('');
}
INPUT['task-preview'] = el => {
  const box = el.form && el.form.nextElementSibling;
  if (!box || !box.classList.contains('qprev')) return;
  const p = parseTask(el.value);
  box.innerHTML = el.value.trim() ? parseChips(p) : '';
};
FORM['task-add'] = f => {
  const i = f.querySelector('input'), v = i.value.trim();
  if (!v) return false;
  const p = parseTask(v);
  if (!p.title) { toast('Give the task a name'); return false; }
  if (!p.due && f.dataset.default) p.due = f.dataset.default === 'today' ? today() : f.dataset.default;
  if (!p.tag && f.dataset.tag) p.tag = f.dataset.tag;
  newTask(p);
  i.value = '';
  const box = f.nextElementSibling; if (box && box.classList.contains('qprev')) box.innerHTML = '';
  if (p.due && p.due !== today()) toast(`Added for ${relDay(p.due)}`);
};

/* ---------- rows ---------- */
function taskMeta(t, o = {}) {
  const m = [];
  if (t.done && t.doneAt) m.push(`<span>done ${relDay(keyOf(t.doneAt)).toLowerCase()} ${hm(t.doneAt)}</span>`);
  else if (t.due && !(o.home && t.due === today()) && !(o.by === 'date' && (t.due === today() || t.due === addDays(today(), 1)))) m.push(`<span class="${isLate(t) ? 'late' : ''}">${isLate(t) ? 'overdue · ' : ''}${relDay(t.due)}</span>`);
  if (o.by !== 'pri' && t.pri && !t.done) m.push(`<span class="pf p${t.pri}">${PRI[t.pri]}</span>`);
  if (t.rep) m.push(`<span title="Comes back">↻ ${REPT[t.rep]}</span>`);
  if (t.s) m.push(`<span>${t.s}${t.e ? '–' + t.e : ''}</span>`);
  if (t.tag && o.by !== 'tag') m.push(`<span>#${esc(t.tag)}</span>`);
  const subs = t.subs || [];
  if (subs.length) m.push(`<span>${subs.filter(x => x.d).length}/${subs.length} steps</span>`);
  if (t.notes) m.push('<span>notes</span>');
  return m.join('<em>·</em>');
}
function taskRow(t, o = {}) {
  const meta = taskMeta(t, o), k = today();
  return `<div class="task ${o.card ? 'tcard2' : ''} p${t.pri || 0} ${t.done ? 'done' : ''}" data-act="task-open" data-id="${t.id}" ${t.done ? '' : 'data-drag="task"'}>
    <button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button>
    <div class="tt"><span class="tn">${esc(t.title)}</span>${meta && !o.bare ? `<span class="tm">${meta}</span>` : ''}</div>
    ${t.done ? '' : `<div class="tq"><button class="ic" data-act="focus-now" data-id="${t.id}" title="Start focusing on it">▶</button><button class="ic" data-act="task-due" data-id="${t.id}" data-v="${t.due === k ? 'tomorrow' : 'today'}">${t.due === k ? 'Tomorrow' : 'Today'}</button></div>`}
  </div>`;
}
const group = (label, rows, cls = '') => rows ? `<div class="grp ${cls}"><div class="gl">${label}</div>${rows}</div>` : '';

ACT['task-toggle'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  if (t.done) { upd(t.id, { done: false, doneAt: 0 }); return; }
  const before = { ...t };
  let nx = null;
  if (t.rep) nx = add('task', { title: t.title, notes: t.notes || '', pri: t.pri || 0, due: nextDue(t.rep, t.due), s: t.s || '', e: t.e || '', tag: t.tag || '', rep: t.rep, subs: (t.subs || []).map(s => ({ ...s, d: false })), done: false, doneAt: 0 });
  upd(t.id, { done: true, doneAt: Date.now(), rep: '' });
  const left = tasksDueToday().length;
  toast(nx ? `Done · back ${relDay(nx.due)}` : left ? `Done · ${plural(left, 'task')} left today` : 'Done · today is clear', () => { restore(before); if (nx) remove(nx.id); render(false); });
  // let the tick be seen before the row leaves the list
  const row = !drawer && el.closest('.task');
  if (row) { row.classList.add('done', 'leaving'); setTimeout(softRender, 320); return false; }
};
ACT['task-open'] = el => {
  // on the Tasks tab the details open beside the list, everywhere else in the side panel
  if (route !== 'tasks' || innerWidth <= 1100) return openDrawer('task', el.dataset.id);
  L.tsel = el.dataset.id; saveL();
};
ACT['task-due'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  const v = el.dataset.v, k = today();
  const due = v === 'today' ? k : v === 'tomorrow' ? addDays(k, 1) : v === 'week' ? addDays(weekStart(k), 7) : '';
  upd(t.id, { due });
  if (!drawer) toast(due ? 'Moved to ' + relDay(due).toLowerCase() : 'No date', () => { restore(t); render(false); });
};
CHANGE['task-rep'] = el => { const t = R(el.dataset.id); if (!t) return false; upd(t.id, { rep: el.value, due: el.value && !t.due ? today() : t.due }); };
ACT['focus-now'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  if (active()) tmFinish(Date.now(), true);
  T.label = t.title; T.taskId = t.id; T.cat = typeFor(t.title) || T.cat; tmStart(); toast('Focusing on “' + t.title + '”');
};
ACT['task-pri'] = el => { upd(el.dataset.id, { pri: +el.dataset.v }); };
ACT['task-del'] = el => {
  const r = remove(el.dataset.id); if (!r) return false;
  if (drawer) closeDrawer(); else render(false);
  toast('Task deleted', () => { restore(r); render(false); });
  return false;
};
ACT['sub-toggle'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  upd(t.id, { subs: (t.subs || []).map(s => s.id === el.dataset.s ? { ...s, d: !s.d } : s) });
};
ACT['sub-del'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  upd(t.id, { subs: (t.subs || []).filter(s => s.id !== el.dataset.s) });
};
FORM['sub-add'] = f => {
  const t = R(f.dataset.id), i = f.querySelector('input'), v = i.value.trim();
  if (!t || !v) return false;
  upd(t.id, { subs: [...(t.subs || []), { id: uid(), t: v, d: false }] });
  i.value = '';
};
let saveTT = {};
const later = (key, fn) => { if (saveTT[key]) clearTimeout(saveTT[key].t); saveTT[key] = { fn, t: setTimeout(() => { delete saveTT[key]; fn(); }, 250) }; pending = true; };
// save what is still waiting right now (before a redraw or before the app closes)
function flushLater() { const w = saveTT; saveTT = {}; for (const k in w) { clearTimeout(w[k].t); w[k].fn(); } }
INPUT['task-title'] = el => later('tt' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { title: v }); });
INPUT['task-notes'] = el => later('tn' + el.dataset.id, () => upd(el.dataset.id, { notes: el.value }));
INPUT['task-tag'] = el => later('tg' + el.dataset.id, () => upd(el.dataset.id, { tag: el.value.replace(/^#/, '').trim().toLowerCase() }));
CHANGE['task-date'] = el => { upd(el.dataset.id, { due: el.value || '' }); };
CHANGE['task-time'] = el => { upd(el.dataset.id, { [el.dataset.f]: el.value || '' }); };

DRAWERS.task = id => {
  const t = R(id); if (!t) return null;
  const subs = t.subs || [], k = today(), sd = subs.filter(s => s.d).length;
  const when = !t.due ? 'none' : t.due === k ? 'today' : t.due === addDays(k, 1) ? 'tomorrow' : t.due === addDays(weekStart(k), 7) ? 'week' : '';
  const chip = (v, l) => `<button class="pill ${when === v ? 'on' : ''}" data-act="task-due" data-id="${t.id}" data-v="${v}">${l}</button>`;
  const pr = [[0, 'None'], [3, 'Low'], [2, 'Medium'], [1, 'High']].map(([p, l]) => `<button class="seg ${(t.pri || 0) === p ? 'on' : ''} ${p === 1 ? 'p1' : ''}" data-act="task-pri" data-id="${t.id}" data-v="${p}">${l}</button>`).join('');
  const tags = [...new Set(all('task').map(x => x.tag).filter(Boolean))].filter(x => x !== t.tag).slice(0, 8);
  const status = t.done ? `Done ${fmtDate(keyOf(t.doneAt || Date.now()))}` : isLate(t) ? '<b>Overdue</b>' : t.due ? relDay(t.due) : 'No date';
  return `<div class="dr-head"><span class="dr-kicker">${status} · added ${fmtDate(keyOf(t.created || Date.now()))}</span><button class="close" data-act="drawer-close" aria-label="Close">Esc</button></div>
  <div class="dtitle ${t.done ? 'done' : ''}"><button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button><textarea id="dTitle" class="one-line" rows="1" data-in="task-title" data-id="${t.id}" aria-label="Title">${esc(t.title)}</textarea></div>
  <div class="dsec"><h4>When</h4>
    <div class="quick">${chip('today', 'Today')}${chip('tomorrow', 'Tomorrow')}${chip('week', 'Next week')}${chip('none', 'Someday')}</div>
    <div class="dwhen"><input type="date" data-ch="task-date" data-id="${t.id}" value="${t.due || ''}" aria-label="Date"><input type="time" data-ch="task-time" data-f="s" data-id="${t.id}" value="${t.s || ''}" aria-label="Start"><i>–</i><input type="time" data-ch="task-time" data-f="e" data-id="${t.id}" value="${t.e || ''}" aria-label="End"></div>
    <select class="tsel wide" data-ch="task-rep" data-id="${t.id}" aria-label="Repeat">${[['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['monthly', 'Every month'], ...(t.rep && t.rep[0] === 'd' && t.rep !== 'daily' ? [[t.rep, REPT[t.rep]]] : [])].map(([v, l]) => `<option value="${v}" ${(t.rep || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <small class="dhint">Give it a time and it appears on your day orbit.${timeOnTask(t) ? ` You have spent ${dur(timeOnTask(t))} on it so far.` : ''}</small>
  </div>
  <div class="dsec"><h4>Priority</h4><div class="segs">${pr}</div></div>
  <div class="dsec"><h4>Tag</h4>
    <div class="dtag"><span>#</span><input id="dTag" data-in="task-tag" data-id="${t.id}" value="${esc(t.tag || '')}" placeholder="study, robot, home…" autocomplete="off" aria-label="Tag"></div>
    ${tags.length ? `<div class="quick">${tags.map(x => `<button class="tg" data-act="task-tagset" data-id="${t.id}" data-v="${esc(x)}">#${esc(x)}</button>`).join('')}</div>` : ''}
  </div>
  <div class="dsec"><h4>Steps ${subs.length ? `<small>${sd} of ${subs.length}</small>` : ''}</h4>
    ${subs.length ? `<i class="mbar2"><i style="width:${sd / subs.length * 100}%"></i></i>` : ''}
    <div class="subs">${subs.map(s => `<div class="sub ${s.d ? 'done' : ''}"><button class="chk sm" data-act="sub-toggle" data-id="${t.id}" data-s="${s.id}" aria-label="Toggle step"></button><span>${esc(s.t)}</span><button class="x" data-act="sub-del" data-id="${t.id}" data-s="${s.id}" aria-label="Remove step">×</button></div>`).join('')}</div>
    <form class="adder" data-form="sub-add" data-id="${t.id}"><input id="dSub" placeholder="Break it into a step…" autocomplete="off"><button class="plus" aria-label="Add step">+</button></form>
  </div>
  <div class="dsec grow"><h4>Notes</h4><textarea id="dNotes" class="dnotes" data-in="task-notes" data-id="${t.id}" placeholder="Links, details, thoughts…">${esc(t.notes || '')}</textarea></div>
  <div class="dr-foot">
    <button class="btn ${t.done ? '' : 'primary'}" data-act="task-toggle" data-id="${t.id}">${t.done ? 'Mark as not done' : 'Complete task'}</button>
    <button class="btn" data-act="focus-task" data-id="${t.id}">Focus on it</button>
    <button class="btn danger" data-act="task-del" data-id="${t.id}">Delete</button>
  </div>`;
};
ACT['task-tagset'] = el => { upd(el.dataset.id, { tag: el.dataset.v }); };
ACT['focus-task'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  ACT['focus-now'](el); closeDrawer(); go(isVis('focus') ? 'focus' : 'today'); return false;
};

/* ---------- home card ---------- */
function tasksCard() {
  const k = today(), due = tasksDueToday();
  const late = due.filter(isLate), now = due.filter(t => t.due === k);
  const anytime = openTasks().filter(t => !t.due).sort(taskCmp);
  const done = doneOn(k);
  let body = group('Overdue', late.map(t => taskRow(t, { home: 1 })).join(''), 'late') + group(late.length ? 'Today' : '', now.map(t => taskRow(t, { home: 1 })).join(''));
  if (!late.length && !now.length) body += empty('Nothing due today. Pick something below or add a task.');
  if (anytime.length) body += group('Anytime', anytime.slice(0, 5).map(t => taskRow(t, { home: 1 })).join('') + (anytime.length > 5 ? `<button class="more" data-act="go" data-v="tasks">+${anytime.length - 5} more in Tasks</button>` : ''));
  if (done.length) body += `<button class="more" data-act="tl-done-toggle">${L.hDone ? 'Hide' : 'Show'} done today (${done.length})</button>` + (L.hDone ? done.map(t => taskRow(t, { home: 1 })).join('') : '');
  return `<section class="card h-tasks">
    <div class="ch"><h2>Tasks</h2><span class="meta">${done.length} of ${done.length + due.length} done today</span></div>
    <form class="adder" data-form="task-add" data-default="today"><input id="qTask" data-quick data-in="task-preview" placeholder="Add a task… e.g. lab report fri 14:00 !1" autocomplete="off"><button class="plus" aria-label="Add task">+</button></form>
    <div class="qprev"></div>
    <div class="list" data-scroll="htasks">${body}</div>
  </section>`;
}
ACT['tl-done-toggle'] = () => { L.hDone = !L.hDone; saveL(); };

/* ---------- Tasks tab: a week of planets, the list for the one you pick, the details beside it ----------
   L.tb = which planet: a date, or late | later | none | all | done */
const bucketOf = t => { const k = today(); return !t.due ? 'none' : t.due < k ? 'late' : t.due > addDays(k, 6) ? 'later' : t.due; };
const tbNow = () => { const b = L.tb, k = today(); return ['late', 'later', 'none', 'all', 'done'].includes(b) ? b : b && b >= k && b <= addDays(k, 6) ? b : k; };
// how long the timed tasks and plan blocks of a day take together
const plannedMin = k => blocksFor(k).reduce((a, b) => a + Math.max(0, b.b - b.a), 0);
function planet(id, name, sub, l, o = {}) {
  const n = l.length, hi = l.filter(t => t.pri === 1).length, dn = o.done || 0, p = n + dn ? dn / (n + dn) * 100 : 0;
  return `<button class="plt ${tbNow() === id ? 'on' : ''} ${n ? '' : 'nil'} ${o.cls || ''}" data-act="tbk" data-v="${id}" ${o.to != null ? `data-drop="task-due" data-to="${o.to}"` : ''} data-tip="${esc(`${plural(n, 'task')}${hi ? ` · ${hi} high priority` : ''}${dn ? ` · ${dn} done` : ''}${o.plan ? ` · ${dur(o.plan)} planned` : ''}`)}">
    <span class="orb" style="--s:${n ? Math.min(58, 30 + n * 4) : 14}px;--p:${p.toFixed(0)}%"><b>${n || ''}</b></span><strong>${name}</strong><small>${sub}</small></button>`;
}
function ribbon() {
  const k = today(), g = {}; openTasks().forEach(t => { const b = bucketOf(t); (g[b] = g[b] || []).push(t); });
  let h = '';
  if (g.late) h += planet('late', 'Overdue', 'needs a new day', g.late, { cls: 'late' });
  for (let i = 0; i < 7; i++) { const d = addDays(k, i); h += planet(d, i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY3[parseKey(d).getDay()], fmtDate(d, { day: false }), g[d] || [], { to: d, cls: i ? '' : 'td', done: i ? 0 : doneOn(k).length, plan: plannedMin(d) }); }
  h += '<i class="psep"></i>' + planet('later', 'Later', 'after ' + fmtDate(addDays(k, 6), { day: false }), g.later || [], { to: addDays(k, 7) }) + planet('none', 'Someday', 'no date', g.none || [], { to: '' });
  return `<section class="card tkr"><div class="orbline"></div>${h}</section>`;
}
function tkRow(t, sel) {
  const subs = t.subs || [], sd = subs.filter(s => s.d).length, k = today(), spent = timeOnTask(t), b = tbNow();
  const meta = [t.done ? `done ${hm(t.doneAt)}` : (b === 'all' || b === 'later' || b === 'late' || isLate(t)) && t.due ? (isLate(t) ? 'was due ' : '') + relDay(t.due) : '', t.rep ? '↻ ' + REPT[t.rep] : '', t.tag ? '#' + esc(t.tag) : '', spent ? dur(spent) + ' spent' : '', t.notes ? 'notes' : ''].filter(Boolean).join('<em>·</em>');
  return `<div class="task tk p${t.pri || 0} ${t.done ? 'done' : ''} ${sel ? 'sel' : ''}" data-act="task-open" data-id="${t.id}" ${t.done ? '' : 'data-drag="task"'}>
    <button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button>
    <div class="tt"><span class="tn">${esc(t.title)}</span>${meta ? `<span class="tm">${meta}</span>` : ''}</div>
    ${subs.length ? `<span class="stp" data-tip="${sd} of ${subs.length} steps"><i style="width:${sd / subs.length * 100}%"></i></span>` : ''}
    ${t.s ? `<b class="tkt">${t.s}${t.e ? '–' + t.e : ''}</b>` : ''}
    ${t.done ? '' : `<div class="tq"><button class="ic" data-act="focus-now" data-id="${t.id}" title="Start focusing on it">▶ Focus</button><button class="ic" data-act="task-due" data-id="${t.id}" data-v="${t.due === k ? 'tomorrow' : 'today'}">${t.due === k ? 'Tomorrow' : 'Today'}</button></div>`}
  </div>`;
}
VIEWS.tasks = {
  html() {
    const k = today(), b = tbNow(), q = (L.tq || '').trim().toLowerCase(), isDay = /^\d/.test(b), open = openTasks().sort(taskCmp);
    const hit = t => (t.title + ' ' + (t.notes || '') + ' #' + (t.tag || '') + ' ' + (t.subs || []).map(s => s.t).join(' ')).toLowerCase().includes(q);
    // searching looks everywhere, whatever planet is open
    let pool = q ? all('task').filter(hit).sort((x, y) => !!x.done - !!y.done || taskCmp(x, y)).slice(0, 80) : b === 'done' ? all('task').filter(t => t.done).sort((x, y) => (y.doneAt || 0) - (x.doneAt || 0)).slice(0, 120) : b === 'all' ? open : open.filter(t => bucketOf(t) === b);
    if (!q && b === k) pool = [...open.filter(isLate), ...pool];
    const tags = {}; pool.forEach(t => { if (t.tag) tags[t.tag] = (tags[t.tag] || 0) + 1; });
    const tf = tags[L.ttag] ? L.ttag : ''; if (tf) pool = pool.filter(t => t.tag === tf);
    const done = !q && b === k ? doneOn(k).filter(t => !tf || t.tag === tf) : [];
    const shown = [...pool, ...(L.tkDone ? done : [])], sel = shown.find(t => t.id === L.tsel) || shown[0] || null;
    const rows = l => l.map(t => tkRow(t, sel && t.id === sel.id)).join(''), sec = (n, l, x = '') => l.length ? `<div class="grp"><div class="gl">${n}${x}</div>${rows(l)}</div>` : '';
    let body;
    if (q) body = rows(pool);
    else if (b === 'done') { const by = {}; pool.forEach(t => { const d = keyOf(t.doneAt || t.u); (by[d] = by[d] || []).push(t); }); body = Object.keys(by).map(d => sec(relDay(d), by[d])).join(''); }
    else if (b === 'all') body = [['Overdue', t => t.due && t.due < k], ['Today', t => t.due === k], ['Tomorrow', t => t.due === addDays(k, 1)], ['Next 7 days', t => t.due > addDays(k, 1) && t.due <= addDays(k, 6)], ['Later', t => t.due > addDays(k, 6)], ['Someday', t => !t.due]].map(([n, f]) => sec(n, pool.filter(f))).join('');
    else if (isDay) {
      const late = pool.filter(isLate), on = pool.filter(t => !isLate(t)), timed = on.filter(t => t.s).sort((x, y) => x.s.localeCompare(y.s)), rest = on.filter(t => !t.s);
      body = sec('Overdue', late, '<button class="link" data-act="late-today">Move all to today</button>') + sec('At a set time', timed) + sec(late.length || timed.length ? 'Any time' : '', rest);
    } else body = rows(pool);
    if (!body) body = `<div class="tk0"><span class="orb" style="--s:54px;--p:0%"></span><b>${q ? 'Nothing matches' : b === k ? 'Today is clear' : b === 'done' ? 'Nothing finished yet' : 'Nothing here'}</b><small>${q ? 'Try another word.' : b === 'done' ? 'Completed tasks collect here.' : 'Type a task above, or drag one onto this planet.'}</small></div>`;
    if (done.length) body += `<button class="more" data-act="tk-done">${L.tkDone ? 'Hide' : 'Show'} ${done.length} done today</button>${L.tkDone ? rows(done) : ''}`;
    const title = q ? 'Search' : b === 'late' ? 'Overdue' : b === 'later' ? 'Later' : b === 'none' ? 'Someday' : b === 'all' ? 'Everything' : b === 'done' ? 'Completed' : relDay(b);
    const pl = isDay ? plannedMin(b) : 0, sub = q ? plural(pool.length, 'result') : [isDay && relDay(b) !== fmtDate(b) ? fmtDate(b) : '', b === 'done' ? '' : plural(pool.length, 'task'), pl ? dur(pl) + ' planned' : ''].filter(Boolean).join(' · ');
    return `<div class="tk-page">${ribbon()}
      <section class="card tkl"><div class="ch"><div class="tkh"><h2>${esc(title)}</h2><span class="meta">${sub}</span></div>
          <div class="ttools"><input class="search" id="tSearch" data-in="tsearch" placeholder="Search all tasks…" value="${esc(L.tq || '')}" autocomplete="off"><button class="ic ${b === 'all' ? 'on' : ''}" data-act="tbk" data-v="all">Everything</button><button class="ic ${b === 'done' ? 'on' : ''}" data-act="tbk" data-v="done">Completed</button></div></div>
        <form class="adder" data-form="task-add" data-default="${isDay ? b : b === 'later' ? addDays(k, 7) : ''}" data-tag="${esc(tf)}"><input id="qTask2" data-quick data-in="task-preview" placeholder="${isDay ? 'Add a task for ' + esc(relDay(b).toLowerCase() === 'today' || relDay(b).toLowerCase() === 'tomorrow' ? relDay(b).toLowerCase() : relDay(b)) : 'Add a task'}… e.g. lab report 14:00 !1 #physics" autocomplete="off"><button class="plus" aria-label="Add task">+</button></form><div class="qprev"></div>
        ${Object.keys(tags).length > 1 ? `<div class="tags tkt-row">${Object.keys(tags).sort((x, y) => tags[y] - tags[x]).slice(0, 9).map(t => `<button class="tg ${tf === t ? 'on' : ''}" data-act="ttag" data-v="${esc(t)}">#${esc(t)} <i>${tags[t]}</i></button>`).join('')}</div>` : ''}
        <div class="list" data-scroll="tk-${esc(b)}">${body}</div></section>
      <aside class="card tkd">${sel ? `<div class="dr-in" id="tkd-${esc(sel.id)}" data-scroll="tkd">${DRAWERS.task(sel.id)}</div>` : '<div class="tk0"><b>Pick a task</b><small>Its steps, notes and dates show here.</small></div>'}</aside>
    </div>`;
  }
};
ACT.tbk = el => { L.tb = el.dataset.v; L.tq = ''; const s = $('#tSearch'); if (s) s.value = ''; saveL(); };
ACT.ttag = el => { L.ttag = L.ttag === el.dataset.v ? '' : el.dataset.v; saveL(); };
ACT['tk-done'] = () => { L.tkDone = !L.tkDone; saveL(); };
INPUT.tsearch = el => { L.tq = el.value; saveL(); render(false); };
ACT['late-today'] = () => {
  const l = openTasks().filter(isLate).map(t => ({ ...t })), k = today(); l.forEach(t => upd(t.id, { due: k }));
  toast(`${plural(l.length, 'task')} moved to today`, () => { l.forEach(restore); render(false); });
};
const dropUpd = (id, f, msg) => { const t = R(id); if (!t) return; const b = { ...t }; upd(id, f); toast(msg, () => { restore(b); render(false); }); };
DROP['task-due'] = (id, to) => { if ((R(id) || {}).due !== to) dropUpd(id, { due: to }, to ? 'Moved to ' + relDay(to).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/, s => s[0].toUpperCase() + s.slice(1)) : 'Moved to someday'); };
DROP['task-dial'] = (id, to, e, el) => { const m = dialMin(el, e); dropUpd(id, { due: today(), s: fromMin(m), e: fromMin(Math.min(1439, m + 60)) }, 'Planned for ' + fromMin(m)); };
