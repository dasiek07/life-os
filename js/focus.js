'use strict';
/* ==========================================================================
   FOCUS — timer that survives reloads, every session saved to the vault
   sess: { start(ms), end(ms), min, label, taskId, full(bool) }
   ========================================================================== */
const T = L.timer || (L.timer = { m: 25, total: 1500, left: 1500, run: false, end: 0, label: '', started: 0, prev: 25 });
function sessOn(k) {
  const ix = index();
  if (!ix.sess) { ix.sess = {}; (ix.by.sess || []).forEach(x => { const d = keyOf(x.start); (ix.sess[d] = ix.sess[d] || []).push(x); }); for (const d in ix.sess) ix.sess[d].sort((a, b) => a.start - b.start); }
  return (ix.sess[k] || []).slice();
}
const minOn = k => sessOn(k).reduce((a, x) => a + x.min, 0);
const fmtT = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
const isBreak = () => T.m === 5;

function tmLeft() { return T.run ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left; }
function tmMode(m) {
  m = clamp(Math.round(m), 1, 240);
  if (T.run || T.left < T.total) { if (!confirm('Switch mode? The current session will be reset (use “Stop & save” to keep it).')) return; }
  if (m !== 5) T.prev = m;
  Object.assign(T, { m, total: m * 60, left: m * 60, run: false, end: 0, started: 0 }); saveL();
}
function tmStart() { if (T.left <= 0) T.left = T.total; if (!T.started) T.started = Date.now(); T.run = true; T.end = Date.now() + T.left * 1000; saveL(); }
function tmPause() { T.left = tmLeft(); T.run = false; saveL(); }
function tmToggle() { T.run ? tmPause() : tmStart(); }
function tmReset() { Object.assign(T, { run: false, left: T.total, end: 0, started: 0 }); saveL(); }
function logSession(min, start, end, full) {
  if (min < 1) return null;
  const label = (T.label || '').trim();
  const task = label ? openTasks().find(t => t.title.toLowerCase() === label.toLowerCase()) : null;
  return add('sess', { start, end, min, label, taskId: task ? task.id : '', full });
}
function tmStop() {
  const elapsed = T.total - tmLeft(), min = Math.round(elapsed / 60);
  if (!isBreak() && min >= 1) { logSession(min, T.started || Date.now() - elapsed * 1000, Date.now(), false); toast(`${dur(min)} saved to your focus log`); }
  else if (!isBreak()) toast('Less than a minute — nothing saved');
  tmReset();
}
function tmComplete(at) {
  const wasBreak = isBreak();
  if (!wasBreak) { logSession(T.m, T.started || at - T.total * 1000, at, true); toast(`${T.m} minutes of focus saved. Take a short break.`); }
  else toast('Break over — back to it.');
  chime();
  const next = wasBreak ? (T.prev || 25) : 5;
  Object.assign(T, { m: next, total: next * 60, left: next * 60, run: false, end: 0, started: 0 }); saveL();
  softRender();
}
// a session that ended while the app was closed still counts
function tmCatchUp() { if (T.run && Date.now() >= T.end) tmComplete(T.end); }

let lastLeft = -1;
function tmTick() {
  if (!T.run) return;
  const l = tmLeft();
  if (l <= 0) { tmComplete(T.end); return; }
  if (l !== lastLeft) { lastLeft = l; paintTimer(); }
}
function paintTimer() {
  const l = tmLeft();
  document.title = T.run ? `${fmtT(l)} · ${isBreak() ? 'Break' : 'Focus'} · Life OS` : 'Life OS';
  $$('[data-tm=time]').forEach(e => { e.textContent = fmtT(l); });
  $$('[data-tm=state]').forEach(e => { e.textContent = T.run ? (isBreak() ? 'on a break' : 'focusing') : l < T.total ? 'paused' : 'ready'; });
  $$('[data-tm=go]').forEach(e => { e.textContent = T.run ? 'Pause' : l < T.total ? 'Resume' : 'Start'; });
  $$('[data-tm=ring]').forEach(e => { const c = +e.dataset.c; e.style.strokeDasharray = c; e.style.strokeDashoffset = c * (l / T.total); });
  $$('.tm-box').forEach(e => { e.classList.toggle('running', T.run); e.classList.toggle('brk', isBreak()); });
}
let actx;
function chime() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); [523.25, 659.25, 783.99].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .2; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.7); }); } catch (e) {} }

ACT['tm-go'] = () => { tmToggle(); };
ACT['tm-reset'] = () => { tmReset(); };
ACT['tm-stop'] = () => { tmStop(); };
ACT['tm-mode'] = el => { tmMode(+el.dataset.m); };
FORM['tm-custom'] = f => { const v = +f.querySelector('input').value; if (!(v >= 1 && v <= 240)) { toast('Pick 1–240 minutes'); return false; } tmMode(v); };
INPUT['tm-label'] = el => { T.label = el.value; saveL(); };

