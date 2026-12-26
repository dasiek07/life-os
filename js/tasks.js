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
// Polish words become the English ones the rules below understand
const PLW = [[/dzi[sś]|dzisiaj/, 'today'], [/jutro/, 'tomorrow'], [/pojutrze/, 'in 2 days'], [/za tydzie[nń]/, 'in 7 days'], [/za miesi[aą]c/, 'in 30 days'], [/za (\d{1,3}) (?:dni|dzie[nń])/, 'in $1 days'], [/za (\d{1,2}) tygodni[ea]?/, 'in $1 weeks'], [/w przysz[lł]ym tygodniu/, 'next week'],
  [/codziennie|co dzie[nń]|ka[zż]dego dnia/, 'every day'], [/w dni robocze|co dzie[nń] roboczy/, 'every weekday'], [/co tydzie[nń]/, 'every week'], [/co miesi[aą]c/, 'every month'], [/co (\d{1,2}) dni/, 'every $1 days'],
  ...[['mon', 'poniedzia[lł]ek|pon\\.?|pn\\.?'], ['tue', 'wtorek|wt\\.?'], ['wed', '[sś]rod[aeę]|[sś]r\\.?'], ['thu', 'czwartek|czw\\.?'], ['fri', 'pi[aą]tek|pt\\.?'], ['saturday', 'sobot[aeę]|sob\\.?'], ['sunday', 'niedziel[aeę]|niedz\\.?|ndz\\.?']].flatMap(([e, p]) => [[new RegExp('(?:co|w ka[zż]d[ayą]) (?:' + p + ')'), 'every ' + e], [new RegExp('(?:we? )?(?:' + p + ')'), e]]),
  [/o (\d{1,2}:\d{2}) do (\d{1,2}:\d{2})/, '$1-$2'], [/(\d{1,2}:\d{2}) do (\d{1,2}:\d{2})/, '$1-$2'], [/o (\d{1,2}(?::\d{2})?)/, 'at $1'],
  ...['sty(?:cznia)?', 'lut(?:ego)?', 'mar(?:ca)?', 'kwi(?:etnia)?', 'maja?', 'cze(?:rwca)?', 'lip(?:ca)?', 'sie(?:rpnia)?', 'wrz(?:e[sś]nia)?', 'pa[zź](?:dziernika)?', 'lis(?:topada)?', 'gru(?:dnia)?'].map((p, i) => [new RegExp('(\\d{1,2}) ' + p), '$1 ' + ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][i]])].map(([r, t]) => [new RegExp('(?<=\\s)' + r.source + '(?=\\s)', 'i'), t]);
