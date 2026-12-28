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
  upd(t.id, { done: true, doneAt: Date.now(), rep: '' }); const g0 = t.gid && R(t.gid) ? { ...R(t.gid) } : null; msDone(t);
  const left = tasksDueToday().length;
  toast(nx ? `Done · back ${relDay(nx.due)}` : left ? `Done · ${plural(left, 'task')} left today` : 'Done · today is clear', () => { restore(before); if (nx) remove(nx.id); if (g0) restore(g0); render(false); });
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
  <div class="dsec"><h4>How long it takes</h4><div class="segs">${PLD.map(m => `<button class="seg ${estOf(t) === m ? 'on' : ''}" data-act="task-est" data-id="${t.id}" data-v="${m}">${dur(m)}</button>`).join('')}</div></div>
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
    <div class="qprev"></div>${weekStrip()}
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

/* ---------- Tasks tab: one board, nothing hidden ----------
   By day: Today, Tomorrow, Later and Someday stand next to each other. By subject: a card
   for every tag. Write into the column where the task belongs, drag a card to move it. */
let tkSub = '';
const isKey = s => /^\d{4}-\d\d-\d\d$/.test(s);
const TKV = [['day', 'By day'], ['tag', 'By subject'], ['done', 'Done']], tkView = () => TKV.some(v => v[0] === L.tkv) ? L.tkv : 'day';
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
function tkGo(v) {
  if (v === tkView() && !L.tq) return; L.tkv = v; L.tq = ''; saveL(); const s = $('#tSearch'); if (s) s.value = ''; render(false);
  if (SET().motion !== 'full' || route !== 'tasks') return; const e = $('.kbb', panes.tasks.e); if (e) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
}
ACT['t-v'] = el => { tkGo(el.dataset.v); return false; };
function tkStep(d) { const l = TKV.map(x => x[0]), n = l[l.indexOf(tkView()) + d]; if (n) { snd('step', d); tkGo(n); } }
INPUT.tsearch = el => { L.tq = el.value; saveL(); render(false); };
const byHour = (a, b) => (a.s || '99').localeCompare(b.s || '99') || (a.pri || 9) - (b.pri || 9) || (a.created || 0) - (b.created || 0);
ACT['sub-show'] = el => { tkSub = tkSub === el.dataset.id ? '' : el.dataset.id; };
// one card: what it is, and only the few things worth knowing about it. o: { tag: hide the subject, date: show the day }
function tkRow(t, o = {}) {
  const subs = t.subs || [], sd = subs.filter(s => s.d).length, late = isLate(t), k = today(), open = tkSub === t.id && !t.done;
  const m = [t.s ? `<b class="kt">${t.s}</b>` : '', t.done && t.doneAt && !o.day ? hm(t.doneAt) : '', late ? `<span class="kl">${relDay(t.due)}</span>` : o.date && t.due && !t.done ? `<span>${relDay(t.due)}</span>` : '', t.tag && !o.tag ? `<span class="tkg">${esc(t.tag)}</span>` : '', t.rep ? `<span title="Comes back">↻</span>` : '', t.notes ? '<span>notes</span>' : ''].filter(Boolean).join('');
  return `<div class="task tk p${t.pri || 0} ${t.done ? 'done' : ''}" style="--c:${tagCol(t.tag)}" data-act="task-open" data-id="${t.id}" ${t.done ? '' : 'data-drag="task" data-swipe="task"'}>
    <button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Complete'}"></button>
    <div class="tt"><span class="tn">${esc(t.title)}</span>${m ? `<span class="tm">${m}</span>` : ''}${subs.length && !t.done ? `<button class="kst ${open ? 'on' : ''}" data-act="sub-show" data-id="${t.id}" aria-expanded="${open}" aria-label="Show the steps">${subs.slice(0, 12).map(s => `<i class="${s.d ? 'on' : ''}"></i>`).join('')}<small>${sd} of ${subs.length}</small></button>` : ''}
    ${open ? `<div class="subs">${subs.map(s => `<div class="sub ${s.d ? 'done' : ''}"><button class="chk sm" data-act="sub-toggle" data-id="${t.id}" data-s="${s.id}" aria-label="Toggle step"></button><span>${esc(s.t)}</span></div>`).join('')}</div>` : ''}</div>${t.pri === 1 && !t.done ? '<i class="tki" title="Important">!</i>' : ''}
    ${t.done ? '' : `<div class="tkx"><button class="ic" data-act="focus-now" data-id="${t.id}" title="Start focusing on it" aria-label="Start focusing on it">▶</button><button class="ic" data-act="task-due" data-id="${t.id}" data-v="${t.due === k ? 'tomorrow' : 'today'}">${t.due === k ? 'Tomorrow' : 'Today'}</button></div>`}</div>`;
}
const kAdd = (id, ph, def, tag = '', quick) => `<form class="kadd" data-form="task-add" data-default="${def}" data-tag="${esc(tag)}"><button class="kp" aria-label="Add task">+</button><input id="${id}" ${quick ? 'data-quick' : ''} data-in="task-preview" placeholder="${ph}" autocomplete="off" enterkeyhint="done" aria-label="${ph}"></form><div class="qprev"></div>`;
const kNone = (a, b) => `<div class="k0"><b>${a}</b><small>${b}</small></div>`;

