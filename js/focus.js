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
const TINTS = { quiet: ['#ffffff', '#b4c3f0', '#8a93a6', '#d8cdbd', '#a9c4bd', '#6f7687', '#c3b3d1', '#94a88f'], colour: ['#8fb0ff', '#86d3ba', '#e6c787', '#c8a2ee', '#e59aa9', '#8fd0ec', '#bccf87', '#bdbdc9'] };
const ftypes = () => SET().ftypes || [];
const tint = i => (TINTS[SET().ftint] || TINTS.quiet)[i % 8];
function typeOf(id) { const l = ftypes(), i = l.findIndex(t => t.id === id); return i < 0 ? { id: '', n: 'No type', c: '#5d5d66' } : { ...l[i], c: tint(i) }; }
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
  return logSess(segs, { label, cat: T.cat, taskId: task ? task.id : '', full });
}
function tmStop() {
  if (T.brk) { tmReset(); return; }
  const r = tmFinish(Date.now(), !isDown());
  if (!r) { toast('Less than a minute, so nothing was saved'); return; }
  if (r.min > 240) { openDrawer('sess', r.id); toast('That was a long one. Check the end time.'); }
  else toast(`${dur(r.min)} of ${typeOf(r.cat).n} saved · ${hm(r.start)}–${hm(r.end)}`, () => { remove(r.id); render(false); });
}
function tmBreak() { if (!T.brk && active()) tmFinish(Date.now(), !isDown()); Object.assign(T, { brk: true, run: true, seg: Date.now(), segs: [] }); saveL(); }
function tmComplete(at) {
  const brk = T.brk, r = tmFinish(at, true);
  toast(brk ? 'Break over. Ready when you are.' : `${dur(r ? r.min : T.m)} of ${typeOf(T.cat).n} saved`);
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
    if (r) toast(`${dur(r.min)} of ${typeOf(r.cat).n} saved. Now: ${typeOf(id).n}`);
  } else { T.cat = id; saveL(); }
}
ACT['tm-type'] = el => { setType(el.dataset.v); };
CHANGE['tm-type'] = el => { setType(el.value); };
INPUT['tm-label'] = el => {
  T.label = el.value; T.taskId = '';
  if (!active()) { const c = typeFor(el.value); if (c && c !== T.cat) { T.cat = c; $$('[data-act=tm-type]').forEach(b => b.classList.toggle('on', b.dataset.v === c)); const s = $('#tmTypeSel'); if (s) s.value = c; } }
  saveL();
};

