'use strict';
/* ==========================================================================
   STUDIES — a subject brings together what already exists: classes from the
   timetable, tasks with its tag, focus on its name. New are grades and exams.
   subj:  { n, also: other words in class names, tag, col, goal: average you want }
   grade: { sid, v, w: weight, t, date }     exam: a deadline with { sid, hrs }
   ========================================================================== */
const subjs = () => all('subj').sort((a, b) => (a.order || a.created || 0) - (b.order || b.created || 0));
const subjWords = s => [s.n, ...String(s.also || '').split(',')].map(x => x.trim().toLowerCase()).filter(x => x.length > 1);
const subjCol = s => { if (!s) return '#8f929d'; const i = s.col != null ? s.col : subjs().findIndex(x => x.id === s.id); return (pcols() || PCOLS.soft)[(i < 0 ? 0 : i) % 10]; };
const hasWord = (s, txt) => { const q = String(txt || '').toLowerCase(); return !!q && subjWords(s).some(w => q.includes(w)); };
// which subject a session belongs to: chosen by hand, by its plan, by the tag of its task, or by its words
function subjMap() {
  const ix = index(); if (ix.sj) return ix.sj; const l = subjs(), m = ix.sj = { of: new Map(), by: {} }, memo = {};
  if (l.length) all('sess').forEach(x => { const t = x.taskId && R(x.taskId), key = (t ? t.tag || '' : '') + '|' + (x.label || ''); let id = x.sid === '-' ? '' : x.sid && R(x.sid) ? x.sid : null; if (id == null) id = memo[key] != null ? memo[key] : memo[key] = ((t && t.tag && l.find(s => s.tag === t.tag)) || l.find(s => hasWord(s, x.label)) || {}).id || ''; if (id) { m.of.set(x.id, id); (m.by[id] = m.by[id] || []).push(x); } });
  return m;
}
const subjOf = x => subjMap().of.get(x.id) || '', subjSess = s => subjMap().by[s.id] || [];
const subjMin = (s, a = '', b = '9999') => subjSess(s).reduce((n, x) => { const k = keyOf(x.start); return k >= a && k <= b ? n + x.min : n; }, 0);
CHANGE['sess-subj'] = el => { upd(el.dataset.id, { sid: el.value || '-' }); };
const subjTasks = s => openTasks().filter(t => s.tag && t.tag === s.tag).sort(taskCmp);
const grades = s => all('grade').filter(g => g.sid === s.id).sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.created - b.created);
const subjAvg = s => { const l = grades(s), w = l.reduce((a, g) => a + (g.w || 1), 0); return w ? l.reduce((a, g) => a + g.v * (g.w || 1), 0) / w : null; };
function nextClass(s) { const t = today(), nm = nowMin(); for (let i = 0; i < 15; i++) { const k = addDays(t, i), b = ownBlocks(k).find(b => b.kind === 'plan' && (i || b.b > nm) && !R(b.id).did && !R(b.id).tid && hasWord(s, b.n)); if (b) return [k, b]; } return null; }

