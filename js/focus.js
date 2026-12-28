'use strict';
/* ==========================================================================
   FOCUS — what did I do, and from when to when.
   Pick a type of work, press Start. Switching to another type saves the block
   and starts the next one, so the day documents itself.
   sess: { start, end, min, segs[[from,to]…] (only if paused), label, cat, taskId, full, note }
   T (this device): { mode: up|down, m, run, seg, segs, brk, label, cat, taskId }
   ========================================================================== */
const T = L.timer && L.timer.segs ? L.timer : (L.timer = (o => {
  const on = !!(o.run && o.m !== 5 && o.started);
  return { mode: on ? 'down' : 'up', m: o.m && o.m !== 5 ? o.m : 25, run: on, seg: on ? o.started : 0, segs: [], brk: false, label: o.label || '', cat: '', taskId: '' };
})(L.timer || {}));

/* ---------- types of work ---------- */
const TINTS = { quiet: ['#f1f2f6', '#8ea8ea', '#7cc3b4', '#d8c59d', '#b49be0', '#8891a5', '#d99aab', '#a3c78f'], colour: ['#6f9bff', '#4fd1a5', '#f0c869', '#bd84f5', '#f0819a', '#62c8f2', '#b5d95c', '#c9c9d6'] };
const ftypes = () => SET().ftypes || [];
const tint = i => (TINTS[SET().ftint] || TINTS.quiet)[i % 8];
// your own colour for a type, or the one of its place in the list
const tcol = (t, i) => /^#[0-9a-f]{6}$/i.test(t.c || '') ? t.c : tint(i);
function typeOf(id) { const l = ftypes(), i = l.findIndex(t => t.id === id); return i < 0 ? { id: '', n: dn('No type'), c: '#5d5d66' } : { ...l[i], n: dn(l[i].n), c: tcol(l[i], i) }; }
// the type used last time for the same words
const typeFor = label => { const q = (label || '').trim().toLowerCase(); if (!q) return ''; const x = all('sess').filter(s => s.cat && (s.label || '').toLowerCase() === q).sort((a, b) => b.start - a.start)[0]; return x ? x.cat : ''; };

/* ---------- reading sessions ---------- */
function sessOn(k) {
  const ix = index();
  if (!ix.sess) { ix.sess = {}; (ix.by.sess || []).forEach(x => { const d = keyOf(x.start); (ix.sess[d] = ix.sess[d] || []).push(x); }); for (const d in ix.sess) ix.sess[d].sort((a, b) => a.start - b.start); }
  return (ix.sess[k] || []).slice();
}
const minOn = k => sessOn(k).reduce((a, x) => a + x.min, 0);
const segsOf = x => x.segs && x.segs.length ? x.segs : [[x.start, x.start + x.min * 60000]];
const endOf = x => { const s = segsOf(x); return s[s.length - 1][1]; };
const minOf = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
// minutes from midnight of day k (a block that crosses midnight stops at 24:00)
const span = ([a, b], k) => { const s = minOf(a); return [s, keyOf(b) === k ? Math.max(minOf(b), s + 1) : 1440]; };
const timeOnTask = t => all('sess').filter(x => x.taskId ? x.taskId === t.id : (x.label || '').toLowerCase() === t.title.toLowerCase()).reduce((a, x) => a + x.min, 0);
const liveSegs = () => T.brk || !(T.run || T.segs.length) ? [] : T.run ? [...T.segs, [T.seg, Date.now()]] : T.segs.slice();

/* ---------- timer engine ---------- */
const pad2t = s => { const h = Math.floor(s / 3600); return (h ? h + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); };
const doneMs = () => T.segs.reduce((a, s) => a + s[1] - s[0], 0);
const elapsed = () => doneMs() + (T.run ? Math.max(0, Date.now() - T.seg) : 0);
const isDown = () => T.brk || T.mode === 'down';
const totalMs = () => (T.brk ? SET().breakMin : T.m) * 60000;
const active = () => T.run || T.segs.length > 0;
const shownSec = () => isDown() ? Math.max(0, Math.ceil((totalMs() - elapsed()) / 1000)) : Math.floor(elapsed() / 1000);