VIEWS.tasks = {
  html() {
    const k = today(), k1 = addDays(k, 1), every = all('task'), q = (L.tq || '').trim().toLowerCase(), v = tkView(), open = every.filter(t => !t.done), late = open.filter(isLate).sort(taskCmp), on = d => open.filter(t => t.due === d).sort(byHour), now = on(k), dn0 = doneOn(k), nT = late.length + now.length;
    let main;
    if (q) {
      const r = every.filter(t => (t.title + ' ' + (t.notes || '') + ' #' + (t.tag || '') + ' ' + (t.subs || []).map(s => s.t).join(' ')).toLowerCase().includes(q)).sort((x, y) => !!x.done - !!y.done || taskCmp(x, y)).slice(0, 90);
      main = `<section class="card kbb kflat"><div class="ch"><h2>Search</h2><span class="meta">${plural(r.length, 'result')}</span></div><div class="list" data-scroll="k-q"><div class="kcols">${r.map(t => tkRow(t, { date: 1, day: 1 })).join('')}</div>${r.length ? '' : kNone('Nothing matches', 'Try another word.')}</div></section>`;
    } else if (v === 'done') {
      const done = every.filter(t => t.done && t.doneAt).sort((a, b) => b.doneAt - a.doneAt), g = {}; done.slice(0, 160).forEach(t => { const d = keyOf(t.doneAt); (g[d] = g[d] || []).push(t); });
      main = `<section class="card kbb kflat"><div class="ch"><h2>Done</h2><span class="meta">${plural(done.length, 'task')}</span></div><div class="list" data-scroll="k-done"><div class="kcols">${Object.keys(g).map(d => `<div class="kgrp"><h4>${relDay(d)}<small>${g[d].length}</small></h4>${g[d].map(t => tkRow(t)).join('')}</div>`).join('')}</div>${done.length ? '' : kNone('Nothing finished yet', 'Completed tasks collect here.')}</div></section>`;
    } else if (v === 'tag') {
      const by = {}; open.forEach(t => (by[t.tag || ''] = by[t.tag || ''] || []).push(t)); const wk = {}; every.forEach(t => { if (t.done && t.doneAt > Date.now() - 6048e5) wk[t.tag || ''] = (wk[t.tag || ''] || 0) + 1; });
      const tags = Object.keys(by).sort((a, b) => !a - !b || by[b].length - by[a].length || a.localeCompare(b));
      main = `<div class="kbb ktag list" data-scroll="k-tag"><div class="ktags">${tags.map(g => `<section class="card kcol" style="--c:${tagCol(g)}" data-drop="task-tag" data-to="${esc(g)}"><div class="kh"><i></i><h2>${g ? esc(g) : 'Without a subject'}</h2><b>${by[g].length}</b></div>${wk[g] ? `<small class="ksub">${wk[g]} done this week</small>` : ''}${kAdd('kt' + ttHash(g), 'Add a task…', '', g)}${by[g].sort(taskCmp).map(t => tkRow(t, { tag: 1, date: 1 })).join('')}</section>`).join('')}</div>${tags.length ? '' : kNone('No open tasks', 'Add one in the view By day.')}</div>`;
    } else {
      const tom = on(k1), soon = open.filter(t => t.due > k1).sort((a, b) => a.due.localeCompare(b.due) || byHour(a, b)), some = open.filter(t => !t.due).sort(taskCmp), g = {}; soon.forEach(t => (g[t.due] = g[t.due] || []).push(t));
      const col = (id, n, c, cnt, sub, add, body, to) => `<section class="card kcol k-${id}" style="--c:${c}" data-drop="task-due" data-to="${to}"><div class="kh"><h2>${n}</h2><b>${cnt || ''}</b></div><small class="ksub">${sub}</small>${add}<div class="list" data-scroll="k-${id}">${body}</div></section>`;
      const total = dn0.length + nT, d1 = parseKey(k1);
      main = `<div class="kbb kday">
        ${col('today', 'Today', '#9fb8ff', nT, longDate(parseKey(k)), `<div class="kpr"><i style="width:${total ? dn0.length / total * 100 : 0}%"></i></div>` + kAdd('qTask2', 'Add for today…', k, '', 1),
        (late.length ? `<div class="kgrp"><h4>Left from before<button class="link" data-act="late-today">Move all to today</button></h4>${late.map(t => tkRow(t)).join('')}</div>${now.length ? '<div class="kgrp"><h4>For today</h4>' : ''}` : '') + now.map(t => tkRow(t)).join('') + (late.length && now.length ? '</div>' : '')
        + (nT ? '' : kNone(dn0.length ? 'All done for today' : 'Nothing for today', dn0.length ? 'Enjoy it, or pull something over from the right.' : 'Write a task above, or pull one over from the right.'))
        + (dn0.length ? `<button class="more" data-act="tk-done">${L.tkDone ? 'Hide' : 'Show'} ${dn0.length} done</button>${L.tkDone ? dn0.map(t => tkRow(t)).join('') : ''}` : ''), k)}
        ${col('tom', 'Tomorrow', '#8ee0c2', tom.length, longDate(d1), kAdd('kTom', 'Add for tomorrow…', k1), tom.map(t => tkRow(t)).join('') || kNone('Still empty', 'Pull a task here to move it to tomorrow.'), k1)}
        ${col('soon', 'Later', '#e6d68f', soon.length, 'sorted by day', kAdd('kSoon', 'dentist fri 9:30', addDays(k, 2)), Object.keys(g).map(d => `<div class="kgrp" data-drop="task-due" data-to="${d}"><h4>${relDay(d) === fmtDate(d, { day: false }) ? fmtDate(d) : relDay(d)}<small>${diffDays(d) < 7 ? fmtDate(d, { day: false }) : `in ${diffDays(d)} days`}</small></h4>${g[d].map(t => tkRow(t)).join('')}</div>`).join('') || kNone('Nothing further ahead', 'Write a day with the task, like “fri” or “12 jan”.'), addDays(k, 2))}
        ${col('some', 'Someday', '#bda4f2', some.length, 'no date, no pressure', kAdd('kSome', 'An idea for someday…', ''), some.map(t => tkRow(t)).join('') || kNone('No ideas waiting', 'Write down anything that has no date yet.'), '')}</div>`;
    }
    const nx = [...now.filter(t => t.s && blockEnd(t.s, t.e) > nowMin() && toMin(t.s) <= nowMin() + 60), ...late.filter(t => t.pri === 1), ...now.filter(t => !t.s).sort(taskCmp), ...late][0];
    return `<div class="kbx"><div class="ktop"><div class="segs">${TKV.map(([i, l]) => `<button class="seg ${v === i && !q ? 'on' : ''}" data-act="t-v" data-v="${i}">${l}</button>`).join('')}</div>
      ${nx ? `<div class="knx" style="--c:${tagCol(nx.tag)}"><button data-act="task-open" data-id="${nx.id}"><small>Next</small><b>${esc(nx.title)}</b></button><button class="btn" data-act="focus-now" data-id="${nx.id}">▶&ensp;Focus</button></div>` : `<div class="knx none"><span>${dn0.length ? `${plural(dn0.length, 'task')} finished today` : 'A clear day'}</span></div>`}
      <input class="search" id="tSearch" data-in="tsearch" placeholder="Search…" value="${esc(L.tq || '')}" autocomplete="off" aria-label="Search all tasks"></div>${main}</div>`;
  }
};
DROP['task-tag'] = (id, to) => { const t = R(id); if (t && (t.tag || '') !== to) dropUpd(id, { tag: to }, to ? `Moved to ${mk(to)}` : 'Subject removed'); };
ACT['tk-done'] = () => { L.tkDone = !L.tkDone; saveL(); };
ACT['late-today'] = () => {
  const l = openTasks().filter(isLate).map(t => ({ ...t })), k = today(); l.forEach(t => upd(t.id, { due: k }));
  toast(`${plural(l.length, 'task')} moved to today`, () => { l.forEach(restore); render(false); });
};
const dropUpd = (id, f, msg) => { const t = R(id); if (!t) return; const b = { ...t }; upd(id, f); toast(msg, () => { restore(b); render(false); }); };
DROP['task-due'] = (id, to) => { if ((R(id) || {}).due !== to) dropUpd(id, { due: to }, to ? 'Moved to ' + relDay(to).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/, s => s[0].toUpperCase() + s.slice(1)) : 'Moved to someday'); };
DROP['task-done'] = id => { if (R(id) && !R(id).done) ACT['task-toggle']({ dataset: { id }, closest: () => null }); };
DROP['task-dial'] = (id, to, e, el) => { const m = dialMin(el, e); dropUpd(id, { due: today(), s: fromMin(m), e: fromMin(Math.min(1439, m + 60)) }, 'Planned for ' + fromMin(m)); };