/* ---------- exams: how much is done, and what every free day should take ---------- */
const exams = () => all('dl').filter(d => (d.sid || d.hrs) && !d.done && d.d >= today()).sort((a, b) => a.d.localeCompare(b.d));
const nextExam = () => exams().find(d => diffDays(d.d) <= 14) || null;
const exName = d => { const s = R(d.sid), n = unmk(d.n); return s && !hasWord(s, n) ? `${n}: ${s.n}` : n; };
// preparation counts from the day the exam was added, or from the day after the exam before it
function exFrom(d) { const c = d.prep || keyOf(d.created || Date.now()), p = all('dl').filter(x => x.id !== d.id && x.sid && x.sid === d.sid && x.hrs && x.d < d.d).map(x => addDays(x.d, 1)).sort().pop(); return p && p > c ? p : c; }
const exDone = d => { const s = d.sid && R(d.sid), a = exFrom(d); return s ? subjMin(s, a, d.d) : all('sess').reduce((n, x) => keyOf(x.start) >= a && (x.label || '').toLowerCase().includes(d.n.toLowerCase()) ? n + x.min : n, 0); };
const exPlan = d => all('plan').filter(p => p.did === d.id && (p.date > today() || p.date === today() && toMin(p.e) > nowMin()));
// exams that come first take their hours first, so the same free hour is never promised twice
const exOther = (k, d) => exams().filter(e => e.id !== d.id && e.hrs && e.d > k && (e.d < d.d || e.d === d.d && e.id < d.id) && !exPlan(e).length).reduce((a, e) => a + ((exSpread(e).days.find(x => x[0] === k) || [0, 0])[1]), 0);
function freeMin(k, d) { const lo = pdFrom(k), hi = SET().pdB, b = spansOf(k, x => x.kind === 'plan' && (R(x.id) || {}).did === d.id).sort((a, c) => a[0] - c[0]); let a = lo, n = 0; b.concat([[hi, hi]]).forEach(([x, y]) => { const g = Math.min(x, hi) - a - 10; if (g >= 45) n += g; a = Math.max(a, y + 10); }); return Math.max(0, n - exOther(k, d)); }
// not every day, but evenly: days of 45 minutes or more, at most three hours each
function exSpread(d) {
  const ix = index(), key = d.id + today() + Math.floor(nowMin() / 15); ix.ex = ix.ex || {}; if (ix.ex[key]) return ix.ex[key];
  const left = Math.max(0, Math.round((d.hrs || 0) * 60 - exDone(d))), n = Math.max(0, diffDays(d.d)), ks = [...Array(Math.min(n, 60))].map((_, i) => addDays(today(), i)).map(k => [k, Math.min(180, Math.floor(freeMin(k, d) / 15) * 15)]).filter(x => x[1] >= 45);
  const out = []; let rest = left;
  if (left && ks.length) { const per = Math.min(180, Math.max(45, Math.ceil(left / ks.length / 15) * 15)), cnt = Math.min(ks.length, Math.ceil(left / per)), use = new Set([...Array(cnt)].map((_, i) => Math.floor(i * ks.length / cnt)));
    ks.forEach(([k, f], i) => { if (!use.has(i) || rest <= 0) return; const m = Math.min(f, per, Math.max(30, Math.ceil(rest / 15) * 15)); out.push([k, m, f]); rest -= m; });
    // busy days gave less, so the others take what is missing
    for (const x of out) { if (rest <= 0) break; const p = Math.min(x[2] - x[1], Math.ceil(rest / 15) * 15); if (p > 0) { x[1] += p; rest -= p; } }
    ks.forEach(([k, f], i) => { if (rest <= 0 || use.has(i)) return; const m = Math.min(f, Math.max(45, Math.ceil(rest / 15) * 15)); out.push([k, m, f]); rest -= m; }); out.sort((a, b) => a[0].localeCompare(b[0])); }
  return ix.ex[key] = { left, days: out, miss: Math.max(0, rest) };
}
ACT['ex-spread'] = el => {
  const d = R(el.dataset.id); if (!d) return false; const old = exPlan(d); old.forEach(p => remove(p.id)); const made = [], sp = exSpread(R(d.id));
  sp.days.forEach(([k, m]) => { const busy = spansOf(k); let r = m; while (r >= 30) { let q = r > 120 ? 90 : r, a = bestStart(q, busy, pdFrom(k), SET().pdB, 1.2); while (a < 0 && q > 30) { q -= 15; a = bestStart(q, busy, pdFrom(k), SET().pdB, 1); } if (a < 0) break; busy.push([a, a + q]); made.push(add('plan', { n: exName(d), s: fromMin(a), e: fromMin(a + q), date: k, rep: 'once', skip: [], did: d.id, sid: d.sid || '' }).id); r -= q; } });
  render(false); if (drawer) renderDrawer(); toast(made.length ? `${plural(made.length, 'block')} in your calendar` : 'No free time found before the exam', () => { made.forEach(remove); old.forEach(restore); render(false); if (drawer) renderDrawer(); }); return false;
};
ACT['ex-clear'] = el => { const l = exPlan(R(el.dataset.id)); l.forEach(p => remove(p.id)); toast('Preparation removed from the calendar', () => { l.forEach(restore); render(false); if (drawer) renderDrawer(); }); };
CHANGE['ex-f'] = el => { const f = el.dataset.f, v = f === 'hrs' ? Math.min(300, Math.max(0, parseFloat(String(el.value).replace(',', '.')) || 0)) : el.value; upd(el.dataset.id, { [f]: v }); };
const exBar = d => { const g = (d.hrs || 0) * 60, n = exDone(d); return g ? `<i class="exb"><b style="width:${Math.min(100, n / g * 100).toFixed(1)}%"></b></i>` : ''; };
function examSec(d) {
  const s = R(d.sid), sp = d.hrs && !d.done && d.d > today() ? exSpread(d) : null, pl = exPlan(d);
  return `<div class="dsec exs" style="--c:${subjCol(s)}"><h4>Exam preparation</h4><div class="frow">${subjs().length ? `<label class="fl">Subject<select data-ch="ex-f" data-f="sid" data-id="${d.id}"><option value="">None</option>${subjs().map(x => `<option value="${x.id}" ${d.sid === x.id ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>` : ''}<label class="fl">Hours you need<input type="number" min="0" max="300" step="1" inputmode="decimal" data-ch="ex-f" data-f="hrs" data-id="${d.id}" value="${d.hrs || ''}" placeholder="0"></label></div>
    ${d.hrs ? `${exBar(d)}<p class="hint">${dur(exDone(d))} of ${dur(d.hrs * 60)} done${s ? `, counted from your focus on ${esc(s.n)}` : ''}.</p>` : '<p class="hint">Write how many hours you need. The app spreads them over your free days.</p>'}
    ${sp && sp.days.length ? `<div class="exd">${sp.days.slice(0, 14).map(([k, m]) => `<span class="${k === today() ? 'td' : ''}"><small>${mk(DAY3[parseKey(k).getDay()] + ' ' + parseKey(k).getDate())}</small><b>${dur(m)}</b></span>`).join('')}${sp.days.length > 14 ? `<span><small>and then</small><b>+${sp.days.length - 14}</b></span>` : ''}</div>` : ''}
    ${sp && sp.miss ? `<p class="hint warn">There is not enough free time: ${dur(sp.miss)} do not fit before the exam. Start earlier in the day, or need fewer hours.</p>` : ''}
    ${sp && sp.days.length ? `<div class="frow"><button class="btn" data-act="ex-spread" data-id="${d.id}">${pl.length ? 'Spread it again' : 'Put it into my calendar'}</button>${pl.length ? `<button class="btn ghost" data-act="ex-clear" data-id="${d.id}">Take it out</button>` : ''}</div>` : ''}</div>`;
}
ACT['dl-tile'] = el => openDrawer('dl', el.dataset.v);

/* ---------- editing a subject ---------- */
FORM['subj-add'] = f => { const n = f.querySelector('input').value.trim().slice(0, 60); if (!n) return false; if (subjs().some(s => s.n.toLowerCase() === n.toLowerCase())) { toast('This subject is already here'); return false; } const s = subjNew(n); openDrawer('subj', s.id); };
const subjTag = n => n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 24);
const subjNew = n => { const w = n.toLowerCase().split(/\s+/)[0], tags = [...new Set(all('task').map(t => t.tag).filter(Boolean))]; return add('subj', { n, also: '', tag: tags.find(t => t === subjTag(n) || w.length > 3 && t === w) || subjTag(n), order: Date.now() + subjs().length }); };
// names of imported classes that no subject covers yet
const ttNames = () => { const l = subjs(); return [...new Set(ttAll().filter(p => p.kind).map(p => p.n))].filter(n => !l.some(s => hasWord(s, n))).slice(0, 24); };
ACT['subj-tt'] = () => { const l = ttNames().map(n => subjNew(n).id); toast(`${plural(l.length, 'subject')} added`, () => { l.forEach(remove); render(false); }); };
INPUT['subj-f'] = el => later('sj' + el.dataset.f + el.dataset.id, () => { let v = el.value.trim(); if (el.dataset.f === 'n' && !v) return; if (el.dataset.f === 'tag') v = v.replace(/^#/, '').toLowerCase(); upd(el.dataset.id, { [el.dataset.f]: v }); });
ACT['subj-col'] = el => { upd(el.dataset.id, { col: +el.dataset.v }); };
ACT['subj-open'] = el => openDrawer('subj', el.dataset.id);
ACT['subj-del'] = el => { const s = remove(el.dataset.id), g = all('grade').filter(x => x.sid === el.dataset.id); g.forEach(x => remove(x.id)); closeDrawer(); if (s) toast('Subject deleted. Tasks and hours stay.', () => { restore(s); g.forEach(restore); render(false); }); return false; };
ACT['subj-focus'] = el => { const s = R(el.dataset.id); if (!s) return false; if (active()) tmFinish(Date.now(), true); T.label = s.n; T.taskId = ''; T.gid = ''; T.cat = typeFor(s.n) || (ftypes()[0] || {}).id; tmStart(); closeDrawer(); toast(`Started: ${mk(s.n)}`); go(isVis('focus') ? 'focus' : 'today'); return false; };
const numOf = v => parseFloat(String(v).replace(',', '.'));
FORM['grade-add'] = f => { const [v, w, t] = [...f.querySelectorAll('input')].map(i => i.value.trim()), n = numOf(v); if (!(n >= 0 && n <= 100)) { toast('Write the grade as a number, like 4.5'); return false; } add('grade', { sid: f.dataset.id, v: n, w: numOf(w) > 0 ? numOf(w) : 1, t: t.slice(0, 60), date: today() }); };
ACT['grade-del'] = el => { const g = remove(el.dataset.id); if (g) toast('Grade deleted', () => { restore(g); render(false); if (drawer) renderDrawer(); }); };
FORM['subj-task'] = f => { const v = f.querySelector('input').value.trim(), s = R(f.dataset.id); if (!v || !s) return false; const p = parseTask(v); newTask({ ...p, tag: s.tag || p.tag }); };
FORM['exam-add'] = f => {
  const q = n => (f.querySelector(`[name=${n}]`) || {}).value || '', d = q('d'), h = numOf(q('h')), s = R(q('s')); if (!d || d <= today()) { toast('Pick the day of the exam'); return false; }
  const r = add('dl', { n: q('n').trim().slice(0, 80) || (s ? `${PL ? 'Egzamin' : 'Exam'}: ${s.n}` : PL ? 'Egzamin' : 'Exam'), d, notes: '', done: false, doneAt: 0, sid: s ? s.id : '', hrs: h > 0 ? Math.min(300, h) : 0, prep: today() }); openDrawer('dl', r.id);
};
const g2 = v => dec(v, 2);
DRAWERS.subj = id => {
  const s = R(id); if (!s) return null; const gs = grades(s), av = subjAvg(s), tk = subjTasks(s), ex = exams().filter(d => d.sid === id), nc = nextClass(s), wk = subjMin(s, weekStart(today())), al = subjMin(s);
  return drHead('Subject', nc ? `Next class: ${relDay(nc[0])} ${nc[1].s}` : '') + `<div class="rvw sjd" style="--c:${subjCol(s)}">
  <section><label class="fl">Name<input id="dSubj" data-in="subj-f" data-f="n" data-id="${id}" value="${esc(s.n)}" autocomplete="off"></label>
    <h4>Grades <small>${av == null ? '' : `average ${g2(av)}`}</small></h4><div class="rv-l">${gs.map(g => `<div><b>${gNum(g.v)}</b><span>${esc(g.t || 'Grade')}<small>${g.w !== 1 ? `counts ${gNum(g.w)}× · ` : ''}${g.date ? fmtDate(g.date, { day: false }) : ''}</small></span><button class="x" data-act="grade-del" data-id="${g.id}" aria-label="Delete">×</button></div>`).join('') || '<p class="hint">No grades yet.</p>'}</div>
    <form class="adder gra" data-form="grade-add" data-id="${id}"><input id="dGr" placeholder="4.5" inputmode="decimal" aria-label="Grade" autocomplete="off"><input placeholder="× 1" inputmode="decimal" aria-label="Weight" title="How much it counts" autocomplete="off"><input placeholder="What for" aria-label="What for" autocomplete="off"><button class="plus" aria-label="Add grade">+</button></form>
    <div class="frow"><label class="fl">Average you want<input data-in="subj-f" data-f="goal" data-id="${id}" value="${esc(s.goal || '')}" inputmode="decimal" placeholder="4.5" autocomplete="off"></label><label class="fl">Tag of its tasks<input data-in="subj-f" data-f="tag" data-id="${id}" value="${esc(s.tag || '')}" autocomplete="off"></label></div>
    <label class="fl">Other names in your timetable<input data-in="subj-f" data-f="also" data-id="${id}" value="${esc(s.also || '')}" placeholder="separate them with commas" autocomplete="off"></label>
    <div class="dsec"><h4>Colour</h4><div class="swatches pcol">${(pcols() || PCOLS.soft).map((c, i) => `<button class="swc ${subjCol(s) === c ? 'on' : ''}" style="--c:${c}" data-act="subj-col" data-id="${id}" data-v="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div></section>
  <section><h4>Focus <small>${dur(wk)} this week · ${dur(al)} in total</small></h4>${barsHtml(weekBars(subjSess(s)), 'Focus on this subject each week')}<button class="btn" data-act="subj-focus" data-id="${id}">Focus on it now</button>
    <h4>Exams</h4>${ex.map(exRow).join('') || '<p class="hint">No exam ahead.</p>'}
    <h4>Tasks <small>${tk.length || ''}</small></h4><div class="rv-o">${tk.map(sjTask).join('') || '<p class="hint">Nothing open.</p>'}</div><form class="adder" data-form="subj-task" data-id="${id}"><input id="dSjT" placeholder="A task for this subject… fri 14:00" autocomplete="off"><button class="plus" aria-label="Add task">+</button></form>
    <div class="dr-foot"><button class="btn primary" data-act="drawer-close">Done</button><button class="btn danger" data-act="subj-del" data-id="${id}">Delete subject</button></div></section></div>`;
};
const sjTask = t => `<div><button class="chk" data-act="task-toggle" data-id="${t.id}" aria-label="Complete"></button><span data-act="dy-task" data-id="${t.id}">${esc(t.title)}<small class="${isLate(t) ? 'late' : ''}">${t.due ? relDay(t.due) : 'Someday'}</small></span></div>`;
function exRow(d) {
  const x = diffDays(d.d), s = R(d.sid), sp = d.hrs && x > 0 ? exSpread(d) : null, on = exPlan(d).length;
  return `<button class="exr" style="--c:${subjCol(s)}" data-act="dl-open" data-id="${d.id}"><span class="cd"><b>${x || '!'}</b><small>${x === 1 ? 'day' : x ? 'days' : 'today'}</small></span><span class="exr-t"><b>${esc(d.n)}</b><small>${fmtDate(d.d)}${d.hrs ? ` · ${dur(exDone(d))} of ${dur(d.hrs * 60)}` : ' · tap to plan the preparation'}</small>${exBar(d)}${sp && sp.days.length ? `<small>${on ? 'In your calendar' : `About ${dur(sp.days[0][1])} on ${plural(sp.days.length, 'day')}`}${sp.miss ? ' · not enough time' : ''}</small>` : ''}</span></button>`;
}
function subjCard(s) {
  const av = subjAvg(s), nc = nextClass(s), tk = subjTasks(s), wk = subjMin(s, weekStart(today())), ex = exams().find(d => d.sid === s.id), want = numOf(s.goal), v = weekBars(subjSess(s), 8), mx = Math.max(60, ...v);
  return `<article class="gc sj" style="--c:${subjCol(s)}" data-act="subj-open" data-id="${s.id}"><header><span class="gc-i">${svgI(TICO.study)}</span><div><b>${esc(s.n)}</b><small>${nc ? `${relDay(nc[0])} ${nc[1].s}` : 'no class ahead'}</small></div><strong>${av == null ? '–' : g2(av)}<small>${want ? `of ${gNum(want)}` : 'average'}</small></strong></header>
    <div class="sj-f"><span><b>${dur(wk)}</b><small>focus this week</small></span><i aria-hidden="true">${v.map(m => `<u style="height:${(m / mx * 100).toFixed(0)}%"></u>`).join('')}</i></div>
    ${ex ? `<div class="sj-e"><span>${esc(ex.n)}</span><em>${diffDays(ex.d) ? plural(diffDays(ex.d), 'day') : 'today'}</em>${exBar(ex)}</div>` : ''}
    <div class="sj-t rv-o">${tk.slice(0, 2).map(sjTask).join('') || '<p class="hint">No open tasks</p>'}${tk.length > 2 ? `<small class="mre">+${tk.length - 2} more</small>` : ''}</div></article>`;
}
VIEWS.study = {
  html() {
    const l = subjs(), ex = exams(), tn = ttNames(), gl = l.filter(s => subjAvg(s) != null), av = gl.length ? gl.reduce((a, s) => a + subjAvg(s), 0) / gl.length : null, wk = l.reduce((a, s) => a + subjMin(s, weekStart(today())), 0);
    return `<div class="gp hp syp"><section class="card gp-g"><div class="ch"><h2>Subjects</h2><span class="meta">${l.length ? `${dur(wk)} this week${av == null ? '' : ` · average ${g2(av)}`}` : ''}</span></div>
      <div class="list" data-scroll="sy"><div class="gcs">${l.map(subjCard).join('')}</div>${l.length ? '' : `<div class="tk0"><b>What do you study this semester?</b><small>Add a subject below. Its classes, tasks and focus hours find it by its name.</small></div>`}${tn.length ? `<button class="btn sy-tt" data-act="subj-tt">Add ${plural(tn.length, 'subject')} from your timetable</button>` : ''}</div>
      <form class="adder" data-form="subj-add"><input id="inSubj" data-quick placeholder="A new subject…" autocomplete="off" aria-label="New subject"><button class="plus" aria-label="Add subject">+</button></form></section>
    <section class="card gp-s sy-e"><div class="ch"><h2>Exams ahead</h2><span class="meta">${ex.length || ''}</span></div><div class="list" data-scroll="sye">${ex.map(exRow).join('') || empty('No exam ahead. Add one below and say how many hours you need. The app spreads them over your free days.')}</div>
      <form class="exf" data-form="exam-add"><input name="n" placeholder="Exam or test" autocomplete="off" aria-label="Name of the exam"><div>${l.length ? `<select name="s" aria-label="Subject"><option value="">Subject</option>${l.map(s => `<option value="${s.id}">${esc(s.n)}</option>`).join('')}</select>` : ''}<input name="h" inputmode="decimal" placeholder="Hours" aria-label="Hours you need" autocomplete="off"></div><div><input name="d" type="date" min="${addDays(today(), 1)}" aria-label="Day of the exam"><button class="plus" aria-label="Add exam">+</button></div></form></section></div>`;
  }
};