function tmStart() { if (!T.brk && !T.cat) T.cat = typeFor(T.label) || (ftypes()[0] || {}).id || ''; T.run = true; T.seg = Date.now(); saveL(); }
function tmPause() { if (T.run) T.segs.push([T.seg, Date.now()]); T.run = false; saveL(); }
function tmToggle() { T.run ? tmPause() : tmStart(); }
function tmReset() { Object.assign(T, { run: false, seg: 0, segs: [], brk: false }); saveL(); }
// one record per calendar day, so "from – to" always reads right
function logSess(segs, f) {
  const days = {};
  segs.forEach(([a, b]) => { while (keyOf(a) !== keyOf(b)) { const mid = parseKey(addDays(keyOf(a), 1)).setHours(0, 0, 0, 0); if (mid > a) (days[keyOf(a)] = days[keyOf(a)] || []).push([a, mid - 1]); a = mid; } (days[keyOf(a)] = days[keyOf(a)] || []).push([a, b]); });
  let last = null;
  Object.values(days).forEach(ss => {
    const min = Math.round(ss.reduce((x, s) => x + s[1] - s[0], 0) / 60000); if (min < 1) return;
    const r = { start: ss[0][0], end: ss[ss.length - 1][1], min, label: '', cat: '', taskId: '', full: true, ...f };
    if (ss.length > 1) r.segs = ss;
    last = add('sess', r);
  });
  return last;
}
function tmFinish(at, full) {
  if (T.run) T.segs.push([T.seg, Math.max(T.seg, at)]);
  const segs = T.segs, brk = T.brk;
  tmReset();
  if (brk) return null;
  const label = (T.label || '').trim(), task = (T.taskId && R(T.taskId)) || (label ? openTasks().find(t => t.title.toLowerCase() === label.toLowerCase()) : null);
  const gid = goalFor(label, task && task.id) || (T.gid && R(T.gid) ? T.gid : '');
  return logSess(segs, { label, cat: T.cat, taskId: task ? task.id : '', full, ...(gid ? { gid } : {}) });
}
function tmStop() {
  if (T.brk) { tmReset(); return; }
  const r = tmFinish(Date.now(), !isDown());
  if (!r) { toast('Less than a minute, so nothing was saved'); return; }
  if (r.min > 240) { openDrawer('sess', r.id); toast('That was a long one. Check the end time.'); }
  else toast(`${dur(r.min)} of ${mk(typeOf(r.cat).n)} saved · ${hm(r.start)}–${hm(r.end)}`, () => { remove(r.id); render(false); });
}
function tmBreak() { if (!T.brk && active()) tmFinish(Date.now(), !isDown()); Object.assign(T, { brk: true, run: true, seg: Date.now(), segs: [] }); saveL(); }
function tmComplete(at) {
  const brk = T.brk, r = tmFinish(at, true);
  toast(brk ? 'Break over. Ready when you are.' : `${dur(r ? r.min : T.m)} of ${mk(typeOf(T.cat).n)} saved`);
  if (SET().sound) chime();
  if (!brk && SET().autoBreak && Date.now() - at < 60000) tmBreak();
  softRender();
}
const doneAtMs = () => T.seg + (totalMs() - doneMs());
// a countdown that ended while the app was closed still counts, with its real end time
function tmCatchUp() { if (T.run && isDown() && Date.now() >= doneAtMs()) tmComplete(doneAtMs()); }
let lastSec = -1;
function tmTick() {
  if (!T.run) return;
  if (isDown() && Date.now() >= doneAtMs()) { tmComplete(doneAtMs()); return; }
  const s = shownSec(); if (s !== lastSec) { lastSec = s; paintTimer(); }
}
const ringPart = () => isDown() ? clamp(1 - elapsed() / totalMs(), 0, 1) : (elapsed() % 3600000) / 3600000;
function paintTimer() {
  const s = pad2t(shownSec()), nm = T.brk ? 'Break' : typeOf(T.cat).n;
  document.title = T.run ? `${s} · ${nm} · Life OS` : 'Life OS';
  $$('[data-tm=time]').forEach(e => { e.textContent = s; e.classList.toggle('long', s.length > 5); });
  $$('[data-tm=state]').forEach(e => { e.textContent = T.brk ? 'on a break' : T.run ? 'since ' + hm(T.segs.length ? T.segs[0][0] : T.seg) : active() ? 'paused' : 'ready'; });
  $$('[data-tm=go]').forEach(e => { e.textContent = T.run ? 'Pause' : active() ? 'Resume' : 'Start'; });
  $$('[data-tm=ring]').forEach(e => { const c = +e.dataset.c; e.style.strokeDasharray = c; e.style.strokeDashoffset = c * (1 - ringPart()); });
  $$('.tm-box').forEach(e => { e.classList.toggle('running', T.run); e.classList.toggle('brk', T.brk); });
}
let actx;
function chime() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); [523.25, 659.25, 783.99].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .2; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.7); }); } catch (e) {} }

/* ---------- timer controls ---------- */
ACT['tm-go'] = () => { tmToggle(); };
ACT['tm-reset'] = () => { const keep = { ...T, segs: liveSegs(), run: false }; tmReset(); if (keep.segs.length) toast('Discarded', () => { Object.assign(T, keep); saveL(); render(false); }); };
ACT['tm-stop'] = () => { tmStop(); };
ACT['tm-break'] = () => { tmBreak(); };
ACT['tm-mode'] = el => {
  const v = el.dataset.v; if (T.mode === v) return false;
  if (v === 'down' && active() && elapsed() >= T.m * 60000) { toast(`Already past ${T.m} minutes. Stop this block first.`); return false; }
  T.mode = v; saveL();
};
ACT['tm-len'] = el => { const m = +el.dataset.m; if (active() && !T.brk && elapsed() >= m * 60000) { toast('This block is already longer than that'); return false; } T.m = m; T.mode = 'down'; saveL(); };
FORM['tm-custom'] = f => { const v = Math.round(+f.querySelector('input').value); if (!(v >= 1 && v <= 240)) { toast('Pick 1–240 minutes'); return false; } return ACT['tm-len']({ dataset: { m: v } }); };
function setType(id) {
  if (T.cat === id && !T.brk) return;
  if (T.brk) { tmReset(); T.cat = id; tmStart(); return; }
  if (T.run && elapsed() >= 60000) {
    const r = tmFinish(Date.now(), true); T.label = ''; T.taskId = ''; T.cat = id; tmStart();
    if (r) toast(`${dur(r.min)} of ${mk(typeOf(r.cat).n)} saved. Now: ${mk(typeOf(id).n)}`);
  } else { T.cat = id; saveL(); }
}
ACT['tm-type'] = el => { setType(el.dataset.v); };
CHANGE['tm-type'] = el => { setType(el.value); };
INPUT['tm-label'] = el => {
  T.label = el.value; T.taskId = ''; T.gid = '';
  if (!active()) { const c = typeFor(el.value); if (c && c !== T.cat) { T.cat = c; $$('[data-act=tm-type]').forEach(b => b.classList.toggle('on', b.dataset.v === c)); const s = $('#tmTypeSel'); if (s) s.value = c; } }
  saveL();
};