const plWords = s => PL ? PLW.reduce((a, [r, t]) => a.replace(r, t), s.replace(/\s+/g, ' ')) : s;
function parseTask(str) {
  let s = plWords(' ' + str + ' ');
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
const PRI = PL ? { 1: 'Wysoki', 2: 'Średni', 3: 'Niski' } : { 1: 'High', 2: 'Medium', 3: 'Low' };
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
  // on the Tasks tab a task opens right where it is, everywhere else in the side panel
  if (route !== 'tasks' || innerWidth <= 1100) return openDrawer('task', el.dataset.id);
  L.tsel = L.tsel === el.dataset.id ? '' : el.dataset.id; saveL();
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
  T.label = t.title; T.taskId = t.id; T.cat = typeFor(t.title) || T.cat; tmStart(); toast('Focusing on “' + mk(t.title) + '”');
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

/* ---------- Tasks tab: today on the left, everything coming up on the right ----------
   One field adds, one click opens a task right where it is, dragging moves it. */
const plannedMin = k => blocksFor(k).reduce((a, b) => a + Math.max(0, b.b - b.a), 0);
const WHEN = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'Next week'], ['none', 'No date']];
const whenKey = v => { const k = today(); return v === 'today' ? k : v === 'tomorrow' ? addDays(k, 1) : v === 'week' ? addDays(weekStart(k), 7) : ''; };
function taskPanel(t) {
  const subs = t.subs || [], sd = subs.filter(s => s.d).length, at = WHEN.find(w => whenKey(w[0]) === (t.due || '')), spent = timeOnTask(t);
  return `<div class="tk-x">
    <div class="tx-r"><span class="tx-l">When</span><div class="quick">${WHEN.map(([v, l]) => `<button class="pill ${at && at[0] === v ? 'on' : ''}" data-act="task-due" data-id="${t.id}" data-v="${v}">${l}</button>`).join('')}<input class="nin" type="date" data-ch="task-date" data-id="${t.id}" value="${t.due || ''}" aria-label="Date"></div></div>
    <div class="tx-r"><span class="tx-l">Time</span><div class="quick"><input class="nin" type="time" data-ch="task-time" data-f="s" data-id="${t.id}" value="${t.s || ''}" aria-label="Start"><i>–</i><input class="nin" type="time" data-ch="task-time" data-f="e" data-id="${t.id}" value="${t.e || ''}" aria-label="End">
      <select class="nin" data-ch="task-rep" data-id="${t.id}" aria-label="Repeat">${[['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['monthly', 'Every month'], ...(t.rep && t.rep[0] === 'd' && t.rep !== 'daily' ? [[t.rep, REPT[t.rep]]] : [])].map(([v, l]) => `<option value="${v}" ${(t.rep || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
    <div class="tx-r"><span class="tx-l">Priority</span><div class="quick"><div class="segs">${[[0, 'None'], [3, 'Low'], [2, 'Medium'], [1, 'High']].map(([p, l]) => `<button class="seg ${(t.pri || 0) === p ? 'on' : ''}" data-act="task-pri" data-id="${t.id}" data-v="${p}">${l}</button>`).join('')}</div><label class="txg">#<input data-in="task-tag" data-id="${t.id}" id="txTag" value="${esc(t.tag || '')}" placeholder="tag" autocomplete="off" aria-label="Tag"></label></div></div>
    <div class="tx-2"><div><h4>Steps ${subs.length ? `<small>${sd} of ${subs.length}</small>` : ''}</h4>
      <div class="subs">${subs.map(s => `<div class="sub ${s.d ? 'done' : ''}"><button class="chk sm" data-act="sub-toggle" data-id="${t.id}" data-s="${s.id}" aria-label="Toggle step"></button><span>${esc(s.t)}</span><button class="x" data-act="sub-del" data-id="${t.id}" data-s="${s.id}" aria-label="Remove step">×</button></div>`).join('')}</div>
      <form class="adder" data-form="sub-add" data-id="${t.id}"><input id="txSub" placeholder="Add a step…" autocomplete="off"><button class="plus" aria-label="Add step">+</button></form></div>
      <div><h4>Notes</h4><textarea id="txNotes" class="dnotes" data-in="task-notes" data-id="${t.id}" placeholder="Links, details, thoughts…">${esc(t.notes || '')}</textarea></div></div>
    <div class="tx-f"><button class="btn primary" data-act="focus-now" data-id="${t.id}">Start focusing</button>${spent ? `<span class="meta">${dur(spent)} spent so far</span>` : ''}<button class="btn ghost" data-act="task-del" data-id="${t.id}">Delete</button><button class="btn" data-act="task-open" data-id="${t.id}">Close</button></div>
  </div>`;
}
function tkRow(t, o = {}) {
  const subs = t.subs || [], sd = subs.filter(s => s.d).length, k = today(), open = L.tsel === t.id && !o.flat;
  const meta = [t.done && t.doneAt ? `done ${relDay(keyOf(t.doneAt)).toLowerCase()} ${hm(t.doneAt)}` : isLate(t) || o.date ? (isLate(t) ? 'was due ' : '') + (t.due ? relDay(t.due) : 'no date') : '', t.pri && !t.done ? `<span class="pf p${t.pri}">${PRI[t.pri]}</span>` : '', t.tag ? '#' + esc(t.tag) : '', subs.length ? `${sd} of ${subs.length} steps` : '', t.rep ? '↻ ' + REPT[t.rep] : '', t.notes ? 'notes' : ''].filter(Boolean).join('<em>·</em>');
  return `<div class="tkw ${open ? 'open' : ''}" id="tk-${esc(t.id)}"><div class="task tk p${t.pri || 0} ${t.done ? 'done' : ''}" data-act="task-open" data-id="${t.id}" ${t.done || open ? '' : 'data-drag="task"'}>
    <button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button>
    <div class="tt">${open ? `<input class="tni" id="txTitle" data-act="noop" data-in="task-title" data-id="${t.id}" value="${esc(t.title)}" aria-label="Title" autocomplete="off">` : `<span class="tn">${esc(t.title)}</span>`}${meta ? `<span class="tm">${meta}</span>` : ''}</div>
    ${t.s ? `<b class="tkt">${t.s}</b>` : ''}
    ${t.done || open ? '' : `<div class="tq"><button class="ic" data-act="focus-now" data-id="${t.id}" title="Start focusing on it">▶ Focus</button><button class="ic" data-act="task-due" data-id="${t.id}" data-v="${t.due === k ? 'tomorrow' : 'today'}">${t.due === k ? 'Tomorrow' : 'Today'}</button></div>`}
  </div>${open ? taskPanel(t) : ''}</div>`;
}
VIEWS.tasks = {
  html() {
    const k = today(), q = (L.tq || '').trim().toLowerCase(), open = openTasks().sort(taskCmp), tw = WHEN.some(w => w[0] === L.tw) ? L.tw : 'today';
    const tags = {}; open.forEach(t => { if (t.tag) tags[t.tag] = (tags[t.tag] || 0) + 1; });
    const tf = tags[L.ttag] ? L.ttag : '', ok = t => !tf || t.tag === tf;
    const late = open.filter(t => isLate(t) && ok(t)), now = open.filter(t => t.due === k && ok(t)).sort((a, b) => (a.s || '99').localeCompare(b.s || '99') || (a.pri || 9) - (b.pri || 9)), done = doneOn(k).filter(ok);
    const n = late.length + now.length, all1 = n + done.length, pl = plannedMin(k);
    const sec = (name, l, o = {}) => l.length || o.keep ? `<div class="grp" ${o.to != null ? `data-drop="task-due" data-to="${o.to}"` : ''}><div class="gl"><b>${name}</b>${o.sub ? `<small>${o.sub}</small>` : ''}${o.x || ''}</div>${l.map(t => tkRow(t, o)).join('')}</div>` : '';
    let left = sec('Overdue', late, { x: '<button class="link" data-act="late-today">Move all to today</button>' }) + (now.length ? sec(late.length ? 'Today' : '', now) : '');
    if (!n) left += `<div class="tk0">${ring(100, 84, 4, '✓')}<b>${done.length ? 'All done for today' : 'Nothing for today'}</b><small>${done.length ? 'Enjoy it, or pull something in from the right.' : 'Type above, or drag a task here from the right.'}</small></div>`;
    if (done.length) left += `<button class="more" data-act="tk-done">${L.tkDone ? 'Hide' : 'Show'} ${done.length} done today</button>${L.tkDone ? done.map(t => tkRow(t)).join('') : ''}`;
    let right, head = 'Coming up', sub;
    if (q) {
      const hit = t => (t.title + ' ' + (t.notes || '') + ' #' + (t.tag || '') + ' ' + (t.subs || []).map(s => s.t).join(' ')).toLowerCase().includes(q), res = all('task').filter(hit).sort((x, y) => !!x.done - !!y.done || (x.done ? (y.doneAt || 0) - (x.doneAt || 0) : taskCmp(x, y))).slice(0, 80);
      head = 'Results'; sub = plural(res.length, 'task'); right = res.map(t => tkRow(t, { date: 1, flat: t.due && t.due <= k && !t.done })).join('') || empty('Nothing matches. Try another word.');
    } else if (L.tDone) {
      const l = all('task').filter(t => t.done && ok(t)).sort((x, y) => (y.doneAt || 0) - (x.doneAt || 0)), by = {}; l.slice(0, 120).forEach(t => { const d = keyOf(t.doneAt || t.u); (by[d] = by[d] || []).push(t); });
      head = 'Completed'; sub = plural(l.length, 'task'); right = Object.keys(by).map(d => sec(relDay(d), by[d])).join('') || empty('Completed tasks collect here.');
    } else {
      const f = open.filter(t => (!t.due || t.due > k) && ok(t)); sub = plural(f.length, 'task'); right = '';
      for (let i = 1; i < 7; i++) { const d = addDays(k, i), l = f.filter(t => t.due === d); right += sec(i === 1 ? 'Tomorrow' : DAYS[parseKey(d).getDay()], l, { to: d, sub: fmtDate(d, { day: false }), keep: i === 1 }); }
      right += sec('Later', f.filter(t => t.due > addDays(k, 6)), { to: addDays(k, 7), date: 1 }) + sec('No date', f.filter(t => !t.due), { to: '', sub: 'whenever you like', keep: 1 });
    }
    const top = Object.keys(tags).sort((x, y) => tags[y] - tags[x]).slice(0, 7);
    return `<div class="tkp">
      <section class="card tp-a"><form class="adder" data-form="task-add" data-default="${tw === 'none' ? '' : whenKey(tw)}" data-tag="${esc(tf)}"><input id="qTask2" data-quick data-in="task-preview" placeholder="What needs doing?" autocomplete="off"><div class="segs tp-w" role="group" aria-label="Add it to">${WHEN.map(([v, l]) => `<button type="button" class="seg ${tw === v ? 'on' : ''}" data-act="t-when" data-v="${v}">${l}</button>`).join('')}</div><button class="btn primary">Add task</button></form><div class="qprev"></div></section>
      <section class="card tp-l" data-drop="task-due" data-to="${k}"><div class="ch">${ring(all1 ? done.length / all1 * 100 : 0, 46, 4, String(n))}<div class="tph"><h2>Today</h2><span class="meta">${[n ? plural(n, 'task') + ' left' : '', done.length ? done.length + ' done' : '', pl ? dur(pl) + ' planned' : ''].filter(Boolean).join(' · ') || fmtDate(k)}</span></div>
          ${top.length > 1 ? `<div class="tags tp-t"><button class="tg ${tf ? '' : 'on'}" data-act="ttag" data-v="">All</button>${top.map(t => `<button class="tg ${tf === t ? 'on' : ''}" data-act="ttag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}</div>
        <div class="list" data-scroll="tp-l">${left}</div></section>
      <section class="card tp-r"><div class="ch"><div class="tph"><h2>${head}</h2><span class="meta">${sub}</span></div><div class="ttools"><input class="search" id="tSearch" data-in="tsearch" placeholder="Search all tasks…" value="${esc(L.tq || '')}" autocomplete="off"><button class="ic ${L.tDone && !q ? 'on' : ''}" data-act="t-done">Completed</button></div></div>
        <div class="list" data-scroll="tp-r">${right}</div></section>
    </div>`;
  }
};
ACT['t-when'] = el => { L.tw = el.dataset.v; saveL(); const i = $('#qTask2'); if (i) i.focus(); };
ACT.ttag = el => { L.ttag = L.ttag === el.dataset.v ? '' : el.dataset.v; saveL(); };
ACT['t-done'] = () => { L.tDone = !L.tDone; L.tq = ''; const s = $('#tSearch'); if (s) s.value = ''; saveL(); };
ACT['tk-done'] = () => { L.tkDone = !L.tkDone; saveL(); };
INPUT.tsearch = el => { L.tq = el.value; saveL(); render(false); };
// up and down walk through the tasks, Enter opens, Esc closes
function taskArrow(d) {
  const l = $$('#view .tk'), a = document.activeElement, i = l.indexOf(a), n = l[i < 0 ? 0 : clamp(i + d, 0, l.length - 1)]; if (!n) return;
  n.tabIndex = 0; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('keydown', e => { if (route !== 'tasks' || drawer) return; if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('tk')) { e.preventDefault(); e.target.click(); } else if (e.key === 'Escape' && L.tsel && !isTyping()) { L.tsel = ''; saveL(); render(false); } });
ACT['late-today'] = () => {
  const l = openTasks().filter(isLate).map(t => ({ ...t })), k = today(); l.forEach(t => upd(t.id, { due: k }));
  toast(`${plural(l.length, 'task')} moved to today`, () => { l.forEach(restore); render(false); });
};
const dropUpd = (id, f, msg) => { const t = R(id); if (!t) return; const b = { ...t }; upd(id, f); toast(msg, () => { restore(b); render(false); }); };
DROP['task-due'] = (id, to) => { if ((R(id) || {}).due !== to) dropUpd(id, { due: to }, to ? 'Moved to ' + relDay(to).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/, s => s[0].toUpperCase() + s.slice(1)) : 'Moved to someday'); };
DROP['task-dial'] = (id, to, e, el) => { const m = dialMin(el, e); dropUpd(id, { due: today(), s: fromMin(m), e: fromMin(Math.min(1439, m + 60)) }, 'Planned for ' + fromMin(m)); };
