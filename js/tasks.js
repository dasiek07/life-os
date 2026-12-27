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
  if (!p.tag && f.dataset.tag) p.tag = f.dataset.tag; if (!p.pri && +f.dataset.pri) p.pri = 1; tkImp = 0;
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
  return `<div class="task ${o.card ? 'tcard2' : ''} p${t.pri || 0} ${t.done ? 'done' : ''}" style="--c:${tagCol(t.tag)}" data-act="task-open" data-id="${t.id}" ${t.done ? '' : 'data-drag="task"'}>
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
ACT['task-open'] = el => openDrawer('task', el.dataset.id);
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
  ${t.tag ? `<div class="dsec"><h4>Colour of #${esc(t.tag)}</h4><div class="swatches pcol">${(pcols() || PCOLS.soft).map((c, i) => `<button class="swc ${tagMap()[t.tag] === i ? 'on' : ''}" style="--c:${c}" data-act="tag-col" data-t="${esc(t.tag)}" data-v="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>` : ''}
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

/* ---------- every tag has its own soft colour ---------- */
const plannedMin = k => blocksFor(k).reduce((a, b) => a + Math.max(0, b.b - b.a), 0);
function tagMap() {
  const ix = index(); if (ix.tags) return ix.tags; const n = {}, m = ix.tags = {}, own = SET().tagc || {}, use = Array(10).fill(0);
  all('task').forEach(t => { if (t.tag) n[t.tag] = Math.min(n[t.tag] || 9e15, t.created || 0); }); 
  // the oldest tag chooses first, so a new tag never changes the colours you know
  Object.keys(n).sort((a, b) => n[a] - n[b] || (a < b ? -1 : 1)).forEach(t => { const i = use.indexOf(Math.min(...use)); m[t] = i; use[i]++; });
  for (const t in own) if (m[t] != null) m[t] = own[t];
  return m;
}
const tagCol = t => t ? (pcols() || PCOLS.soft)[tagMap()[t] || 0] : '#8f929d';
ACT['tag-col'] = el => { setSet({ tagc: { ...(SET().tagc || {}), [el.dataset.t]: +el.dataset.v } }); };

/* ---------- Tasks tab: five big piles and one list ----------
   A tile on top is a place in time. Tap it to see its list, drop a task on it to move it there.
   tkB: today | tomorrow | soon | some | done | YYYY-MM-DD (one day of the little week) */
