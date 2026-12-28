'use strict';
/* ==========================================================================
   VAULT — everything you logged, in space and time.
   A spiral galaxy of days (oldest at the core, today at the rim), a full
   recall of any day, and search across every record.
   ========================================================================== */
const VKINDS = { task: 'Tasks', focus: 'Focus', plan: 'Plan', deadline: 'Deadlines', goal: 'Goals', habit: 'Habits', body: 'Body', money: 'Money', journal: 'Journal' };

// you decide what the Vault talks about; the rest stays saved and only keeps quiet here
const vOn = x => { const l = SET().vshow; return !Array.isArray(l) || l.includes(x); };
const VSHOW = () => ['focus', 'task', 'journal', 'habit', 'goal', 'deadline', 'plan', 'body', 'money'].map(x => [x, VKINDS[x]]);
ACT['v-opts'] = () => { L.vOpt = !L.vOpt; saveL(); };
function dayEvents(k) {
  const ev = [], c = cur();
  const at = (ms, kind, text, sub, cls, n) => vOn(kind) && ev.push({ t: ms, kind, text: tr(text), sub: tr(sub || ''), cls: cls || '', n });
  all('task').forEach(t => {
    if (t.done && t.doneAt && keyOf(t.doneAt) === k) at(t.doneAt, 'task', 'Completed: ' + mk(t.title), t.tag ? '#' + dn(t.tag) : '', '', t.title);
    if (t.created && keyOf(t.created) === k && !String(t.id).startsWith('seed-')) at(t.created, 'task', 'Added task: ' + mk(t.title), t.due ? 'for ' + relDay(t.due).toLowerCase() : '', 'dim');
  });
  all('sess').forEach(x => { if (keyOf(x.start) !== k) return; at(x.start, 'focus', `${typeOf(x.cat).id ? mk(typeOf(x.cat).n) : 'Focus'}${x.label ? ': ' + mk(x.label) : ''}`, `${hm(x.start)}–${hm(endOf(x))} · ${dur(x.min)}${x.note ? ' · ' + mk(x.note) : ''}`); if (vOn('focus')) ev[ev.length - 1].c = typeOf(x.cat).c; });
  if (k <= today()) planFor(k).filter(p => !p.created || keyOf(p.created) <= k).forEach(p => {
    const d = parseKey(k); const [h, m] = p.s.split(':').map(Number); d.setHours(h, m, 0, 0);
    at(d.getTime(), 'plan', mk(p.n), `planned ${p.s}–${p.e}${p.src && ttMore(p) ? ' · ' + mk(ttMore(p)) : ''}`, 'dim');
  });
  all('dl').forEach(d => {
    if (d.d === k) at(parseKey(k).setHours(23, 59, 0, 0), 'deadline', 'Deadline: ' + mk(d.n), d.done ? 'done' : k < today() ? 'missed' : 'due', d.done ? '' : 'hot');
    if (d.done && d.doneAt && keyOf(d.doneAt) === k) at(d.doneAt, 'deadline', 'Deadline met: ' + mk(d.n), d.d === k ? 'on the day' : diffDays(d.d, k) > 0 ? plural(diffDays(d.d, k), 'day') + ' early' : 'late');
  });
  all('goal').forEach(g => {
    if (g.created && keyOf(g.created) === k && !String(g.id).startsWith('seed-')) at(g.created, 'goal', 'New goal: ' + mk(g.n), g.cat || '');
    (g.ms || []).forEach(m => { if (m.d && m.at && keyOf(m.at) === k) at(m.at, 'goal', 'Milestone: ' + mk(m.t), mk(g.n)); });
    if (g.done && g.doneAt && keyOf(g.doneAt) === k) at(g.doneAt, 'goal', 'Goal achieved: ' + mk(g.n), g.cat || '');
  });
  all('habit').forEach(h => { const v = h.days && h.days[k]; if (v) at(typeof v === 'number' && keyOf(v) === k ? v : parseKey(k).setHours(12, 0, 0, 0), 'habit', mk(h.n), 'habit done'); });
  all('wo').forEach(w => { if (w.date === k) at(w.created && keyOf(w.created) === k ? w.created : parseKey(k).setHours(18, 0, 0, 0), 'body', `${w.kind} · ${dur(w.min)}`, mk(w.note || '') || 'workout'); });
  all('tx').forEach(t => { if (t.date === k) at(t.created && keyOf(t.created) === k ? t.created : parseKey(k).setHours(12, 0, 0, 0), 'money', `${t.kind === 'in' ? '+' : t.kind === 'adj' ? '±' : '−'}${dec(Math.abs(t.amt))} ${c} · ${mk(t.note || t.cat)}`, t.kind === 'in' ? 'income' : t.kind === 'adj' ? 'balance adjusted' : t.cat); });
  const d = R('day:' + k);
  if (d) {
    if (d.line) at(d.lineAt && keyOf(d.lineAt) === k ? d.lineAt : parseKey(k).setHours(22, 0, 0, 0), 'journal', mk(PL ? '„' + d.line + '”' : '“' + d.line + '”'), 'one line');
  }
  return ev.sort((a, b) => a.t - b.t);
}
// activity per day in one pass (used to size the stars)
const LAYERS = [['all', 'Everything'], ['focus', 'Focus'], ['task', 'Tasks done'], ['journal', 'Journal'], ['habit', 'Habits'], ['body', 'Body'], ['money', 'Money']];
CHANGE['v-date'] = el => { if (el.value && el.value <= today()) { L.vDay = el.value; L.vMon = monthKey(el.value); L.vFilt = 'all'; saveL(); } };
CHANGE['v-layer'] = el => { L.vLayer = el.value; saveL(); };
function scoreMap(layer = 'all') {
  const m = {}, inc = (k, n = 1) => { if (k) m[k] = (m[k] || 0) + n; }; if (layer !== 'all' && !vOn(layer)) layer = 'all';
  if (layer === 'focus') { all('sess').forEach(x => inc(keyOf(x.start), x.min)); return m; }
  if (layer === 'task') { all('task').forEach(t => { if (t.done && t.doneAt) inc(keyOf(t.doneAt)); }); return m; }
  if (layer === 'habit') { all('habit').forEach(h => Object.keys(h.days || {}).forEach(k => inc(k))); return m; }
  if (layer === 'money') { all('tx').forEach(t => { if (t.kind === 'out') inc(t.date, t.amt); }); for (const k in m) m[k] = Math.sqrt(m[k]); return m; }
  if (layer === 'journal') { all('day').forEach(d => { if (d.line || d.mood != null) inc(d.date, 1 + (d.mood || 0)); }); return m; }
  if (layer === 'body') { all('wo').forEach(w => inc(w.date, 3)); all('day').forEach(d => { if (d.steps) inc(d.date, d.steps / 4000); if (d.sleepH) inc(d.date, d.sleepH / 6); }); return m; }
  if (vOn('task')) all('task').forEach(t => { if (t.done && t.doneAt) inc(keyOf(t.doneAt)); });
  if (vOn('focus')) all('sess').forEach(x => inc(keyOf(x.start)));
  if (vOn('deadline')) all('dl').forEach(d => { if (d.done && d.doneAt) inc(keyOf(d.doneAt)); });
  if (vOn('goal')) all('goal').forEach(g => { (g.ms || []).forEach(x => { if (x.d && x.at) inc(keyOf(x.at)); }); if (g.done && g.doneAt) inc(keyOf(g.doneAt)); });
  if (vOn('habit')) all('habit').forEach(h => Object.keys(h.days || {}).forEach(k => inc(k)));
  if (vOn('body')) all('wo').forEach(w => inc(w.date));
  if (vOn('money')) all('tx').forEach(t => inc(t.date));
  all('day').forEach(d => { if (vOn('journal')) { if (d.line) inc(d.date); if (d.mood != null) inc(d.date); } if (vOn('body') && (d.water || d.steps || d.sleepH)) inc(d.date); });
  return m;
}
function firstDay() {
  let f = today();
  for (const id in S.recs) {
    const r = S.recs[id]; if (r.del) continue;
    const c = r.type === 'day' ? r.date : r.type === 'sess' ? keyOf(r.start) : r.type === 'tx' || r.type === 'wo' ? r.date : r.created && !String(r.id).startsWith('seed-') ? keyOf(r.created) : null;
    if (c && c < f) f = c;
  }
  return f;
}