const typeChips = (act, cur, id = '') => ftypes().map((t, i) => `<button type="button" class="ty ${cur === t.id ? 'on' : ''}" style="--c:${tint(i)}" data-act="${act}" data-id="${id}" data-v="${t.id}"><i></i>${esc(t.n)}</button>`).join('');
const typeSelect = (attrs, cur) => `<select ${attrs}>${ftypes().map(t => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}${ftypes().some(t => t.id === cur) ? '' : '<option value="" selected>Type</option>'}</select>`;
function timerBlock(size) {
  const c = 2 * Math.PI * 54;
  const opts = openTasks().sort(taskCmp).slice(0, 40).map(t => `<option value="${esc(t.title)}">`).join('');
  return {
    mode: `<div class="segs"><button class="seg ${T.mode === 'up' ? 'on' : ''}" data-act="tm-mode" data-v="up" title="Counts up until you stop">Stopwatch</button><button class="seg ${T.mode === 'down' ? 'on' : ''}" data-act="tm-mode" data-v="down" title="Counts down and saves by itself">Timer</button></div>`,
    lens: T.mode === 'down' ? `<div class="modes row4">${SET().lens.map(m => `<button class="mode ${T.m === m ? 'on' : ''}" data-act="tm-len" data-m="${m}" data-v="${m}">${m} min</button>`).join('')}</div>` : '',
    ring: `<div class="fring ${size}"><svg viewBox="0 0 120 120"><circle class="ftrk" cx="60" cy="60" r="54"/><circle class="fprg" data-tm="ring" data-c="${c}" cx="60" cy="60" r="54" style="stroke-dasharray:${c};stroke-dashoffset:${c * (1 - ringPart())}"/></svg><div class="fread"><div class="ftime" data-tm="time">${pad2t(shownSec())}</div><div class="fstate" data-tm="state"></div></div></div>`,
    label: `<input class="tm-label" id="tmLabel${size}" data-in="tm-label" list="tmTasks" value="${esc(T.label || '')}" placeholder="What exactly? (optional)" autocomplete="off"><datalist id="tmTasks">${opts}</datalist>`,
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
  <label class="fl">What exactly<input id="dSess" data-in="sess-label" data-id="${x.id}" value="${esc(x.label || '')}" placeholder="e.g. Integrals, chapter 4" list="tmTasks" autocomplete="off"></label>
  <div class="frow"><label class="fl">Day<input type="date" data-ch="sess-f" data-f="d" data-id="${x.id}" value="${keyOf(x.start)}" max="${today()}"></label>
    <label class="fl">From<input type="time" data-ch="sess-f" data-f="s" data-id="${x.id}" value="${hm(x.start)}"></label><label class="fl">To<input type="time" data-ch="sess-f" data-f="e" data-id="${x.id}" value="${hm(e)}"></label></div>
  ${pauses > 0 ? `<p class="hint">Paused ${pauses === 1 ? 'once' : pauses + ' times'}: ${x.segs.map(s => hm(s[0]) + '–' + hm(s[1])).join(', ')}. Changing the times makes it one solid block.</p>` : ''}
  <label class="fl">Note<textarea data-in="sess-note" data-id="${x.id}" rows="3" placeholder="What came out of it? Where did you stop?">${esc(x.note || '')}</textarea></label>
  <div class="dr-foot"><button class="btn primary" data-act="drawer-close">Done</button><button class="btn" data-act="sess-again" data-id="${x.id}">Continue this now</button><button class="btn danger" data-act="sess-del" data-id="${x.id}">Delete</button></div>`;
};

/* ---------- home card ---------- */
function focusCard() {
  const b = timerBlock('md'), k = today(), g = SET().focusGoal, m = minOn(k);
  return `<section class="card h-focus tm-box">
    <div class="ch"><h2>Focus</h2><span class="meta">${dur(m)}${g ? ' of ' + dur(g) : ' today'}</span></div>
    <div class="focus-body">${b.ring}
      <div class="fside"><div class="frow2">${typeSelect('id="tmTypeSel" class="tsel" data-ch="tm-type" aria-label="Type of work"', T.cat || (ftypes()[0] || {}).id)}<button class="ic" data-act="tm-mode" data-v="${T.mode === 'up' ? 'down' : 'up'}" title="Switch between stopwatch and timer">${T.mode === 'up' ? 'Stopwatch' : T.m + ' min'}</button></div>${b.label}<div class="fbtns">${b.btns}</div></div>
    </div>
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
  navigator.clipboard.writeText(out.join('\n')).then(() => toast('Week copied as text'), () => toast('Could not reach the clipboard'));
  return false;
};
FORM['sess-add'] = f => {
  const k = $('#sDate', f).value, a = toMin($('#sFrom', f).value), b = toMin($('#sTo', f).value);
  if (!k || a == null || b == null) { toast('Pick a day, a start and an end'); return false; }
  const r = addManual(k, a, b, $('#sLabel', f).value.trim(), $('#sType', f).value); if (!r) return false;
  L.fDay = k; saveL(); toast(`${dur(b > a ? r.min : b + 1440 - a)} added`);
};
function byType(list) { const m = {}; list.forEach(x => { m[x.cat || ''] = (m[x.cat || ''] || 0) + x.min; }); return Object.entries(m).map(([id, v]) => ({ t: typeOf(id), v })).sort((a, b) => b.v - a.v); }
const typeBars = list => { const l = byType(list), mx = l.length ? l[0].v : 1, sum = l.reduce((a, x) => a + x.v, 0); return l.map(x => `<div class="hbar ty-b" style="--c:${x.t.c}"><span><i class="tdot"></i>${esc(x.t.n)}</span><i><i style="width:${x.v / mx * 100}%"></i></i><b>${dur(x.v)} <small>${Math.round(x.v / sum * 100)}%</small></b></div>`).join('') || empty('Nothing here yet.'); };

function focusDay(k) {
  const l = sessOn(k), lo = HOURS0([k]), sum = minOn(k), g = SET().focusGoal;
  let rows = '', prev = null;
  l.forEach(x => {
    const a = minOf(x.start), gap = prev == null ? 0 : a - prev;
    if (gap >= 20) rows += `<button class="gap" data-act="f-gap" data-k="${k}" data-s="${prev}" data-v="${a}" title="Fill this gap"><span>${fromMin(prev)}–${fromMin(a)}</span><i></i><em>${dur(gap)} not tracked · fill in</em></button>`;
    const t = typeOf(x.cat);
    rows += `<div class="row srow" data-act="sess-open" data-id="${x.id}" style="--c:${t.c}"><span class="tm">${hm(x.start)}–${hm(endOf(x))}</span><i class="tdot"></i><span class="t">${esc(x.label || t.n)}<small>${x.label ? esc(t.n) : ''}${x.note ? (x.label ? ' · ' : '') + esc(x.note.slice(0, 60)) : ''}</small></span><b>${dur(x.min)}</b><button class="x" data-act="sess-del" data-id="${x.id}" aria-label="Delete block">×</button></div>`;
    const e = endOf(x); prev = keyOf(e) === k ? Math.max(prev || 0, minOf(e)) : 1440;
  });
  return `<div class="tlw">${track(k, lo, true)}${hourRow(lo)}</div>
    <div class="fsplit"><div class="list" data-scroll="flog">${rows || empty(k === today() ? 'Press Start, or drag along the line above to write down what you already did.' : 'Nothing tracked on this day. Drag along the line to add it.')}</div>
    <div class="fsum"><div class="fgoal">${ring(g ? sum / g * 100 : sum ? 100 : 0, 92, 6, `<em class="rv"><b>${dur(sum)}</b><small>${g ? 'of ' + dur(g) : 'tracked'}</small></em>`)}</div>${typeBars(l)}</div></div>`;
}
function focusWeek(k) {
  const ws = weekStart(k), ks = [...Array(7)].map((_, i) => addDays(ws, i)), lo = HOURS0(ks), l = ks.flatMap(sessOn), pv = ks.filter(d => d <= today()).flatMap(d => sessOn(addDays(d, -7)));
  const sum = l.reduce((a, x) => a + x.min, 0), ps = pv.reduce((a, x) => a + x.min, 0), df = sum - ps;
  return `<div class="wkmap">${ks.map(d => `<div class="wkr ${d === today() ? 'td' : ''} ${d > today() ? 'fut' : ''}"><button data-act="f-pick" data-k="${d}" ${d > today() ? 'disabled' : ''}><b>${DAY3[parseKey(d).getDay()]}</b> ${parseKey(d).getDate()}</button>${track(d, lo, false)}<span>${minOn(d) ? dur(minOn(d)) : ''}</span></div>`).join('')}<div class="wkr hrs"><span></span>${hourRow(lo)}<span></span></div></div>
    <div class="fsplit wk2"><div><div class="sub-h">Where the week went</div>${typeBars(l)}</div>
    <div class="kpis k3"><div class="kpi"><span>This week</span><b>${dur(sum)}</b><small>${ps ? `${df >= 0 ? '+' : '−'}${dur(Math.abs(df))} vs last week${ks[6] > today() ? ' by now' : ""}` : ''}</small></div><div class="kpi"><span>Per day</span><b>${dur(sum / Math.max(1, ks.filter(d => d <= today()).length))}</b><small>average</small></div><div class="kpi"><span>Longest block</span><b>${l.length ? dur(Math.max(...l.map(x => x.min))) : '—'}</b></div></div></div>`;
}
function focusStats() {
  const k = today(), mk = monthKey(k), ss = all('sess'), month = ss.filter(x => monthKey(keyOf(x.start)) === mk);
  const perDay = {}; ss.forEach(x => { const d = keyOf(x.start); perDay[d] = (perDay[d] || 0) + x.min; });
  const best = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0], d30 = [...Array(30)].map((_, i) => addDays(k, i - 29)), v30 = d30.map(d => perDay[d] || 0);
  const hours = Array(24).fill(0);
  ss.filter(x => x.start > Date.now() - 30 * 864e5).forEach(x => segsOf(x).forEach(([a, b]) => { let m = minOf(a), left = Math.round((b - a) / 60000); while (left > 0) { const h = Math.floor(m / 60) % 24, n = Math.min(left, 60 - m % 60); hours[h] += n; left -= n; m += n; } }));
  const lab = {}; month.forEach(x => { if (x.label) lab[x.label] = (lab[x.label] || 0) + x.min; });
  const top = Object.entries(lab).sort((a, b) => b[1] - a[1]).slice(0, 5), g = SET().focusGoal;
  return `<div class="kpis"><div class="kpi"><span>This month</span><b>${dur(month.reduce((a, x) => a + x.min, 0))}</b></div><div class="kpi"><span>Average day</span><b>${dur(v30.reduce((a, b) => a + b, 0) / 30)}</b></div><div class="kpi"><span>Streak</span><b>${plural(streakFocus(), 'day')}</b></div><div class="kpi"><span>Goal reached</span><b>${g ? v30.filter(v => v >= g).length + ' of 30' : '—'}</b></div><div class="kpi"><span>Best day</span><b>${best ? dur(best[1]) : '—'}</b><small>${best ? fmtDate(best[0], { day: false }) : ''}</small></div></div>
    <div class="sub-h">Last 30 days</div>${bars(v30, { h: 110, cls: 'b30', hi: 29, goal: g, goalLabel: g ? 'goal' : '', tips: d30.map((d, i) => `${fmtDate(d)}: ${dur(v30[i])}`), min: 60, labels: d30.map((d, i) => i % 5 === 4 ? String(parseKey(d).getDate()) : '') })}
    <div class="three"><div><div class="sub-h">Types <small>this month</small></div>${typeBars(month)}</div>
      <div><div class="sub-h">Most time on <small>this month</small></div>${top.map(([l, m]) => `<div class="hbar"><span>${esc(l)}</span><i><i style="width:${m / top[0][1] * 100}%"></i></i><b>${dur(m)}</b></div>`).join('') || empty('Write what you work on to see this.')}</div>
      <div><div class="sub-h">Time of day <small>30 days</small></div>${bars(hours, { h: 90, tips: hours.map((v, h) => `${pad(h)}:00 · ${dur(v)}`), min: 10, labels: hours.map((v, h) => h % 6 === 0 ? pad(h) : '') })}</div></div>`;
}
VIEWS.focus = {
  html() {
    const b = timerBlock('lg'), v = L.fView || 'day', k = fDay(), ws = weekStart(k), n = nowMin();
    const ttl = v === 'week' ? `${fmtDate(ws, { day: false })} – ${fmtDate(addDays(ws, 6), { day: false })}` : relDay(k);
    return `<div class="focus-page">
      <section class="card f-timer tm-box">
        <div class="ch"><h2>Now</h2>${b.mode}</div>
        <div class="tys">${typeChips('tm-type', T.cat || (ftypes()[0] || {}).id)}</div>
        <div class="f-big">${b.ring}</div>
        ${b.label}${b.lens}
        <div class="fbtns center">${b.btns}${active() ? '' : `<button class="btn ghost" data-act="tm-break">${SET().breakMin} min break</button>`}</div>
        <p class="hint">${T.run && !T.brk ? 'Doing something else now? Click its type. This block is saved and the next one starts.' : 'Pick the type of work and press Start (or Space). Start and end times are kept for you.'}</p>
      </section>
      <section class="card f-main">
        <div class="ch"><div class="segs">${[['day', 'Day'], ['week', 'Week'], ['stats', 'Stats']].map(([i, l]) => `<button class="seg ${v === i ? 'on' : ''}" data-act="f-view" data-v="${i}">${l}</button>`).join('')}</div>
          ${v === 'stats' ? `<span class="meta">${plural(all('sess').length, 'block')} in total</span>` : `<div class="daynav"><button class="ic" data-act="f-day" data-v="-1" aria-label="Earlier">‹</button><b>${ttl}</b><button class="ic" data-act="f-day" data-v="1" ${(v === 'week' ? addDays(ws, 6) >= today() : k >= today()) ? 'disabled' : ''} aria-label="Later">›</button>${k !== today() ? '<button class="ic" data-act="f-day" data-v="0">Today</button>' : ''}${v === 'week' ? '<button class="ic" data-act="f-copy" data-v="copy" title="Copy this week as text">Copy</button>' : ''}</div>`}</div>
        <div class="fbody f-${v}">${v === 'day' ? focusDay(k) : v === 'week' ? focusWeek(k) : focusStats()}</div>
        ${v === 'stats' ? '' : `<form class="adder add-sess" data-form="sess-add">${typeSelect('id="sType" aria-label="Type"', T.cat || (ftypes()[0] || {}).id)}<input id="sLabel" placeholder="Forgot to track something? Add it here" autocomplete="off"><input id="sDate" type="date" value="${v === 'day' ? k : today()}" max="${today()}" aria-label="Day"><input id="sFrom" type="time" value="${fromMin(Math.max(0, Math.floor(n / 5) * 5 - 60))}" aria-label="From"><input id="sTo" type="time" value="${fromMin(Math.floor(n / 5) * 5)}" aria-label="To"><button class="plus" aria-label="Add block">+</button></form>`}
      </section>
    </div>`;
  }
};