function timerBlock(size) {
  const r = 54, c = 2 * Math.PI * r, l = tmLeft();
  const modes = [25, 50, 90].map(m => `<button class="mode ${T.m === m ? 'on' : ''}" data-act="tm-mode" data-m="${m}">${m} min</button>`).join('') +
    `<button class="mode ${isBreak() ? 'on' : ''}" data-act="tm-mode" data-m="5">Break</button>`;
  const opts = openTasks().sort(taskCmp).slice(0, 40).map(t => `<option value="${esc(t.title)}">`).join('');
  return { modes, ringHtml: `<div class="fring ${size}"><svg viewBox="0 0 120 120"><circle class="ftrk" cx="60" cy="60" r="${r}"/><circle class="fprg" data-tm="ring" data-c="${c}" cx="60" cy="60" r="${r}" style="stroke-dasharray:${c};stroke-dashoffset:${c * (l / T.total)}"/></svg><div class="fread"><div class="ftime" data-tm="time">${fmtT(l)}</div><div class="fstate" data-tm="state"></div></div></div>`,
    label: `<input class="tm-label" id="tmLabel${size}" data-in="tm-label" list="tmTasks" value="${esc(T.label || '')}" placeholder="What are you focusing on?" autocomplete="off"><datalist id="tmTasks">${opts}</datalist>`,
    btns: `<button class="btn primary" data-tm="go" data-act="tm-go">Start</button>${T.run || l < T.total ? `${isBreak() ? '' : '<button class="btn" data-act="tm-stop" title="End now and keep the minutes">Stop &amp; save</button>'}<button class="btn ghost" data-act="tm-reset">Reset</button>` : ''}` };
}
function weekBars() {
  const ws = weekStart(today());
  const vals = [...Array(7)].map((_, i) => minOn(addDays(ws, i)));
  return bars(vals, { h: 40, hi: (parseKey(today()).getDay() + 6) % 7, tips: vals.map((v, i) => `${DAYS[(i + 1) % 7]}: ${dur(v)}`), labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], min: 30 });
}
function focusCard() {
  const b = timerBlock('md'), k = today(), ws = weekStart(k);
  let wk = 0; for (let i = 0; i < 7; i++) wk += minOn(addDays(ws, i));
  return `<section class="card h-focus tm-box">
    <div class="ch"><h2>Focus</h2><span class="meta">${dur(minOn(k))} today · ${dur(wk)} week</span></div>
    <div class="focus-body">${b.ringHtml}
      <div class="fside"><div class="modes">${b.modes}</div>${b.label}<div class="fbtns">${b.btns}</div></div>
    </div>
    <div class="wk">${weekBars()}</div>
  </section>`;
}