/* ---------- galaxy ---------- */
let gal = null;
let galSig = [], glowC = null;
/* colours of the galaxy: how a day felt, or what you mostly worked on */
const GMOOD = ['#7f86d9', '#8fb4e8', '#c9ccd6', '#93d6ae', '#ecd58a'];
const galCol = (k, d) => { const v = SET().vcol; if (v === 'mood') return d && d.mood != null && vOn('journal') ? GMOOD[d.mood] : ''; if (v === 'type') { const t = vOn('focus') && byType(sessOn(k))[0]; return t ? t.t.c : ''; } return '#ffffff'; };
const glowCs = new Map();
function glowOf(c) {
  if (!c || c === '#ffffff') return glowDot(); if (glowCs.has(c)) return glowCs.get(c); if (glowCs.size > 40) glowCs.clear(); const e = document.createElement('canvas'); e.width = e.height = 64; const g = e.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, c + 'a6'); r.addColorStop(.35, c + '4d'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowCs.set(c, e); return e;
}
function galLegend() {
  const v = SET().vcol, seg = `<div class="segs">${[['mood', 'Mood'], ['type', 'Type of work'], ['white', 'White']].map(([x, l]) => `<button class="seg ${v === x ? 'on' : ''}" data-act="pref" data-f="vcol" data-v="${x}">${l}</button>`).join('')}</div>`;
  return `<div class="vleg gl2">${seg}${v === 'mood' ? MOODS.map((m, i) => `<span><i class="gd" style="background:${GMOOD[i]}"></i>${m}</span>`).join('') : v === 'type' ? ftypes().map(t => `<span><i class="gd" style="background:${typeOf(t.id).c}"></i>${esc(dn(t.n))}</span>`).join('') : ''}<span class="gl-h">bigger: more happened</span></div>`;
}
function glowDot() { if (glowC) return glowC; glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const g = glowC.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(215,225,255,.5)'); r.addColorStop(1, 'rgba(215,225,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return glowC; }
function drawGalaxy(cv, intro) {
  const box = cv.parentElement, dpr = Math.min((devicePixelRatio || 1) * Z, 2) * Math.min(gz.s, 3), W = box.clientWidth, H = box.clientHeight;
  // nothing it shows has changed? then leave the picture alone
  const sg = [cv, index(), W, H, L.vDay, L.vLayer, today(), Math.min(gz.s, 3), SET().vcol]; if (!intro && sg.every((v, i) => v === galSig[i])) return; galSig = sg;
  if (W < 80 || H < 80) { galSig = []; return; }
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t0 = today(), f = firstDay(), span = Math.max(1, diffDays(t0, f) + 1), N = Math.max(span, 60);
  const Rm = Math.min(W, H) / 2 - 26, cx = W / 2, cy = H / 2;
  // arms further apart than the stars on them, so the spiral reads clearly
  const g = clamp(Rm * Math.sqrt(2.4 * Math.PI / N), 14, 80), a = g / (2 * Math.PI), sArc = g / 2.4;
  const stars = [], SM = scoreMap(L.vLayer || 'all');
  for (let i = 0; i < N; i++) {
    const k = addDays(t0, -(N - 1 - i));
    const th = Math.sqrt(2 * (i + 2) * sArc / a) + 0.6, r = a * th;
    const sc = k >= f ? (SM[k] || 0) : -1, d = R('day:' + k);
    stars.push({ k, x: cx + Math.cos(th) * r, y: cy + Math.sin(th) * r, sc, mood: d ? d.mood : null, line: !!(d && d.line), c: k >= f ? galCol(k, d) : '', th, r });
  }
  const run = (gal ? gal.run : 0) + 1; gal = { stars, cv, W, H, run };
  const maxSc = Math.max(4, ...stars.map(s => s.sc));
  const sel = L.vDay || t0;
  if (intro && SET().motion === 'full') { cv.classList.remove('gal-in'); requestAnimationFrame(() => cv.classList.add('gal-in')); }
  function frame() {
    const p = 1;
    x.clearRect(0, 0, W, H);
    // core glow
    const cg = x.createRadialGradient(cx, cy, 0, cx, cy, Rm * .55);
    cg.addColorStop(0, 'rgba(200,210,255,.16)'); cg.addColorStop(1, 'rgba(200,210,255,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(cx, cy, Rm * .55, 0, 6.283); x.fill();
    // dust: the shape of the galaxy, even before there is much history
    let seedR = 7; const rnd = () => (seedR = (seedR * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N * 5; i++) {
      const j = i / 5, th = Math.sqrt(2 * (j + 2) * sArc / a) + 0.6 + (rnd() - .5) * .5, r = a * th + (rnd() - .5) * g * .9;
      if (j / N > p) continue;
      x.fillStyle = `rgba(220,228,255,${.05 + rnd() * .16})`; x.beginPath(); x.arc(cx + Math.cos(th) * r, cy + Math.sin(th) * r, .4 + rnd() * 1.1, 0, 6.283); x.fill();
    }
    // arm
    x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 1; x.beginPath();
    stars.forEach((s, i) => { if (i / N > p) return; i ? x.lineTo(s.x, s.y) : x.moveTo(s.x, s.y); }); x.stroke();
    stars.forEach((s, i) => {
      if (i / N > p) return;
      const k = s.k, first = parseKey(k).getDate() === 1;
      if (first) { x.fillStyle = 'rgba(255,255,255,.38)'; x.font = '10px Inter, sans-serif'; x.textAlign = 'center'; const ox = Math.cos(s.th) * 14, oy = Math.sin(s.th) * 14; x.fillText(MON3[parseKey(k).getMonth()], s.x + ox, s.y + oy + 3); }
      if (s.sc < 0) { x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(s.x, s.y, 1, 0, 6.283); x.fill(); return; }
      const q = s.sc / maxSc, tint = s.c && s.c !== '#ffffff', rad = (tint ? 1.7 : 1.1) + q * 4.2, al = !s.sc ? .16 : tint ? .62 + q * .38 : s.c ? .35 + q * .65 : .3;
      if (s.sc) { const z = tint ? 4.4 : 3.2; x.globalAlpha = al; x.drawImage(glowOf(s.c), s.x - rad * z, s.y - rad * z, rad * z * 2, rad * z * 2); }
      x.globalAlpha = al; x.fillStyle = s.sc && tint ? s.c : '#fff'; x.beginPath(); x.arc(s.x, s.y, rad, 0, 6.283); x.fill(); x.globalAlpha = 1;
      if (s.line) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(s.x, s.y, rad + 2.6, 0, 6.283); x.stroke(); }
      if (k === t0) { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.2; x.beginPath(); x.arc(s.x, s.y, rad + 6, 0, 6.283); x.stroke(); }
      if (k === sel) { x.strokeStyle = '#b8937f'; x.lineWidth = 1.6; x.beginPath(); x.arc(s.x, s.y, rad + 4, 0, 6.283); x.stroke(); }
    });
  }
  if (intro) requestAnimationFrame(() => { if (gal.run === run) frame(); }); else frame();
}
function galaxyHit(e) {
  if (!gal) return null;
  const r = gal.cv.getBoundingClientRect(), k = r.width / gal.W, mx = (e.clientX - r.left) / k, my = (e.clientY - r.top) / k;
  let best = null, bd = 324 / gz.s;
  gal.stars.forEach(s => { if (s.sc < 0) return; const d = (s.x - mx) ** 2 + (s.y - my) ** 2; if (d < bd) { bd = d; best = s; } });
  return best;
}

const gCount = k => { const n = dayEvents(k).length; return n ? plural(n, 'thing') + ' logged' : 'quiet day'; };

/* ---------- one day, told in full ---------- */
const vDayNow = () => { const k = L.vDay || today(); return k; };
const vMon = () => L.vMon || monthKey(vDayNow());
// which kinds of things happened on which day (made once per change)
function kindMap() {
  const ix = index(); if (ix.kinds) return ix.kinds;
  const m = ix.kinds = {}, on = (k, x) => { if (k && vOn(x)) (m[k] = m[k] || new Set()).add(x); };
  all('task').forEach(t => { if (t.done && t.doneAt) on(keyOf(t.doneAt), 'task'); });
  all('sess').forEach(x => on(keyOf(x.start), 'focus'));
  all('dl').forEach(d => on(d.d, 'deadline'));
  all('goal').forEach(g => { (g.ms || []).forEach(x => { if (x.d && x.at) on(keyOf(x.at), 'goal'); }); if (g.done && g.doneAt) on(keyOf(g.doneAt), 'goal'); });
  all('habit').forEach(h => Object.keys(h.days || {}).forEach(k => on(k, 'habit')));
  all('wo').forEach(w => on(w.date, 'body')); all('tx').forEach(t => on(t.date, 'money'));
  all('day').forEach(d => { if (d.line || d.mood != null) on(d.date, 'journal'); });
  return m;
}
ACT['v-by'] = el => { L.vBy = el.dataset.v; saveL(); };
// the day sorted into subjects, so it reads like a page and not like a log
const VORD = ['focus', 'task', 'deadline', 'goal', 'habit', 'body', 'money', 'plan'];
function vaultTopics(k, ev) {
  return VORD.map(x => {
    const l = ev.filter(e => e.kind === x && !(x === 'task' && e.cls === 'dim')); if (!l.length) return '';
    const sum = x === 'focus' ? dur(minOn(k)) : x === 'money' ? (() => { const s = all('tx').filter(t => t.date === k && t.kind === 'out').reduce((a, t) => a + t.amt, 0); return s ? dec(s, 0) + ' ' + mk(cur()) : ''; })() : l.length > 1 ? l.length : '';
    const rows = x === 'habit' ? `<p class="vt-h">${l.map(e => `<span>${esc(e.text)}</span>`).join('')}</p>` : l.map(e => `<div class="vt-r"${e.c ? ` style="--k:${e.c}"` : ''}><i></i><b>${esc(e.n || e.text)}</b><small>${esc(e.n ? [e.sub, hm(e.t)].filter(Boolean).join(' · ') : e.sub)}</small></div>`).join('');
    return `<div class="vt k-${x}"><h4>${VKINDS[x]}<span>${sum}</span></h4>${rows}</div>`;
  }).join('');
}
function vaultDay(k) {
  const d = R('day:' + k) || {}, ev = dayEvents(k), byT = L.vBy === 'time';
  const kinds = [...new Set(ev.map(e => e.kind))], filt = byT && kinds.includes(L.vFilt) ? L.vFilt : 'all', shown = ev.filter(e => filt === 'all' || e.kind === filt);
  const vb = vOn('body'), vj = vOn('journal'), st = [vb && d.sleepH && [dec(d.sleepH, 1) + ' h', 'sleep'], vb && d.steps && [num(d.steps), 'steps'], vb && d.water && [num(d.water) + ' ml', 'water'], vj && d.energy && [ENERGY[d.energy - 1], 'energy']].filter(Boolean);
  const part = [['Morning', 0, 12], ['Afternoon', 12, 18], ['Evening', 18, 24]].map(([n, a, b]) => [n, shown.filter(e => { const h = new Date(e.t).getHours(); return h >= a && h < b; })]).filter(p => p[1].length);
  return `<div class="vd-h">${vj && d.mood != null ? moon(MOON_F[d.mood], 64) : `<span class="vd-nm">${parseKey(k).getDate()}</span>`}<div><h2>${relDay(k) === fmtDate(k, { day: false }) ? DAYS[parseKey(k).getDay()] : relDay(k)}</h2><span>${PL ? unmk(longDate(parseKey(k), 1)).replace(/^[^,]+, /, '') : `${MON[parseKey(k).getMonth()]} ${parseKey(k).getDate()}, ${parseKey(k).getFullYear()}`}${vj && d.mood != null ? ' · ' + MOODS[d.mood].toLowerCase() + ' day' : ''}</span></div>
      <div class="daynav"><button class="ic" data-act="v-day" data-v="-1" aria-label="Previous day">‹</button><button class="ic" data-act="v-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div></div>
    <div class="list" data-scroll="vday">
      ${vj && d.line ? `<blockquote>${esc(d.line)}</blockquote>` : ''}
      ${st.length ? `<div class="vd-s">${st.map(([b, s]) => `<span><b>${b}</b> ${s}</span>`).join('')}</div>` : ''}
      ${vj && (d.tags || []).length ? `<div class="tags vd-t">${d.tags.map(t => `<button class="tg" data-act="v-tag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
      ${ev.length > 1 ? `<div class="vby"><div class="segs">${[['topic', 'By subject'], ['time', 'By time']].map(([v, l]) => `<button class="seg ${(byT ? 'time' : 'topic') === v ? 'on' : ''}" data-act="v-by" data-v="${v}">${l}</button>`).join('')}</div></div>` : ''}
      ${byT && kinds.length > 1 ? `<div class="vfilt"><button class="tg ${filt === 'all' ? 'on' : ''}" data-act="v-filt" data-v="all">All ${ev.length}</button>${kinds.map(x => `<button class="tg ${filt === x ? 'on' : ''}" data-act="v-filt" data-v="${x}">${VKINDS[x]}</button>`).join('')}</div>` : ''}
      ${!byT ? vaultTopics(k, ev) || (vj && d.line ? '' : empty(k > today() ? 'This day has not happened yet.' : 'Nothing was logged on this day.')) : part.map(([n, l]) => `<div class="gl"><b>${n}</b></div>${l.map(e => `<div class="te ${e.kind} ${e.cls}"><span class="tt2">${hm(e.t)}</span><i></i><div><b>${esc(e.text)}</b><small>${VKINDS[e.kind]}${e.sub ? ' · ' + esc(e.sub) : ''}</small></div></div>`).join('')}`).join('') || empty(k > today() ? 'This day has not happened yet.' : 'Nothing was logged on this day.')}
    </div>`;
}
/* ---------- the diary: one month as a list you can read ---------- */
function vaultDiary(mk) {
  const [y, m] = mk.split('-').map(Number), dn = daysInMonth(y, m - 1), t = today(), sel = vDayNow(), foc = scoreMap('focus'), tsk = scoreMap('task'), hab = scoreMap('habit'), km = kindMap(), sp = {}, wo = {}, vj = vOn('journal');
  if (vOn('money')) all('tx').forEach(x => { if (x.kind === 'out' && x.date.startsWith(mk)) sp[x.date] = (sp[x.date] || 0) + x.amt; }); if (vOn('body')) all('wo').forEach(w => { if (w.date.startsWith(mk)) wo[w.date] = w; });
  let h = '', quiet = []; const flush = () => { if (!quiet.length) return; const a = quiet[quiet.length - 1], b = quiet[0]; h += `<button class="vq" data-act="v-pick" data-k="${b}">${quiet.length === 1 ? `${fmtDate(b, { day: false })} · a quiet day` : `${+a.slice(8)}–${fmtDate(b, { day: false })} · ${quiet.length} quiet days`}</button>`; quiet = []; };
  for (let i = dn; i >= 1; i--) {
    const k = `${mk}-${pad(i)}`; if (k > t) continue; const x = R('day:' + k) || {}, ks = km[k];
    if (!ks && k !== sel && k !== t) { quiet.push(k); continue; } flush();
    const chip = (z, s) => `<span class="k-${z}"><i></i>${s}</span>`, c = [vOn('focus') && foc[k] && chip('focus', dur(foc[k])), vOn('task') && tsk[k] && chip('task', plural(tsk[k], 'task')), ks && ks.has('goal') && chip('goal', 'goal step'), vOn('habit') && hab[k] && chip('habit', plural(hab[k], 'habit')), wo[k] && chip('body', wo[k].kind), sp[k] && chip('money', `${dec(sp[k], 0)} ${mkc()}`), ks && ks.has('deadline') && chip('deadline', 'deadline')].filter(Boolean);
    h += `<button class="vdy ${k === sel ? 'sel' : ''} ${k === t ? 'td' : ''}" data-act="v-pick" data-k="${k}"><span class="vdy-d"><b>${i}</b><small>${DAY3[parseKey(k).getDay()]}</small></span>${!vj ? '' : x.mood != null ? moon(MOON_F[x.mood], 30) : '<i class="vdy-n"></i>'}<span class="vdy-t">${!vj ? c.length ? '' : '<b class="q">A quiet day</b>' : x.line ? `<b>${esc(x.line)}</b>` : `<b class="q">${k === t ? 'Today is still being written' : 'No sentence that day'}</b>`}${c.length ? `<span class="vdy-c">${c.join('')}</span>` : ''}</span></button>`;
  }
  flush(); return `<div class="list vdl" data-scroll="vdl-${mk}">${h || empty('Nothing was logged in this month.')}</div>`;
}
const mkc = () => mk(cur());
// the same day, further back
function memories(k) {
  const km = kindMap(), pm = n => { const d = parseKey(k), m = new Date(d.getFullYear(), d.getMonth() - n, 1, 12); return dkey(new Date(m.getFullYear(), m.getMonth(), Math.min(d.getDate(), daysInMonth(m.getFullYear(), m.getMonth())), 12)); };
  const l = [['A week earlier', addDays(k, -7)], ['A month earlier', pm(1)], ['Three months earlier', pm(3)], ['Six months earlier', pm(6)], ['A year earlier', pm(12)]].filter(x => km[x[1]]).slice(-2);
  return `<div class="vmem">${l.map(([n, d]) => { const x = R('day:' + d) || {}; return `<button data-act="v-pick" data-k="${d}">${vOn('journal') && x.mood != null ? moon(MOON_F[x.mood], 22) : '<i class="vmd"></i>'}<span><b>${n}</b><small>${vOn('journal') && x.line ? esc(x.line) : gCount(d)}</small></span></button>`; }).join('')}<button class="vrnd" data-act="v-random">Surprise me</button></div>`;
}
const heatOf = (v, [lo, hi]) => v ? .06 + .66 * Math.pow(clamp((v - lo) / Math.max(.5, hi - lo), 0, 1), 1.25) : 0;
const topOf = SM => { const v = Object.values(SM).sort((a, b) => a - b); return v.length ? [v.length > 20 ? v[Math.floor(v.length * .06)] : 0, v[Math.floor(v.length * .95)]] : [0, 1]; };
function vaultMonth(mk) {
  const [y, m] = mk.split('-').map(Number), first = `${mk}-01`, s0 = weekStart(first), rows = Math.ceil((diffDays(first, s0) + daysInMonth(y, m - 1)) / 7), SM = scoreMap(L.vLayer || 'all'), mx = topOf(SM), km = kindMap(), sel = vDayNow(), t = today();
  let h = '<div class="vm-h">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('') + `</div><div class="vm" style="--r:${rows}">`;
  for (let i = 0; i < rows * 7; i++) {
    const k = addDays(s0, i), x = R('day:' + k) || {}, fut = k > t, ks = km[k] ? [...km[k]] : [];
    h += `<button class="vc2 ${k.slice(0, 7) === mk ? '' : 'out'} ${fut ? 'fut' : ''} ${k === t ? 'td' : ''} ${k === sel ? 'sel' : ''}" style="--a:${fut ? 0 : heatOf(SM[k], mx).toFixed(2)}" data-act="v-pick" data-k="${k}" ${k === sel ? 'aria-current="date"' : ''} aria-label="${fmtDate(k)}, ${fut ? 'upcoming' : gCount2(ks)}"><b>${+k.slice(8)}</b>${vOn('journal') && x.mood != null ? moon(MOON_F[x.mood], 20) : ''}${vOn('journal') && x.line ? `<em>${esc(x.line)}</em>` : ''}<span class="vk">${ks.slice(0, 7).map(z => `<i class="k-${z}"></i>`).join('')}</span></button>`;
  }
  return h + '</div>';
}
const gCount2 = ks => ks.length ? ks.map(z => VKINDS[z].toLowerCase()).join(', ') : 'nothing logged';
function vaultYear(yr) {
  const SM = scoreMap(L.vLayer || 'all'), mx = topOf(SM), sel = vDayNow(), t = today();
  return `<div class="vy">${MON.map((n, m) => {
    const mk = `${yr}-${pad(m + 1)}`, s0 = weekStart(mk + '-01'), off = diffDays(mk + '-01', s0), dn = daysInMonth(yr, m); let c = '', sum = 0;
    for (let d = 1; d <= dn; d++) { const k = `${mk}-${pad(d)}`; if (SM[k]) sum++; c += `<i class="${k === sel ? 'sel' : ''} ${k === t ? 'td' : ''} ${k > t ? 'fut' : ''}" style="${d === 1 ? `grid-column:${off + 1};` : ''}--a:${heatOf(SM[k], mx).toFixed(2)}" data-k="${k}" data-tip="day"></i>`; }
    return `<div class="vym"><button data-act="v-mon" data-v="${mk}"><b>${n}</b><small>${sum ? plural(sum, 'day') : ''}</small></button><div class="vyg" data-act="v-cell">${c}</div></div>`;
  }).join('')}</div>`;
}
ACT['v-cell'] = (el, e) => { const c = e.target.closest('[data-k]'); if (!c || c.dataset.k > today()) return false; return ACT['v-pick'](c); };
ACT['v-mon'] = el => { L.vMon = el.dataset.v; L.vw = 'diary'; saveL(); };
ACT['v-step'] = el => { const [y, m] = vMon().split('-').map(Number), n = +el.dataset.v; if (!n) { L.vDay = today(); L.vMon = ''; } else { const d = new Date(y, m - 1 + n * (L.vw === 'year' ? 12 : 1), 1, 12); L.vMon = monthKey(dkey(d)); } saveL(); };
ACT['v-view'] = el => { L.vw = el.dataset.v; saveL(); };
ACT['v-tag'] = el => { L.vq = el.dataset.v; L.vKind = ''; saveL(); };
ACT['v-kind'] = el => { L.vKind = L.vKind === el.dataset.v ? '' : el.dataset.v; saveL(); };
ACT['v-clear'] = () => { L.vq = ''; L.vKind = ''; saveL(); const i = $('#vSearch'); if (i) i.value = ''; };
ACT['v-random'] = () => { const m = Object.keys(kindMap()).filter(k => k < today()); if (!m.length) { toast('No past days yet'); return false; } const k = m[Math.floor(Math.random() * m.length)]; L.vDay = k; L.vMon = monthKey(k); L.vFilt = 'all'; saveL(); };
// arrow keys walk through the days
function vaultArrow(key) {
  const k = addDays(vDayNow(), { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[key]); if (k > today()) return true;
  L.vDay = k; L.vMon = monthKey(k); L.vFilt = 'all'; saveL(); render(false); return true;
}
function searchAll(q) {
  q = q.toLowerCase(); const out = [], c = cur();
  const hit = s => s && String(s).toLowerCase().includes(q);
  all('task').forEach(t => { if (hit(t.title) || hit(t.notes) || hit(t.tag)) out.push({ k: t.done && t.doneAt ? keyOf(t.doneAt) : keyOf(t.created || Date.now()), kind: 'task', text: t.title, sub: t.done ? 'completed' : 'open task' }); });
  all('day').forEach(d => { if (hit(d.line) || (d.tags || []).some(x => hit(x) || hit(dn(x)))) out.push({ k: d.date, kind: 'journal', text: d.line || (d.tags || []).map(x => '#' + dn(x)).join(' '), sub: d.mood != null ? MOODS[d.mood] : '' }); });
  all('sess').forEach(x => { if (hit(x.label) || hit(x.note) || hit(typeOf(x.cat).n)) out.push({ k: keyOf(x.start), kind: 'focus', text: x.label || typeOf(x.cat).n, sub: dur(x.min) }); });
  all('tx').forEach(t => { if (hit(t.note) || hit(t.cat)) out.push({ k: t.date, kind: 'money', text: t.note || t.cat, sub: `${t.kind === 'in' ? '+' : '−'}${dec(Math.abs(t.amt))} ${c}` }); });
  all('goal').forEach(g => { if (hit(g.n) || hit(g.why) || (g.ms || []).some(m => hit(m.t))) out.push({ k: keyOf(g.created || Date.now()), kind: 'goal', text: g.n, sub: g.done ? 'achieved' : goalP(g) + '%' }); });
  all('dl').forEach(d => { if (hit(d.n) || hit(d.notes)) out.push({ k: d.d, kind: 'deadline', text: d.n, sub: d.done ? 'done' : 'due' }); });
  all('wkr').forEach(w => { if (hit(w.line) || hit(w.next)) out.push({ k: addDays(w.date, 6), kind: 'journal', text: w.line || w.next, sub: 'the whole week' }); });
  all('wo').forEach(w => { if (hit(w.kind) || hit(w.note)) out.push({ k: w.date, kind: 'body', text: `${w.kind} · ${dur(w.min)}`, sub: w.note || '' }); });
  all('plan').forEach(p => { if (hit(p.n)) out.push({ k: p.date, kind: 'plan', text: p.n, sub: `${p.s}–${p.e} · ${REP[p.rep || 'once'].toLowerCase()}` }); });
  return out.filter(x => vOn(x.kind)).sort((a, b) => b.k.localeCompare(a.k)).slice(0, 150);
}
ACT['v-filt'] = el => { L.vFilt = el.dataset.v; saveL(); };
ACT['v-day'] = el => { const v = el.dataset.v, k = v === 'today' ? today() : addDays(vDayNow(), +v); if (k > today()) return false; L.vDay = k; L.vMon = monthKey(k); L.vFilt = 'all'; saveL(); };
ACT['v-pick'] = el => { L.vDay = el.dataset.k; L.vMon = monthKey(el.dataset.k); L.vFilt = 'all'; saveL(); };
INPUT['v-search'] = el => { L.vq = el.value; saveL(); render(false); };

VIEWS.vault = {
  html() {
    const k = vDayNow(), q = (L.vq || '').trim(), view = L.vw || 'diary', mk = vMon(), [y, m] = mk.split('-').map(Number), nowM = monthKey(today());
    let main, head;
    if (q.length >= 2) {
      const res = searchAll(q), cnt = {}; res.forEach(r => { cnt[r.kind] = (cnt[r.kind] || 0) + 1; }); const kf = cnt[L.vKind] ? L.vKind : '', l = kf ? res.filter(r => r.kind === kf) : res, by = {};
      l.forEach(r => { const a = r.k.slice(0, 7); (by[a] = by[a] || []).push(r); });
      const mark = s => { const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
      head = `<div class="tph"><h2>${PL ? '„' : '“'}${esc(q)}”</h2><span class="meta">${res.length === 150 ? 'first 150 results' : plural(res.length, 'result')}</span></div><div class="tags">${Object.keys(cnt).map(c => `<button class="tg ${kf === c ? 'on' : ''}" data-act="v-kind" data-v="${c}">${tr(VKINDS[c])} ${cnt[c]}</button>`).join('')}</div>`;
      main = `<div class="list" data-scroll="vres">${Object.keys(by).map(a => `<div class="gl"><b>${MON[+a.slice(5) - 1]} ${a.slice(0, 4)}</b></div>${by[a].map(r => `<button class="vr ${r.k === k ? 'sel' : ''}" data-act="v-pick" data-k="${r.k}"><span class="vr-d"><b>${+r.k.slice(8)}</b>${DAY3[parseKey(r.k).getDay()]}</span><i class="k-${r.kind}"></i><span class="vr-t"><b>${mark(r.text)}</b><small>${VKINDS[r.kind]}${r.sub ? ' · ' + esc(tr(r.sub)) : ''}</small></span></button>`).join('')}`).join('') || empty('Nothing found. Try a shorter word.')}</div>`;
    } else {
      head = `<div class="mnv">${view === 'galaxy' ? `<h2>${plural(diffDays(today(), firstDay()) + 1, 'day')}</h2>` : `<button class="ic" data-act="v-step" data-v="-1" aria-label="Earlier">‹</button><h2>${view === 'year' ? y : MON[m - 1] + ' ' + y}</h2><button class="ic" data-act="v-step" data-v="1" ${(view === 'year' ? String(y) >= nowM.slice(0, 4) : mk >= nowM) ? 'disabled' : ''} aria-label="Later">›</button>${k !== today() || mk !== nowM ? '<button class="ic" data-act="v-step" data-v="0">Today</button>' : ''}`}</div>
        <div class="daynav">${view === 'diary' ? '' : `<select class="tsel" data-ch="v-layer" aria-label="What the brightness shows" title="What the brightness shows">${LAYERS.filter(([i]) => i === 'all' || vOn(i)).map(([i, l]) => `<option value="${i}" ${(L.vLayer || 'all') === i ? 'selected' : ''}>${l}</option>`).join('')}</select>`}<div class="segs">${[['diary', 'Diary'], ['month', 'Month'], ['year', 'Year'], ['galaxy', 'Galaxy']].map(([v, l]) => `<button class="seg ${view === v ? 'on' : ''}" data-act="v-view" data-v="${v}">${l}</button>`).join('')}</div></div>`;
      main = view === 'galaxy' ? '<div class="gx"><canvas id="galaxy"></canvas><div class="gtip" id="gtip"></div></div>' : view === 'year' ? vaultYear(y) : view === 'month' ? vaultMonth(mk) : vaultDiary(mk);
      if (view === 'galaxy') main += galLegend();
      if (view === 'year' || view === 'month') main += `<div class="vleg"><span class="vlh">quiet <i style="--a:.08"></i><i style="--a:.25"></i><i style="--a:.45"></i><i style="--a:.7"></i> full</span>${view === 'month' ? ['task', 'focus', 'habit', 'journal', 'body', 'money', 'deadline', 'goal'].filter(vOn).map(z => `<span><i class="k-${z}"></i>${VKINDS[z]}</span>`).join('') : ''}</div>`;
    }
    return `<div class="vp">
      <section class="card vp-s"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="vSearch" data-quick data-in="v-search" value="${esc(L.vq || '')}" placeholder="Find anything you ever wrote down: a task, a sentence, a purchase, a session…" autocomplete="off" aria-label="Search everything">${q ? '<button class="ic" data-act="v-clear">Clear</button>' : ''}<button class="ic vop ${L.vOpt ? 'on' : ''}" data-act="v-opts" aria-expanded="${!!L.vOpt}">What to show</button><label class="vp-d">Go to <input type="date" data-ch="v-date" value="${k}" max="${today()}" aria-label="Go to date"></label>${L.vOpt ? `<div class="vopts">${chips('vshow', VSHOW())}<small>What you turn off stays saved. The Vault only leaves it out.</small></div>` : ''}</section>
      <section class="card vp-m"><div class="ch">${head}</div>${main}</section>
      <section class="card vp-r">${vaultDay(k)}${memories(k)}${k <= today() && isVis('journal') ? `<button class="btn" data-act="j-edit" data-k="${k}">${R('day:' + k) ? 'Edit this day in the journal' : 'Write something about this day'}</button>` : ''}</section>
    </div>`;
  },
  mount(v, anim) {
    const dl = $('.vdl', v), on = dl && $('.vdy.sel', dl); if (on && dl._k !== on.dataset.k) { dl._k = on.dataset.k; on.scrollIntoView({ block: 'nearest' }); }
    const cv = $('#galaxy', v), tip = $('#gtip', v); if (!cv) return;
    drawGalaxy(cv, anim);
    if (cv._on) return; cv._on = 1;
    cv.addEventListener('mousemove', e => {
      const s = galaxyHit(e);
      if (!s) { tip.classList.remove('on'); cv.style.cursor = ''; return; }
      cv.style.cursor = 'pointer';
      const d = R('day:' + s.k);
      tip.innerHTML = `<b>${fmtDate(s.k, { year: true })}</b><span>${gCount(s.k)}${d && vOn('journal') && d.mood != null ? ' · ' + MOODS[d.mood].toLowerCase() : ''}</span>${d && vOn('journal') && d.line ? `<em>${PL ? '„' : '“'}${esc(d.line.slice(0, 90))}”</em>` : ''}`;
      tip.style.left = (s.x - gal.W / 2) * gz.s + gal.W / 2 + gz.x + 'px'; tip.style.top = (s.y - gal.H / 2) * gz.s + gal.H / 2 + gz.y + 'px'; tip.classList.add('on');
    });
    cv.addEventListener('mouseleave', () => tip.classList.remove('on'));
    cv.addEventListener('click', e => { const s = galaxyHit(e); if (s) { L.vDay = s.k; L.vMon = monthKey(s.k); L.vFilt = 'all'; saveL(); render(false); } });
  }
};
let galRz; addEventListener('resize', () => { clearTimeout(galRz); galRz = setTimeout(() => { const cv = $('#galaxy'); if (cv) drawGalaxy(cv, false); }, 150); });