let tkB = 'today', tkSkip = 0, tkWhen = '', tkImp = 0;
const TKB = [['today', 'Today', '#9fb8ff'], ['tomorrow', 'Tomorrow', '#8ee0c2'], ['soon', 'Later', '#e6d68f'], ['some', 'Someday', '#bda4f2'], ['done', 'Done', '#aab0c0']];
const isKey = s => /^\d{4}-\d\d-\d\d$/.test(s), tkCol = b => (TKB.find(x => x[0] === b) || [0, 0, '#9fb8ff'])[2];
const TKI = { today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>', tomorrow: '<path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 8.5V5M9.7 7L12 4.7 14.3 7M4.9 12.2l1.6 1M19.1 12.2l-1.6 1"/>', soon: '<rect x="4" y="5.5" width="16" height="14.5" rx="3.2"/><path d="M4 10.4h16M8.6 3.4v4M15.4 3.4v4"/>', some: '<path d="M19.6 14.4A8 8 0 1 1 9.6 4.4a6.4 6.4 0 0 0 10 10z"/>', done: '<circle cx="12" cy="12" r="8.2"/><path d="M8.4 12.3l2.5 2.5 4.8-5.2"/>' };
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
function tkGo(b) {
  if (b === tkB) return; const l = TKB.map(x => x[0]), d = l.indexOf(b) < l.indexOf(tkB) ? -1 : 1; tkB = b; tkWhen = ''; L.tq = ''; const s = $('#tSearch'); if (s) s.value = ''; render(false);
  if (SET().motion !== 'full' || route !== 'tasks') return; const e = $('.tb-m .list', panes.tasks.e); if (e) e.animate([{ opacity: 0, transform: `translateX(${d * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
}
ACT['t-b'] = el => { tkGo(el.dataset.v); return false; };
function tkStep(d) { const l = TKB.map(x => x[0]), i = isKey(tkB) ? 2 : l.indexOf(tkB), n = l[i + d]; if (n) { snd('step', d); tkGo(n); } }
ACT['t-other'] = () => { tkSkip++; };
ACT['t-when'] = el => { tkWhen = tkWhen === el.dataset.v ? '' : el.dataset.v; const i = $('#qTask2'); if (i) i.focus(); };
ACT['t-imp'] = () => { tkImp = tkImp ? 0 : 1; const i = $('#qTask2'); if (i) i.focus(); };
CHANGE['t-whend'] = el => { if (isKey(el.value)) tkWhen = el.value; };
ACT.ttag = el => { L.ttag = L.ttag === el.dataset.v ? '' : el.dataset.v; saveL(); };
INPUT.tsearch = el => { L.tq = el.value; saveL(); render(false); };
const byHour = (a, b) => (a.s || '99').localeCompare(b.s || '99') || (a.pri || 9) - (b.pri || 9) || (a.created || 0) - (b.created || 0);
function tkRow(t, o = {}) {
  const subs = t.subs || [], sd = subs.filter(s => s.d).length, late = isLate(t), k = today();
  const m = [t.done && t.doneAt ? hm(t.doneAt) : late ? `<span class="tkl">was due ${relDay(t.due)}</span>` : o.date && t.due ? relDay(t.due) : '', t.tag ? `<span class="tkg">#${esc(t.tag)}</span>` : '', subs.length ? `${sd} of ${subs.length} steps` : '', t.rep ? '↻ ' + REPT[t.rep] : '', t.notes ? 'notes' : ''].filter(Boolean).join('<em>·</em>');
  return `<div class="task tk p${t.pri || 0} ${t.done ? 'done' : ''}" style="--c:${tagCol(t.tag)}" data-act="task-open" data-id="${t.id}" ${t.done ? '' : 'data-drag="task" data-swipe="task"'}>
    <button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button>
    <div class="tt"><span class="tn">${esc(t.title)}</span>${m ? `<span class="tm">${m}</span>` : ''}</div>${t.pri === 1 && !t.done ? '<i class="tki" title="Important">!</i>' : ''}${t.s ? `<b class="tkt">${t.s}</b>` : ''}
    ${t.done ? '' : `<div class="tkx"><button class="ic" data-act="focus-now" data-id="${t.id}" title="Start focusing on it" aria-label="Start focusing on it">▶</button><button class="ic" data-act="task-due" data-id="${t.id}" data-v="${t.due === k ? 'tomorrow' : 'today'}">${t.due === k ? 'Tomorrow' : 'Today'}</button></div>`}</div>`;
}
const tkSec = (n, l, x = '', o = {}, attrs = '') => l.length ? `<div class="grp" ${attrs}><div class="gl"><b>${n}</b>${x}</div>${l.map(t => tkRow(t, o)).join('')}</div>` : '';

VIEWS.tasks = {
  html() {
    const k = today(), k1 = addDays(k, 1), every = all('task'), q = (L.tq || '').trim().toLowerCase(), cnt = {};
    every.forEach(t => { if (t.tag && (!t.done || t.doneAt > Date.now() - 6048e5)) cnt[t.tag] = (cnt[t.tag] || 0) + 1; });
    const tf = cnt[L.ttag] ? L.ttag : '', ok = t => !tf || t.tag === tf, open = every.filter(t => !t.done && ok(t)), done = every.filter(t => t.done && t.doneAt && ok(t)).sort((a, b) => b.doneAt - a.doneAt);
    const late = open.filter(isLate).sort(taskCmp), on = d => open.filter(t => t.due === d).sort(byHour), now = on(k), tom = on(k1), soon = open.filter(t => t.due > k1).sort(taskCmp), some = open.filter(t => !t.due).sort(taskCmp), dn0 = done.filter(t => keyOf(t.doneAt) === k), nT = late.length + now.length;
    const b = q ? 'q' : tkB, num1 = { today: nT, tomorrow: tom.length, soon: soon.length, some: some.length, done: done.length }, to = { today: k, tomorrow: k1, some: '' };
    const sub = { today: dn0.length ? `${dn0.length} of ${dn0.length + nT} done` : late.length ? `${late.length} overdue` : nT ? 'let us go' : 'all clear', tomorrow: tom[0] ? esc(tom[0].title) : 'nothing yet', soon: soon[0] ? relDay(soon[0].due) + ': ' + esc(soon[0].title) : 'nothing yet', some: some[0] ? esc(some[0].title) : 'ideas wait here', done: dn0.length ? `${dn0.length} today` : 'finished tasks' };
    const tiles = TKB.map(([id, n, c]) => `<button class="tbt ${b === id || id === 'soon' && isKey(b) ? 'on' : ''}" style="--c:${c};--p:${id === 'today' && dn0.length + nT ? (dn0.length / (dn0.length + nT) * 100).toFixed(0) : 0}%" data-act="t-b" data-v="${id}" ${id in to ? `data-drop="task-due" data-to="${to[id]}"` : id === 'done' ? 'data-drop="task-done" data-to="1"' : 'data-drop="task-due" data-to="' + addDays(k, 7) + '"'}>${svgI(TKI[id])}<b>${num1[id]}</b><span>${n}<small>${sub[id]}</small></span></button>`).join('');
    // the list
    let head, meta = '', list, def = b === 'tomorrow' ? k1 : b === 'some' ? '' : isKey(b) ? b : b === 'soon' ? addDays(k, 2) : k;
    const none = (a, c) => `<div class="tk0"><b>${a}</b><small>${c}</small></div>`;
    if (b === 'q') { const r = every.filter(t => (t.title + ' ' + (t.notes || '') + ' #' + (t.tag || '') + ' ' + (t.subs || []).map(s => s.t).join(' ')).toLowerCase().includes(q)).sort((x, y) => !!x.done - !!y.done || taskCmp(x, y)).slice(0, 80); head = 'Search'; meta = plural(r.length, 'result'); list = r.map(t => tkRow(t, { date: 1 })).join('') || none('Nothing matches', 'Try another word.'); }
    else if (b === 'done') { const g = {}; done.slice(0, 150).forEach(t => { const d = keyOf(t.doneAt); (g[d] = g[d] || []).push(t); }); head = 'Done'; meta = plural(done.length, 'task'); list = Object.keys(g).map(d => tkSec(relDay(d), g[d], `<small>${g[d].length}</small>`)).join('') || none('Nothing finished yet', 'Completed tasks collect here.'); }
    else if (b === 'soon') { const g = {}; soon.forEach(t => (g[t.due] = g[t.due] || []).push(t)); head = 'Later'; meta = plural(soon.length, 'task'); list = Object.keys(g).map(d => tkSec(relDay(d) === fmtDate(d, { day: false }) ? fmtDate(d) : relDay(d), g[d], `<small>${diffDays(d) < 7 ? fmtDate(d, { day: false }) : `in ${diffDays(d)} days`}</small>`, {}, `data-drop="task-due" data-to="${d}"`)).join('') || none('Nothing further ahead', 'Tasks with a later date show up here, sorted by day.'); }
    else if (b === 'some') { head = 'Someday'; meta = 'no date, no pressure'; list = some.map(t => tkRow(t)).join('') || none('No ideas waiting', 'Write down anything that has no date yet.'); }
    else if (b === 'tomorrow' || isKey(b)) { const l = b === 'tomorrow' ? tom : on(b); head = b === 'tomorrow' ? 'Tomorrow' : fmtDate(b); meta = plural(l.length, 'task'); list = l.map(t => tkRow(t)).join('') || none('Nothing planned', 'Write a task above, or drop one here.'); }
    else {
      head = 'Today'; meta = nT ? `${nT} left` : 'all clear';
      list = tkSec('Overdue', late, '<button class="link" data-act="late-today">Move all to today</button>') + (late.length ? tkSec('Today', now) : now.map(t => tkRow(t)).join(''));
      if (!nT) list += none(dn0.length ? 'All done for today' : 'Nothing for today', dn0.length ? 'Enjoy it, or take something from tomorrow.' : 'Write a task above. That is all it takes.');
      if (dn0.length) list += `<button class="more" data-act="tk-done">${L.tkDone ? 'Hide' : 'Show'} ${dn0.length} done</button>${L.tkDone ? dn0.map(t => tkRow(t)).join('') : ''}`;
    }
    const w = tkWhen, chosen = w === 'today' ? k : w === 'tomorrow' ? k1 : w === 'some' ? '' : isKey(w) ? w : def;
    const wc = (v, l, d) => `<button type="button" class="tg ${chosen === d ? 'on' : ''}" data-act="t-when" data-v="${v}">${l}</button>`;
    // right: one thing to do now
    const nm = nowMin(), line = [...now.filter(t => t.s && toMin(t.s) <= nm + 60 && blockEnd(t.s, t.e) > nm), ...[...late, ...now.filter(t => !t.s)].filter(t => t.pri === 1), ...late.filter(t => t.pri !== 1), ...now.filter(t => !t.s && t.pri !== 1).sort(taskCmp), ...now.filter(t => t.s && toMin(t.s) > nm + 60)];
    const nx = line.length ? line[tkSkip % line.length] : null, sp = nx ? timeOnTask(nx) : 0, subs = nx ? nx.subs || [] : [];
    const hero = nx ? `<div class="tbh" style="--c:${tagCol(nx.tag)}"><small>Do this next</small><b data-act="task-open" data-id="${nx.id}">${esc(nx.title)}</b><span>${[nx.s ? nx.s + (nx.e ? '–' + nx.e : '') : '', nx.tag ? '#' + esc(nx.tag) : '', sp ? dur(sp) + ' spent so far' : ''].filter(Boolean).join(' · ')}</span>
        ${subs.length ? `<div class="subs">${subs.slice(0, 4).map(s => `<div class="sub ${s.d ? 'done' : ''}"><button class="chk sm" data-act="sub-toggle" data-id="${nx.id}" data-s="${s.id}" aria-label="Toggle step"></button><span>${esc(s.t)}</span></div>`).join('')}</div>` : ''}
        <button class="btn primary" data-act="focus-now" data-id="${nx.id}">▶&ensp;Start focusing</button><div class="tbh-b"><button class="btn" data-act="task-toggle" data-id="${nx.id}">Done</button>${line.length > 1 ? '<button class="btn" data-act="t-other">Another one</button>' : ''}</div></div>`
      : `<div class="tbh none"><small>Do this next</small><b>${dn0.length ? 'Well done. Nothing left.' : 'Your list is empty'}</b><span>${dn0.length ? plural(dn0.length, 'task') + ' finished today' : 'Add the first task and it appears here.'}</span></div>`;
    const wk = [...Array(7)].map((_, i) => addDays(k, i)), wv = wk.map(d => d === k ? nT : on(d).length), wm = Math.max(4, ...wv), top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).slice(0, 10);
    return `<div class="tbx"><nav class="tb-n" aria-label="When">${tiles}</nav>
      <section class="card tb-m" style="--c:${tkCol(b)}"><div class="ch"><div class="tph"><h2>${head}</h2><span class="meta">${meta}</span></div><input class="search" id="tSearch" data-in="tsearch" placeholder="Search…" value="${esc(L.tq || '')}" autocomplete="off" aria-label="Search all tasks"></div>
        ${b === 'done' || b === 'q' ? '' : `<form class="adder" data-form="task-add" data-default="${chosen}" data-pri="${tkImp}" data-tag="${esc(tf)}"><input id="qTask2" data-quick data-in="task-preview" placeholder="What needs to be done?" autocomplete="off" enterkeyhint="done" aria-label="New task"><button class="plus" aria-label="Add task">+</button></form><div class="qprev"></div>
        <div class="tbw">${wc('today', 'Today', k)}${wc('tomorrow', 'Tomorrow', k1)}${wc('some', 'Someday', '')}<label class="tg ${chosen && chosen !== k && chosen !== k1 ? 'on' : ''}">${chosen && chosen !== k && chosen !== k1 ? fmtDate(chosen) : 'Pick a day'}<input type="date" data-ch="t-whend" min="${k}" aria-label="Pick a day"></label><button type="button" class="tg imp ${tkImp ? 'on' : ''}" data-act="t-imp">! Important</button></div>`}
        <div class="list" data-scroll="tb-${b}" ${b === 'some' || b === 'today' || b === 'tomorrow' || isKey(b) ? `data-drop="task-due" data-to="${def}"` : ''}>${list}</div></section>
      <section class="card tb-s">${hero}
        <div class="tbk"><h4>Next seven days</h4><div>${wk.map((d, i) => { const id = i === 0 ? 'today' : i === 1 ? 'tomorrow' : d; return `<button class="${tkB === id ? 'on' : ''}" data-act="t-b" data-v="${id}" data-drop="task-due" data-to="${d}" aria-label="${fmtDate(d)}: ${plural(wv[i], 'task')}"><i><i style="height:${wv[i] / wm * 100}%"></i></i><b>${wv[i] || ''}</b><small>${DAY3[parseKey(d).getDay()]}</small></button>`; }).join('')}</div></div>
        ${top.length ? `<div class="tbg"><h4>Show only</h4><div>${top.map(t => `<button class="${tf === t ? 'on' : tf ? 'dimd' : ''}" style="--c:${tagCol(t)}" data-act="ttag" data-v="${esc(t)}"><i></i>${esc(t)}<small>${cnt[t]}</small></button>`).join('')}</div></div>` : ''}</section></div>`;
  }
};
ACT['tk-done'] = () => { L.tkDone = !L.tkDone; saveL(); };
ACT['late-today'] = () => {
  const l = openTasks().filter(isLate).map(t => ({ ...t })), k = today(); l.forEach(t => upd(t.id, { due: k }));
  toast(`${plural(l.length, 'task')} moved to today`, () => { l.forEach(restore); render(false); });
};
const dropUpd = (id, f, msg) => { const t = R(id); if (!t) return; const b = { ...t }; upd(id, f); toast(msg, () => { restore(b); render(false); }); };
DROP['task-due'] = (id, to) => { if ((R(id) || {}).due !== to) dropUpd(id, { due: to }, to ? 'Moved to ' + relDay(to).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/, s => s[0].toUpperCase() + s.slice(1)) : 'Moved to someday'); };
DROP['task-done'] = id => { if (R(id) && !R(id).done) ACT['task-toggle']({ dataset: { id }, closest: () => null }); };
DROP['task-dial'] = (id, to, e, el) => { const m = dialMin(el, e); dropUpd(id, { due: today(), s: fromMin(m), e: fromMin(Math.min(1439, m + 60)) }, 'Planned for ' + fromMin(m)); };