const typeChips = (act, cur, id = '') => ftypes().map((t, i) => `<button type="button" class="ty ${cur === t.id ? 'on' : ''}" style="--c:${tcol(t, i)}" data-act="${act}" data-id="${id}" data-v="${t.id}"><i></i>${esc(t.n)}</button>`).join('');
const typeSelect = (attrs, cur) => `<select ${attrs}>${ftypes().map(t => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}${ftypes().some(t => t.id === cur) ? '' : '<option value="" selected>Type</option>'}</select>`;
function timerBlock(size) {
  const c = 2 * Math.PI * 54;
  const opts = [...openTasks().sort(taskCmp).slice(0, 40).map(t => t.title), ...activeGoals().map(g => g.n), ...all('subj').map(s => s.n)].map(t => `<option value="${esc(t)}">`).join('');
  return {
    mode: `<div class="segs"><button class="seg ${T.mode === 'up' ? 'on' : ''}" data-act="tm-mode" data-v="up" title="Counts up until you stop">Stopwatch</button><button class="seg ${T.mode === 'down' ? 'on' : ''}" data-act="tm-mode" data-v="down" title="Counts down and saves by itself">Timer</button></div>`,
    lens: T.mode === 'down' ? `<div class="modes row4">${SET().lens.map(m => `<button class="mode ${T.m === m ? 'on' : ''}" data-act="tm-len" data-m="${m}" data-v="${m}">${m} min</button>`).join('')}</div>` : '',
    ring: `<div class="fring ${size}"><svg viewBox="0 0 120 120"><circle class="ftrk" cx="60" cy="60" r="54"/><circle class="fprg" data-tm="ring" data-c="${c}" cx="60" cy="60" r="54" style="stroke-dasharray:${c};stroke-dashoffset:${c * (1 - ringPart())}"/></svg><div class="fread"><div class="ftime" data-tm="time">${pad2t(shownSec())}</div><div class="fstate" data-tm="state"></div></div></div>`,
    label: `<input class="tm-label" id="tmLabel${size}" data-in="tm-label" list="tmTasks${size}" value="${esc(T.label || '')}" placeholder="What exactly? (optional)" autocomplete="off"><datalist id="tmTasks${size}">${opts}</datalist>`,
    btns: `<button class="btn primary" data-tm="go" data-act="tm-go">Start</button>${active() ? `<button class="btn" data-act="tm-stop">${T.brk ? 'End break' : 'Stop &amp; save'}</button>${T.brk ? '' : '<button class="btn ghost" data-act="tm-reset" title="Throw this block away">Discard</button>'}` : ''}`,
  };
}

/* ---------- timeline track (day row) ---------- */
const HOURS0 = ks => { let lo = 7; ks.forEach(k => sessOn(k).forEach(x => segsOf(x).forEach(s => { lo = Math.min(lo, Math.floor(span(s, k)[0] / 60)); }))); return lo; };
function track(k, lo, big) {
  const a0 = lo * 60, W = 1440 - a0, pos = (a, b) => `left:${((a - a0) / W * 100).toFixed(3)}%;width:${(Math.max(1.5, b - a) / W * 100).toFixed(3)}%`;
  let h = '';
  for (let i = lo; i <= 24; i++) if ((i - lo) % (big ? 1 : 3) === 0 && i > lo && i < 24) h += `<s style="left:${(i - lo) / (24 - lo) * 100}%"></s>`;
  if (big) blocksFor(k).filter(b => b.b > a0).forEach(b => { h += `<em class="tp" style="${pos(Math.max(a0, b.a), b.b)}" data-tip="${esc(`Plan ${b.s}–${b.e} · ${b.n}`)}"><span>${esc(b.n)}</span></em>`; });
  sessOn(k).forEach(x => segsOf(x).forEach((s, i) => {
    const [a, b] = span(s, k), t = typeOf(x.cat);
    h += `<button class="tb" style="--c:${t.c};${pos(a, b)}" data-act="sess-open" data-id="${x.id}" data-s="${i}" data-tip="${esc(`${fromMin(a)}–${b === 1440 ? '24:00' : fromMin(b)} · ${t.n}${x.label ? ' · ' + x.label : ''}`)}">${big && (b - a) / W > .045 ? `<span>${esc(x.label || t.n)}</span>` : ''}</button>`;
  }));
  if (k === today()) {
    liveSegs().filter(s => keyOf(s[0]) === k).forEach(s => { const [a, b] = span(s, k); h += `<em class="tb live" style="--c:${typeOf(T.cat).c};${pos(Math.max(a0, a), b)}"></em>`; });
    if (nowMin() > a0) h += `<u style="left:${(nowMin() - a0) / W * 100}%"></u>`;
  }
  return `<div class="tlx ${big ? 'big' : ''}" data-track="${k}" data-lo="${lo}">${h}</div>`;
}
const hourRow = lo => `<div class="tlh">${[...Array(24 - lo + 1)].map((_, i) => (i + lo) % 3 === 0 ? `<span style="left:${i / (24 - lo) * 100}%">${pad(i + lo)}</span>` : '').join('')}</div>`;

// drag on an empty part of a track = write down that time
let drawT = null;
const atX = (el, x) => { const r = el.getBoundingClientRect(), lo = +el.dataset.lo * 60; return clamp(Math.round((lo + (x - r.left) / r.width * (1440 - lo)) / 5) * 5, lo, 1439); };
document.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest('[data-track]');
  if (!el || e.button || e.target.closest('.tb')) return;
  const m = atX(el, e.clientX); drawT = { el, m, a: m, b: m, g: null };
});
document.addEventListener('pointermove', e => {
  if (!drawT) return;
  const m = atX(drawT.el, e.clientX); drawT.a = Math.min(m, drawT.m); drawT.b = Math.max(m, drawT.m);
  if (!drawT.g) { drawT.g = document.createElement('div'); drawT.g.className = 'tghost'; drawT.el.appendChild(drawT.g); }
  const lo = +drawT.el.dataset.lo * 60, W = 1440 - lo;
  drawT.g.style.left = (drawT.a - lo) / W * 100 + '%'; drawT.g.style.width = (drawT.b - drawT.a) / W * 100 + '%'; drawT.g.textContent = `${fromMin(drawT.a)}–${fromMin(drawT.b)}`;
});
document.addEventListener('pointercancel', () => { if (drawT && drawT.g) drawT.g.remove(); drawT = null; });
document.addEventListener('pointerup', () => {
  if (!drawT) return;
  const { el, a, b, g } = drawT; drawT = null; if (g) g.remove();
  if (b - a < 5) { if (route === 'focus') toast('Drag along the line to add a block'); return; }
  const r = addManual(el.dataset.track, a, b, '', T.cat || (ftypes()[0] || {}).id || '');
  if (r) setTimeout(() => { render(false); openDrawer('sess', r.id); }, 0);
});
function addManual(k, a, b, label, cat, note) {
  const s0 = parseKey(k).setHours(0, a, 0, 0); let e0 = parseKey(k).setHours(0, b, 0, 0);
  if (b <= a && b + 1440 - a <= 480) e0 = parseKey(k).setHours(24, b, 0, 0); // 23:00 to 01:00 runs past midnight
  if (s0 >= Date.now()) { toast('That is still in the future'); return null; }
  if (e0 > Date.now()) e0 = Date.now();
  if (e0 - s0 < 60000) { toast('The end has to be after the start'); return null; }
  return logSess([[s0, e0]], { label: label || '', cat: cat || '', manual: true });
}