/* ---------- Focus tab ---------- */
function streakFocus() { let s = 0, k = today(); if (!minOn(k)) k = addDays(k, -1); while (minOn(k) > 0 && s < 3650) { s++; k = addDays(k, -1); } return s; }
VIEWS.focus = {
  html() {
    const k = today(), b = timerBlock('lg'), ws = weekStart(k), mk = monthKey(k);
    const ss = all('sess');
    let wk = 0; for (let i = 0; i < 7; i++) wk += minOn(addDays(ws, i));
    const month = ss.filter(x => monthKey(keyOf(x.start)) === mk);
    const mTotal = month.reduce((a, x) => a + x.min, 0);
    const perDay = {}; ss.forEach(x => { const d = keyOf(x.start); perDay[d] = (perDay[d] || 0) + x.min; });
    const best = Object.entries(perDay).sort((a, b2) => b2[1] - a[1])[0];
    const d30 = [...Array(30)].map((_, i) => addDays(k, i - 29));
    const v30 = d30.map(d => perDay[d] || 0);
    const hours = Array(24).fill(0);
    ss.filter(x => diffDays(keyOf(x.start)) >= -30).forEach(x => {
      let m = new Date(x.start).getHours() * 60 + new Date(x.start).getMinutes(), left = x.min;
      while (left > 0) { const h = Math.floor(m / 60) % 24, take = Math.min(left, 60 - (m % 60)); hours[h] += take; left -= take; m += take; }
    });
    const labels = {}; month.forEach(x => { const l = x.label || 'No label'; labels[l] = (labels[l] || 0) + x.min; });
    const top = Object.entries(labels).sort((a, b2) => b2[1] - a[1]).slice(0, 6), topMax = top.length ? top[0][1] : 1;
    const days = Object.keys(perDay).sort().reverse().slice(0, 45);
    const log = days.map(d => {
      const list = sessOn(d).reverse();
      return `<div class="grp"><div class="gl">${relDay(d)} · ${dur(perDay[d])}</div>${list.map(x =>
        `<div class="row srow"><span class="tm">${hm(x.start)}–${hm(x.end)}</span><span class="t">${esc(x.label || 'Focus')}${x.full ? '' : ' <small class="inl">stopped early</small>'}</span><b>${dur(x.min)}</b><button class="x" data-act="sess-del" data-id="${x.id}" aria-label="Delete session">×</button></div>`).join('')}</div>`;
    }).join('') || empty('Every finished or saved session appears here — with time, length and what you worked on.');
    return `<div class="focus-page">
      <section class="card f-timer tm-box">
        <div class="ch"><h2>Focus timer</h2><span class="meta">Space to start or pause</span></div>
        <div class="f-big">${b.ringHtml}</div>
        ${b.label}
        <div class="modes row4">${b.modes}</div>
        <form class="adder mini" data-form="tm-custom"><input type="number" min="1" max="240" placeholder="Custom minutes" aria-label="Custom minutes"><button class="btn">Set</button></form>
        <div class="fbtns center">${b.btns}</div>
        <p class="hint">Finished sessions are saved automatically. “Stop &amp; save” keeps a session you end early.</p>
      </section>
      <section class="card f-stats">
        <div class="ch"><h2>Your focus</h2><span class="meta">${MON[new Date().getMonth()]}</span></div>
        <div class="kpis">
          <div class="kpi"><span>Today</span><b>${dur(minOn(k))}</b></div>
          <div class="kpi"><span>This week</span><b>${dur(wk)}</b></div>
          <div class="kpi"><span>This month</span><b>${dur(mTotal)}</b></div>
          <div class="kpi"><span>Streak</span><b>${plural(streakFocus(), 'day')}</b></div>
          <div class="kpi"><span>Best day</span><b>${best ? dur(best[1]) : '—'}</b><small>${best ? fmtDate(best[0], { day: false }) : ''}</small></div>
        </div>
        <div class="sub-h">Last 30 days</div>
        ${bars(v30, { h: 110, hi: 29, tips: d30.map((d, i) => `${fmtDate(d)}: ${dur(v30[i])}`), min: 60, labels: d30.map((d, i) => i % 5 === 4 ? String(parseKey(d).getDate()) : '') })}
        <div class="two">
          <div><div class="sub-h">When you focus <small>last 30 days</small></div>${bars(hours, { h: 70, tips: hours.map((v, h) => `${pad(h)}:00 · ${dur(v)}`), min: 10, labels: hours.map((v, h) => h % 6 === 0 ? pad(h) : '') })}</div>
          <div><div class="sub-h">What you worked on <small>this month</small></div>${top.map(([l, m]) => `<div class="hbar"><span>${esc(l)}</span><i><i style="width:${m / topMax * 100}%"></i></i><b>${dur(m)}</b></div>`).join('') || empty('Name your sessions to see this.')}</div>
        </div>
      </section>
      <section class="card f-log">
        <div class="ch"><h2>Session log</h2><span class="meta">${plural(ss.length, 'session')}</span></div>
        <div class="list" data-scroll="flog">${log}</div>
        <form class="adder add-sess" data-form="sess-add"><input id="sLabel" placeholder="Forgot the timer? Log it: what" autocomplete="off"><input id="sDate" type="date" value="${k}" aria-label="Date"><input id="sTime" type="time" value="${fromMin(Math.max(0, nowMin() - 60))}" aria-label="Start time"><input id="sMin" type="number" min="1" max="600" placeholder="min" aria-label="Minutes"><button class="plus" aria-label="Log session">+</button></form>
      </section>
    </div>`;
  }
};
ACT['sess-del'] = el => { const r = remove(el.dataset.id); if (r) toast('Session deleted', () => { restore(r); render(false); }); };
FORM['sess-add'] = f => {
  const label = $('#sLabel', f).value.trim(), d = $('#sDate', f).value, t = $('#sTime', f).value, m = +$('#sMin', f).value;
  if (!d || !t) { toast('Pick a date and a start time'); return false; }
  if (!(m >= 1 && m <= 600)) { toast('How many minutes? (1–600)'); return false; }
  const start = new Date(d + 'T' + t).getTime();
  if (start > Date.now()) { toast('That is in the future'); return false; }
  add('sess', { start, end: start + m * 60000, min: m, label, taskId: '', full: true, manual: true });
  $('#sLabel', f).value = ''; $('#sMin', f).value = '';
  toast(`${dur(m)} logged for ${relDay(d)}`);
};