/* ---------- edit a session ---------- */
ACT['sess-open'] = el => openDrawer('sess', el.dataset.id);
ACT['sess-del'] = el => { const r = remove(el.dataset.id); if (drawer && drawer.kind === 'sess') closeDrawer(); if (r) toast('Block deleted', () => { restore(r); render(false); }); };
ACT['sess-type'] = el => { upd(el.dataset.id, { cat: el.dataset.v }); };
ACT['sess-again'] = el => { const x = R(el.dataset.id); if (!x) return false; if (active()) tmFinish(Date.now(), true); Object.assign(T, { label: x.label || '', cat: x.cat || '', taskId: x.taskId || '' }); tmStart(); closeDrawer(); toast('Started: ' + (x.label || typeOf(x.cat).n)); };
ACT['ft-col'] = el => { const v = el.dataset.v; setSet({ ftypes: ftypes().map(t => { if (t.id !== el.dataset.id) return t; const n = { ...t }; if (v) n.c = v; else delete n.c; return n; }) }); };
CHANGE['ft-colx'] = el => ACT['ft-col']({ dataset: { id: el.dataset.id, v: el.value } });
let ftOpen = '';
ACT['ft-pal'] = el => { ftOpen = ftOpen === el.dataset.id ? '' : el.dataset.id; };
const FTCOLS = ['#8ea8ea', '#6f9bff', '#62c8f2', '#7cc3b4', '#4fd1a5', '#a3c78f', '#b5d95c', '#f0c869', '#d8c59d', '#e8a37c', '#f0819a', '#d99aab', '#ee9fd0', '#bd84f5', '#b49be0', '#f1f2f6', '#8891a5'];
const ftSwatches = (t, i) => `<div class="swatches pcol">${FTCOLS.map(c => `<button class="swc ${tcol(t, i).toLowerCase() === c ? 'on' : ''}" style="--c:${c}" data-act="ft-col" data-id="${t.id}" data-v="${c}" aria-label="Colour ${c}"></button>`).join('')}<label class="swc own" title="Your own colour"><input type="color" data-ch="ft-colx" data-id="${t.id}" value="${tcol(t, i)}" aria-label="Your own colour"></label>${t.c ? `<button class="link" data-act="ft-col" data-id="${t.id}" data-v="">Automatic</button>` : ''}</div>`;
INPUT['sess-label'] = el => later('sl' + el.dataset.id, () => upd(el.dataset.id, { label: el.value.trim(), taskId: '' }));
INPUT['sess-note'] = el => later('sn' + el.dataset.id, () => upd(el.dataset.id, { note: el.value }));
CHANGE['sess-f'] = el => {
  const x = R(el.dataset.id), f = el.dataset.f; if (!x || !el.value) return false;
  let s = x.start, e = endOf(x);
  const len = e - s;
  if (f === 'd') { const [h, m] = [new Date(s).getHours(), new Date(s).getMinutes()]; s = parseKey(el.value).setHours(h, m, 0, 0); e = s + len; }
  if (f === 's') { s = parseKey(keyOf(s)).setHours(0, toMin(el.value), 0, 0); e = s + len; }
  if (f === 'e') { e = parseKey(keyOf(s)).setHours(0, toMin(el.value), 0, 0); if (e <= s) return false; }
  if (s > Date.now()) return false;
  upd(x.id, { start: s, end: e, min: Math.max(1, Math.round((e - s) / 60000)), segs: undefined });
};
DRAWERS.sess = id => {
  const x = R(id); if (!x) return null;
  const e = endOf(x), pauses = (x.segs || []).length - 1;
  return drHead('Work block', `${fmtDate(keyOf(x.start))} · ${hm(x.start)}–${hm(e)} · ${dur(x.min)}`) + `
  <div class="dsec"><h4>Type of work</h4><div class="tys">${typeChips('sess-type', x.cat, x.id)}</div></div>
  ${x.cat && ftypes().some(t => t.id === x.cat) ? `<div class="dsec"><h4>Colour of ${esc(typeOf(x.cat).n)}</h4>${ftSwatches(ftypes().find(t => t.id === x.cat), ftypes().findIndex(t => t.id === x.cat))}</div>` : ''}
  <label class="fl">What exactly<input id="dSess" data-in="sess-label" data-id="${x.id}" value="${esc(x.label || '')}" placeholder="e.g. Integrals, chapter 4" list="tmTasks" autocomplete="off"></label>
  <div class="frow"><label class="fl">Day<input type="date" data-ch="sess-f" data-f="d" data-id="${x.id}" value="${keyOf(x.start)}" max="${today()}"></label>
    <label class="fl">From<input type="time" data-ch="sess-f" data-f="s" data-id="${x.id}" value="${hm(x.start)}"></label><label class="fl">To<input type="time" data-ch="sess-f" data-f="e" data-id="${x.id}" value="${hm(e)}"></label></div>
  ${pauses > 0 ? `<p class="hint">Paused ${pauses === 1 ? 'once' : pauses + ' times'}: ${x.segs.map(s => hm(s[0]) + '–' + hm(s[1])).join(', ')}. Changing the times makes it one solid block.</p>` : ''}
  <div class="frow">${activeGoals().length ? `<label class="fl">Counts for the goal<select data-ch="sess-goal" data-id="${x.id}"><option value="">None</option>${all('goal').filter(g => !g.done || (goalSess()[g.id] || []).includes(x)).map(g => `<option value="${g.id}" ${(goalSess()[g.id] || []).includes(x) ? 'selected' : ''}>${esc(g.n)}</option>`).join('')}</select></label>` : ''}${all('subj').length ? `<label class="fl">Subject<select data-ch="sess-subj" data-id="${x.id}"><option value="">None</option>${all('subj').map(s => `<option value="${s.id}" ${subjOf(x) === s.id ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label>` : ''}</div>
  <label class="fl">Note<textarea data-in="sess-note" data-id="${x.id}" rows="3" placeholder="What came out of it? Where did you stop?">${esc(x.note || '')}</textarea></label>
  <div class="dr-foot"><button class="btn primary" data-act="drawer-close">Done</button><button class="btn" data-act="sess-again" data-id="${x.id}">Continue this now</button><button class="btn danger" data-act="sess-del" data-id="${x.id}">Delete</button></div>`;
};

/* ---------- home card ---------- */
function focusCard() {
  const b = timerBlock('md'), k = today(), g = SET().focusGoal, m = minOn(k);
  const live = active(), btns = `<div class="fbtns">${b.btns}</div>`;
  return `<section class="card h-focus tm-box ${live ? 'live' : ''}">
    <div class="ch"><h2>Focus</h2><span class="meta">${dur(m)}${g ? ' of ' + dur(g) : ' today'}</span>${zenCan() ? '<button class="zenb" data-act="zen" title="Only the timer, the music and the dark (Z)"><i></i>Full focus</button>' : ''}<button class="ic" ${live ? 'hidden' : ''} data-act="tm-mode" data-v="${T.mode === 'up' ? 'down' : 'up'}" title="Switch between stopwatch and timer">${T.mode === 'up' ? 'Stopwatch' : T.m + ' min'}</button></div>
    ${b.label}<div class="focus-body">${b.ring}
      <div class="fside">${typeSelect('id="tmTypeSel" class="tsel" data-ch="tm-type" aria-label="Type of work"', T.cat || (ftypes()[0] || {}).id)}${live ? '' : btns}</div>
    </div>${live ? btns : ''}
    <div class="wk" data-act="go" data-v="focus" title="Open the timeline">${track(k, HOURS0([k]), false).replace('data-track', 'data-strip')}</div>
  </section>`;
}

/* ---------- Focus tab ---------- */
function streakFocus() { let s = 0, k = today(); if (!minOn(k)) k = addDays(k, -1); while (minOn(k) > 0 && s < 3650) { s++; k = addDays(k, -1); } return s; }
const fDay = () => L.fDay && L.fDay <= today() ? L.fDay : today();
ACT['f-view'] = el => { L.fView = el.dataset.v; saveL(); };
ACT['f-day'] = el => { const n = +el.dataset.v, st = (L.fView || 'day') === 'week' ? 7 : 1, k = n ? addDays(fDay(), n * st) : today(); L.fDay = k > today() ? today() : k; saveL(); };
ACT['f-pick'] = el => { L.fDay = el.dataset.k; L.fView = 'day'; saveL(); };
ACT['f-gap'] = el => { const r = addManual(el.dataset.k, +el.dataset.s, +el.dataset.v, '', T.cat); if (!r) return false; openDrawer('sess', r.id); };
ACT['f-copy'] = () => {
  const ws = weekStart(fDay()), out = [];
  for (let i = 0; i < 7; i++) { const k = addDays(ws, i), l = sessOn(k); if (!l.length) continue; out.push(`${fmtDate(k, { year: true })} (${dur(minOn(k))})`); l.forEach(x => out.push(`  ${hm(x.start)}–${hm(endOf(x))}  ${typeOf(x.cat).n}${x.label ? ': ' + x.label : ''}  ${dur(x.min)}`)); }
  if (!out.length) { toast('Nothing logged in this week'); return false; }
  navigator.clipboard.writeText(unmk(out.join('\n'))).then(() => toast('Week copied as text'), () => toast('Could not reach the clipboard'));
  return false;
};
function byType(list) { const m = {}; list.forEach(x => { m[x.cat || ''] = (m[x.cat || ''] || 0) + x.min; }); return Object.entries(m).map(([id, v]) => ({ t: typeOf(id), v })).sort((a, b) => b.v - a.v); }
const typeBars = list => { const l = byType(list), mx = l.length ? l[0].v : 1, sum = l.reduce((a, x) => a + x.v, 0); return l.map(x => `<div class="hbar ty-b" style="--c:${x.t.c}"><span><i class="tdot"></i>${esc(x.t.n)}</span><i><i style="width:${x.v / mx * 100}%"></i></i><b>${dur(x.v)} <small>${Math.round(x.v / sum * 100)}%</small></b></div>`).join('') || empty('Nothing here yet.'); };

/* one tap: start this type, pause it, or save the last block and switch to it */
ACT['tm-tap'] = el => {
  const id = el.dataset.v;
  if (!T.brk && active() && T.cat === id) { tmToggle(); return; }
  if (T.brk) tmReset();
  else if (active() && elapsed() >= 60000) { const r = tmFinish(Date.now(), true); T.label = ''; T.taskId = ''; if (r) toast(`${dur(r.min)} of ${mk(typeOf(r.cat).n)} saved. Now: ${mk(typeOf(id).n)}`); }
  else if (active()) { T.cat = id; if (!T.run) tmStart(); saveL(); return; }
  T.cat = id; tmStart(); BG.warp(.12, 900);
};
ACT['tm-open'] = () => { if (active() && !T.brk) { T.mode = 'up'; saveL(); return; } T.mode = 'up'; saveL(); };

/* "9-10:30 study integrals", "45m coding", "14:00 to 15 reading paper" -> a block */
function parseLog(str, k) {
  let s = ' ' + str + ' ', a = null, b = null, m = s.match(/\s(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|–|—|to|do)\s*(\d{1,2})(?:[:.](\d{2}))?(?=\s)/i);
  if (m) { a = +m[1] * 60 + +(m[2] || 0); b = +m[3] * 60 + +(m[4] || 0); if (+m[1] > 23 || +m[3] > 24 || +(m[2] || 0) > 59 || +(m[4] || 0) > 59) return null; s = s.replace(m[0], ' '); }
  else if ((m = s.match(/\s(?:(\d{1,2})\s*(?:godz\.?|h(?:ours?|r)?))?\s*(?:(\d{1,3})\s*m(?:in(?:utes?)?)?)?(?=\s)/i)) && (m[1] || m[2])) { const n = +(m[1] || 0) * 60 + +(m[2] || 0); b = k === today() ? nowMin() : 1080; a = Math.max(0, b - n); s = s.replace(m[0], ' '); }
  else return null;
  let cat = ''; const w = s.trim().split(/\s+/).filter(Boolean);
  if (w[0] && w[0].length > 2) { const t = ftypes().find(x => x.n.toLowerCase() === w[0].toLowerCase()) || ftypes().find(x => x.n.toLowerCase().startsWith(w[0].toLowerCase()) || dn(x.n).toLowerCase().startsWith(w[0].toLowerCase())); if (t) { cat = t.id; w.shift(); } }
  const label = w.join(' ');
  return { a, b, cat: cat || typeFor(label) || T.cat || (ftypes()[0] || {}).id || '', label };
}
INPUT['log-preview'] = el => { const p = parseLog(el.value, el.form.dataset.k || fDay()), x = el.form.nextElementSibling; x.innerHTML = !el.value.trim() ? '' : p ? `<span class="pc">${fromMin(p.a)}–${fromMin(p.b)}</span><span class="pc"><i class="tdot" style="--c:${typeOf(p.cat).c}"></i> ${esc(typeOf(p.cat).n)}</span>${p.label ? `<span class="pc">${esc(p.label)}</span>` : ''}` : '<span class="pc">Start with a time: 9-10:30 or 45m</span>'; };
FORM['log-add'] = f => {
  const i = f.querySelector('input'), k = f.dataset.k || fDay(), p = parseLog(i.value, k); if (!i.value.trim()) return false;
  if (!p) { toast('Start with a time, like 9-10:30 or 45m'); return false; }
  const r = addManual(k, p.a, p.b, p.label, p.cat); if (!r) return false;
  i.value = ''; f.nextElementSibling.innerHTML = ''; toast(`${dur(p.b > p.a ? r.min : p.b + 1440 - p.a)} of ${mk(typeOf(p.cat).n)} added`);
};

/* ---------- the 24 hour ring: thin = plan, thick = what you did ---------- */
const FR = 150, farc = (a, b) => arc(FR, a, Math.min(1439.5, Math.max(a + 3, b)));
function focusDial(k) {
  const isT = k === today(), g = SET().focusGoal, sum = minOn(k); let s = '';
  for (let i = 0; i < 48; i++) { const h = i / 2, a = ang(i * 30), mj = h % 3 === 0, [x1, y1] = pt(mj ? 173 : 177, a), [x2, y2] = pt(181, a); s += `<line class="tick ${mj ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; if (mj) { const [lx, ly] = pt(192, a); s += `<text class="hl sm" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${pad(h)}</text>`; } }
  blocksFor(k).forEach(b => { s += `<path class="fpl" d="${arc(168, b.a, Math.min(1439, Math.max(b.b, b.a + 4)))}" data-tip="${esc(`Plan ${b.s}–${b.e} · ${b.n}`)}"/>`; });
  s += `<circle class="ftr2" cx="200" cy="200" r="${FR}"/>`;
  sessOn(k).forEach(x => segsOf(x).forEach((q, i) => { const [a, b] = span(q, k), t = typeOf(x.cat); s += `<path class="fa" style="--c:${t.c}" data-act="sess-open" data-id="${x.id}" data-s="${i}" d="${farc(a, b)}" data-tip="${esc(`${fromMin(a)}–${b === 1440 ? '24:00' : fromMin(b)} · ${t.n}${x.label ? ' · ' + x.label : ''}`)}"/>`; }));
  if (isT) liveSegs().filter(q => keyOf(q[0]) === k).forEach(q => { const [a, b] = span(q, k); s += `<path class="fa live" style="--c:${typeOf(T.cat).c}" d="${farc(a, b)}"/>`; });
  // inner line: the countdown while a timer runs, otherwise the way to the daily goal
  const c = 2 * Math.PI * 126, part = active() && isT ? ringPart() : g ? Math.min(1, sum / g) : 0;
  s += `<circle class="fin" cx="200" cy="200" r="126"/><circle class="fin2" ${active() && isT ? 'data-tm="ring"' : ''} data-c="${c.toFixed(1)}" cx="200" cy="200" r="126" transform="rotate(-90 200 200)" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - part)).toFixed(1)}"/>`;
  if (isT) { const an = ang(nowMin()), [x1, y1] = pt(134, an), [x2, y2] = pt(170, an); s += `<line class="fhand" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }
  return s + '<path class="fghost" id="fGhost"/>';
}
// drag around the ring = write down that time
let fdr = null;
const fAng = (el, e) => { const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { m: ((Math.atan2(y, x) / Math.PI * 720 + 360) + 1440) % 1440, d: Math.hypot(x, y) / Math.min(r.width, r.height) * 400 }; };
document.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest('[data-fdial]'); if (!el || e.button || e.target.closest('.fa,button')) return;
  const p = fAng(el, e); if (p.d < 128 || p.d > 186) return; const tch = e.pointerType !== 'mouse'; if (!tch) e.preventDefault();
  fdr = { el, k: el.dataset.fdial, st: Math.round(p.m / 5) * 5, prev: p.m, acc: 0, wait: tch, x: e.clientX, y: e.clientY };
  // a finger has to rest for a moment first, so the page can still be scrolled
  if (tch) { const f = fdr; f.t = setTimeout(() => { if (fdr === f) { f.wait = false; buzz(12); } }, 260); }
});
const fdrSpan = () => { const e = Math.round((fdr.st + fdr.acc) / 5) * 5; return [clamp(Math.min(fdr.st, e), 0, 1435), clamp(Math.max(fdr.st, e), 5, 1440)]; };
document.addEventListener('pointermove', e => {
  if (!fdr) return; if (fdr.wait) { if (Math.hypot(e.clientX - fdr.x, e.clientY - fdr.y) > 9) { clearTimeout(fdr.t); fdr = null; } return; } const p = fAng(fdr.el, e); let d = p.m - fdr.prev; if (d > 720) d -= 1440; if (d < -720) d += 1440; fdr.acc += d; fdr.prev = p.m;
  const [a, b] = fdrSpan(); $('#fGhost').setAttribute('d', b > a ? farc(a, b) : ''); const n = $('#fNote'); n.textContent = `${fromMin(a)} – ${b === 1440 ? '24:00' : fromMin(b)} · ${dur(b - a)}`; n.classList.add('on');
});
const fdrEnd = ok => {
  if (!fdr) return; clearTimeout(fdr.t); if (fdr.wait) { fdr = null; return; } const [a, b] = fdrSpan(), k = fdr.k, mv = Math.abs(fdr.acc) >= 4; fdr = null; const g = $('#fGhost'), n = $('#fNote'); if (g) g.setAttribute('d', ''); if (n) n.classList.remove('on');
  if (!ok || !mv || b - a < 5) return; const r = addManual(k, a, b, '', T.cat || (ftypes()[0] || {}).id || ''); if (r) setTimeout(() => { render(false); openDrawer('sess', r.id); }, 0);
};
document.addEventListener('pointerup', () => fdrEnd(true)); document.addEventListener('pointercancel', () => fdrEnd(false));

/* ---------- Focus tab ---------- */
function focusLauncher() {
  const k = today(), mins = {}; sessOn(k).forEach(x => { mins[x.cat || ''] = (mins[x.cat || ''] || 0) + x.min; });
  const mx = Math.max(60, ...Object.values(mins)), on = active() && !T.brk;
  return `<section class="card fx-l tm-box"><div class="ch"><h2>What are you doing?</h2></div>
    <input class="tm-label" id="tmLabellg" data-in="tm-label" list="tmTasks" value="${esc(T.label || '')}" placeholder="Task or topic (optional)" autocomplete="off"><datalist id="tmTasks">${openTasks().sort(taskCmp).slice(0, 40).map(t => `<option value="${esc(t.title)}">`).join('')}</datalist>
    <div class="fxt" data-scroll="fxt">${ftypes().map((t, i) => { const cur = on && T.cat === t.id; return `<button class="fxr ${cur ? 'on' : ''} ${!on && T.cat === t.id ? 'last' : ''}" style="--c:${tcol(t, i)};--w:${((mins[t.id] || 0) / mx * 100).toFixed(1)}%" data-act="tm-tap" data-v="${t.id}"><i class="fdot"></i><span><b>${esc(t.n)}</b><small>${cur ? (T.run ? 'since ' + hm((T.segs[0] || [T.seg])[0]) : 'paused') : mins[t.id] ? dur(mins[t.id]) + ' today' : 'not yet today'}</small></span><em>${cur && T.run ? '❚❚' : '▶'}</em></button>`; }).join('')}</div>
    <div class="fxm"><small>Stop by itself after</small><div class="segs"><button class="seg ${T.mode === 'up' ? 'on' : ''}" data-act="tm-open">Never</button>${SET().lens.map(m => `<button class="seg ${T.mode === 'down' && T.m === m ? 'on' : ''}" data-act="tm-len" data-m="${m}">${m}m</button>`).join('')}</div></div>
    <button class="link" data-act="settings-open" data-sec="focus">Edit types, goal and lengths</button></section>`;
}
function weekDots(k) {
  const ws = weekStart(k), ks = [...Array(7)].map((_, i) => addDays(ws, i)), mx = Math.max(60, SET().focusGoal || 0, ...ks.map(minOn));
  return `<div class="fwk">${ks.map(d => `<button class="${d === k ? 'on' : ''}" data-act="f-pick" data-k="${d}" ${d > today() ? 'disabled' : ''} data-tip="${esc(`${fmtDate(d)}: ${dur(minOn(d))}`)}"><span>${byType(sessOn(d)).reverse().map(x => `<i style="height:${(x.v / mx * 100).toFixed(1)}%;background:${x.t.c}"></i>`).join('')}</span><small>${DAY3[parseKey(d).getDay()]}</small></button>`).join('')}</div>`;
}
function focusMid(k) {
  const isT = k === today(), g = SET().focusGoal, sum = minOn(k), on = active() && isT, t = typeOf(T.cat);
  const mid = on ? `<div class="fxn" style="--c:${T.brk ? '#aeb9d6' : t.c}"><i class="tdot"></i>${T.brk ? 'Break' : esc(t.n)}</div><div class="fxc" data-tm="time">${pad2t(shownSec())}</div><div class="fxs">${T.label && !T.brk ? esc(T.label) : '<span data-tm="state"></span>'}</div>
      <div class="fbtns center"><button class="btn primary" data-act="tm-go">${T.run ? 'Pause' : 'Resume'}</button><button class="btn" data-act="tm-stop">${T.brk ? 'End break' : 'Finish'}</button></div>${T.brk ? '' : '<button class="zenb" data-act="zen" title="Only the timer, the music and the dark (Z)"><i></i>Full focus</button>'}`
    : `<div class="fxn">${isT ? 'Tracked today' : fmtDate(k)}</div><div class="fxc">${sum ? dur(sum) : '0m'}</div><div class="fxs">${g ? (sum >= g ? 'goal reached' : `${dur(g - sum)} to your goal`) : ''}</div>${isT ? `<div class="fbtns center"><button class="btn primary" data-act="tm-go">Start ${esc(typeOf(T.cat || (ftypes()[0] || {}).id).n)}</button></div>` : ''}`;
  return `<section class="card fx-c tm-box">${focusHead(k, 'day')}
    <div class="fxd dial-wrap" data-fdial="${k}">${dialOrbits(k, FR)}<svg class="dial" viewBox="0 0 400 400">${focusDial(k)}</svg><div class="fx-mid">${mid}</div><div class="fnote" id="fNote"></div></div>
    ${weekDots(k)}</section>`;
}
function focusHead(k, v) {
  const ws = weekStart(k), wk = v === 'week';
  return `<div class="ch"><div class="segs">${[['day', 'Day'], ['week', 'Week']].map(([i, l]) => `<button class="seg ${v === i ? 'on' : ''}" data-act="f-view" data-v="${i}">${l}</button>`).join('')}</div>
    <div class="daynav"><button class="ic" data-act="f-day" data-v="-1" aria-label="Earlier">‹</button><b>${wk ? `${fmtDate(ws, { day: false })} – ${fmtDate(addDays(ws, 6), { day: false })}` : relDay(k)}</b><button class="ic" data-act="f-day" data-v="1" ${(wk ? addDays(ws, 6) >= today() : k >= today()) ? 'disabled' : ''} aria-label="Later">›</button>${k !== today() ? '<button class="ic" data-act="f-day" data-v="0">Today</button>' : ''}${wk ? '<button class="ic" data-act="f-copy" data-v="copy" title="Copy this week as text">Copy</button>' : ''}</div></div>`;
}
function focusLog(k, days) {
  const l = sessOn(k), sum = minOn(k), out = []; let prev = null;
  l.forEach(x => {
    const a = minOf(x.start), gap = prev == null ? 0 : a - prev, t = typeOf(x.cat), e = endOf(x);
    if (gap >= 20) out.push(`<button class="gap" data-act="f-gap" data-k="${k}" data-s="${prev}" data-v="${a}" title="Fill this gap"><i></i><em>${dur(gap)} free · fill in</em><i></i></button>`);
    out.push(`<div class="row lrow" ${days ? `data-ev="s${x.id}"` : ''} data-act="sess-open" data-id="${x.id}" style="--c:${t.c}"><span class="lt"><b>${hm(x.start)}</b><small>${hm(e)}</small></span><i class="lb"></i><span class="t">${esc(x.label || t.n)}<small>${x.label ? esc(t.n) : ''}${x.note ? (x.label ? ' · ' : '') + esc(x.note.slice(0, 60)) : ''}</small></span><b>${dur(x.min)}</b><button class="x" data-act="sess-del" data-id="${x.id}" aria-label="Delete block">×</button></div>`);
    prev = keyOf(e) === k ? Math.max(prev || 0, minOf(e)) : 1440;
  });
  if (k === today() && active() && !T.brk) { const t = typeOf(T.cat); out.push(`<div class="row lrow now" style="--c:${t.c}"><span class="lt"><b>${hm((T.segs[0] || [T.seg])[0])}</b><small>now</small></span><i class="lb"></i><span class="t">${esc(T.label || t.n)}<small>${T.label ? esc(t.n) : T.run ? 'running' : 'paused'}</small></span><b data-tm="time">${pad2t(shownSec())}</b></div>`); }
  const ty = byType(l);
  return `<section class="card fx-r ${days ? 'dy-l' : ''}"><div class="ch">${days && Pair.on ? sideSegs() : `<h2>${days ? 'Focus log' : 'Log'}</h2>`}<span class="meta">${l.length ? `${plural(l.length, 'block')} · ${dur(sum)}` : relDay(k)}</span></div>
    ${ty.length ? `<div class="shr">${ty.map(x => `<i style="flex:${x.v};background:${x.t.c}" data-tip="${esc(`${x.t.n}: ${dur(x.v)}`)}"></i>`).join('')}</div><div class="shl">${ty.slice(0, 4).map(x => `<span><i class="tdot" style="--c:${x.t.c}"></i>${esc(x.t.n)} ${Math.round(x.v / sum * 100)}%</span>`).join('')}</div>` : ''}
    <div class="list" data-scroll="${days ? 'dlog' : 'flog'}">${(days ? out : out.reverse()).join('') || empty(days ? (k > today() ? 'This day is still ahead. Your focus sessions will show up here.' : k === today() ? 'Nothing tracked yet today.' : 'Nothing was tracked.') : k === today() ? 'Tap a type on the left to start. Every block lands here with its start and end.' : 'Nothing tracked. Add it below, or drag around the ring.')}</div>
    ${days && k > today() ? '' : `<form class="adder" data-form="log-add" ${days ? `data-k="${k}"` : ''}><input id="${days ? 'dyLog' : 'qLog'}" ${days ? '' : 'data-quick'} data-in="log-preview" placeholder="Forgot one? 9-10:30 study integrals" autocomplete="off"><button class="plus" aria-label="Add block">+</button></form><div class="qprev"></div>`}</section>`;
}
function focusWeek(k) {
  const ws = weekStart(k), ks = [...Array(7)].map((_, i) => addDays(ws, i)), lo = HOURS0(ks), l = ks.flatMap(sessOn), past = ks.filter(d => d <= today()), pv = past.flatMap(d => sessOn(addDays(d, -7)));
  const tot = a => a.reduce((s, x) => s + x.min, 0), sum = tot(l), ps = tot(pv), df = sum - ps, d30 = [...Array(30)].map((_, i) => addDays(today(), i - 29)), v30 = d30.map(minOn), g = SET().focusGoal, lab = {};
  l.forEach(x => { if (x.label) lab[x.label] = (lab[x.label] || 0) + x.min; }); const top = Object.entries(lab).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const kp = (n, v, s) => `<div class="kpi"><span>${n}</span><b>${v}</b><small>${s}</small></div>`;
  return `<section class="card fx-w">${focusHead(k, 'week')}
    <div class="kpis k4">${kp('This week', dur(sum), ps ? `${df >= 0 ? '+' : '−'}${dur(Math.abs(df))} vs last week` : '&nbsp;')}${kp('Average day', dur(sum / Math.max(1, past.length)), g ? `goal ${dur(g)}` : '&nbsp;')}${kp('Longest block', l.length ? dur(Math.max(...l.map(x => x.min))) : '—', '&nbsp;')}${kp('Streak', plural(streakFocus(), 'day'), 'with any work')}</div>
    <div class="wkmap">${ks.map(d => `<div class="wkr ${d === today() ? 'td' : ''} ${d > today() ? 'fut' : ''}"><button data-act="f-pick" data-k="${d}" ${d > today() ? 'disabled' : ''}><b>${DAY3[parseKey(d).getDay()]}</b> ${parseKey(d).getDate()}</button>${track(d, lo, false)}<span>${minOn(d) ? dur(minOn(d)) : ''}</span></div>`).join('')}<div class="wkr hrs"><span></span>${hourRow(lo)}<span></span></div></div>
    <div class="three fx-3"><div><div class="sub-h">Where the week went</div>${typeBars(l)}</div><div><div class="sub-h">Most time on</div>${top.map(([n, m]) => `<div class="hbar ty-b" style="--c:#c9ccd6"><span>${esc(n)}</span><i><i style="width:${m / top[0][1] * 100}%"></i></i><b>${dur(m)}</b></div>`).join('') || empty('Write what you work on to see this.')}</div>
      <div><div class="sub-h">Last 30 days</div>${bars(v30, { h: 110, cls: 'b30', hi: 29, goal: g, goalLabel: g ? 'goal' : '', tips: d30.map((d, i) => `${fmtDate(d)}: ${dur(v30[i])}`), min: 60, labels: d30.map((d, i) => i % 10 === 9 ? String(parseKey(d).getDate()) : '') })}</div></div></section>`;
}
VIEWS.focus = { html() { const k = fDay(), wk = L.fView === 'week'; return `<div class="fx ${wk ? 'wk' : ''}">${focusLauncher()}${wk ? focusWeek(k) : focusMid(k) + focusLog(k)}</div>`; } };
