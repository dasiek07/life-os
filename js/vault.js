'use strict';
/* ==========================================================================
   VAULT — everything you logged, in space and time.
   A spiral galaxy of days (oldest at the core, today at the rim), a full
   recall of any day, and search across every record.
   ========================================================================== */
const VKINDS = { task: 'Tasks', focus: 'Focus', plan: 'Plan', deadline: 'Deadlines', goal: 'Goals', habit: 'Habits', body: 'Body', money: 'Money', journal: 'Journal' };

function dayEvents(k) {
  const ev = [], c = cur();
  const at = (ms, kind, text, sub, cls) => ev.push({ t: ms, kind, text, sub: sub || '', cls: cls || '' });
  all('task').forEach(t => {
    if (t.done && t.doneAt && keyOf(t.doneAt) === k) at(t.doneAt, 'task', 'Completed: ' + t.title, t.tag ? '#' + t.tag : '');
    if (t.created && keyOf(t.created) === k && !String(t.id).startsWith('seed-')) at(t.created, 'task', 'Added task: ' + t.title, t.due ? 'for ' + relDay(t.due).toLowerCase() : '', 'dim');
  });
  all('sess').forEach(x => { if (keyOf(x.start) === k) at(x.start, 'focus', `${typeOf(x.cat).id ? typeOf(x.cat).n : 'Focus'}${x.label ? ': ' + x.label : ''}`, `${hm(x.start)}–${hm(endOf(x))} · ${dur(x.min)}${x.note ? ' · ' + x.note : ''}`); });
  if (k <= today()) planFor(k).filter(p => !p.created || keyOf(p.created) <= k).forEach(p => {
    const d = parseKey(k); const [h, m] = p.s.split(':').map(Number); d.setHours(h, m, 0, 0);
    at(d.getTime(), 'plan', p.n, `planned ${p.s}–${p.e}`, 'dim');
  });
  all('dl').forEach(d => {
    if (d.d === k) at(parseKey(k).setHours(23, 59, 0, 0), 'deadline', 'Deadline: ' + d.n, d.done ? 'done' : k < today() ? 'missed' : 'due', d.done ? '' : 'hot');
    if (d.done && d.doneAt && keyOf(d.doneAt) === k) at(d.doneAt, 'deadline', 'Deadline met: ' + d.n, d.d === k ? 'on the day' : diffDays(d.d, k) > 0 ? plural(diffDays(d.d, k), 'day') + ' early' : 'late');
  });
  all('goal').forEach(g => {
    if (g.created && keyOf(g.created) === k && !String(g.id).startsWith('seed-')) at(g.created, 'goal', 'New goal: ' + g.n, g.cat || '');
    (g.ms || []).forEach(m => { if (m.d && m.at && keyOf(m.at) === k) at(m.at, 'goal', 'Milestone: ' + m.t, g.n); });
    if (g.done && g.doneAt && keyOf(g.doneAt) === k) at(g.doneAt, 'goal', 'Goal achieved: ' + g.n, g.cat || '');
  });
  all('habit').forEach(h => { const v = h.days && h.days[k]; if (v) at(typeof v === 'number' && keyOf(v) === k ? v : parseKey(k).setHours(12, 0, 0, 0), 'habit', h.n, 'habit done'); });
  all('wo').forEach(w => { if (w.date === k) at(w.created && keyOf(w.created) === k ? w.created : parseKey(k).setHours(18, 0, 0, 0), 'body', `${w.kind} · ${dur(w.min)}`, w.note || 'workout'); });
  all('tx').forEach(t => { if (t.date === k) at(t.created && keyOf(t.created) === k ? t.created : parseKey(k).setHours(12, 0, 0, 0), 'money', `${t.kind === 'in' ? '+' : t.kind === 'adj' ? '±' : '−'}${dec(Math.abs(t.amt))} ${c} · ${t.note || t.cat}`, t.kind === 'in' ? 'income' : t.kind === 'adj' ? 'balance adjusted' : t.cat); });
  const d = R('day:' + k);
  if (d) {
    if (d.line) at(d.lineAt && keyOf(d.lineAt) === k ? d.lineAt : parseKey(k).setHours(22, 0, 0, 0), 'journal', '“' + d.line + '”', 'one line');
  }
  return ev.sort((a, b) => a.t - b.t);
}
// activity per day in one pass (used to size the stars)
const LAYERS = [['all', 'Everything'], ['focus', 'Focus'], ['task', 'Tasks done'], ['journal', 'Journal'], ['habit', 'Habits'], ['body', 'Body'], ['money', 'Money']];
CHANGE['v-layer'] = el => { L.vLayer = el.value; saveL(); };
ACT['v-random'] = () => { const m = Object.keys(scoreMap()).filter(k => k < today()); if (!m.length) { toast('No past days yet'); return false; } L.vDay = m[Math.floor(Math.random() * m.length)]; L.vMode = 'day'; L.vFilt = 'all'; saveL(); };
function scoreMap(layer = 'all') {
  const m = {}, inc = (k, n = 1) => { if (k) m[k] = (m[k] || 0) + n; };
  if (layer === 'focus') { all('sess').forEach(x => inc(keyOf(x.start), x.min)); return m; }
  if (layer === 'task') { all('task').forEach(t => { if (t.done && t.doneAt) inc(keyOf(t.doneAt)); }); return m; }
  if (layer === 'habit') { all('habit').forEach(h => Object.keys(h.days || {}).forEach(k => inc(k))); return m; }
  if (layer === 'money') { all('tx').forEach(t => { if (t.kind === 'out') inc(t.date, t.amt); }); for (const k in m) m[k] = Math.sqrt(m[k]); return m; }
  if (layer === 'journal') { all('day').forEach(d => { if (d.line || d.mood != null) inc(d.date, 1 + (d.mood || 0)); }); return m; }
  if (layer === 'body') { all('wo').forEach(w => inc(w.date, 3)); all('day').forEach(d => { if (d.steps) inc(d.date, d.steps / 4000); if (d.sleepH) inc(d.date, d.sleepH / 6); }); return m; }
  all('task').forEach(t => { if (t.done && t.doneAt) inc(keyOf(t.doneAt)); });
  all('sess').forEach(x => inc(keyOf(x.start)));
  all('dl').forEach(d => { if (d.done && d.doneAt) inc(keyOf(d.doneAt)); });
  all('goal').forEach(g => { (g.ms || []).forEach(x => { if (x.d && x.at) inc(keyOf(x.at)); }); if (g.done && g.doneAt) inc(keyOf(g.doneAt)); });
  all('habit').forEach(h => Object.keys(h.days || {}).forEach(k => inc(k)));
  all('wo').forEach(w => inc(w.date));
  all('tx').forEach(t => inc(t.date));
  all('day').forEach(d => { if (d.line) inc(d.date); if (d.mood != null) inc(d.date); if (d.water || d.steps || d.sleepH) inc(d.date); });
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
function glowDot() { if (glowC) return glowC; glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const g = glowC.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(215,225,255,.5)'); r.addColorStop(1, 'rgba(215,225,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return glowC; }
function drawGalaxy(cv, intro) {
  const box = cv.parentElement, dpr = Math.min((devicePixelRatio || 1) * Z, 2), W = box.clientWidth, H = box.clientHeight;
  // nothing it shows has changed? then leave the picture alone
  const sg = [cv, index(), W, H, L.vDay, L.vLayer, today()]; if (!intro && sg.every((v, i) => v === galSig[i])) return; galSig = sg;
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
    stars.push({ k, x: cx + Math.cos(th) * r, y: cy + Math.sin(th) * r, sc, mood: d ? d.mood : null, line: !!(d && d.line), th, r });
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
      const q = s.sc / maxSc, rad = 1.1 + q * 4.2, al = s.sc ? .35 + q * .65 : .16;
      if (s.sc) { x.globalAlpha = al; x.drawImage(glowDot(), s.x - rad * 3.2, s.y - rad * 3.2, rad * 6.4, rad * 6.4); x.globalAlpha = 1; }
      x.fillStyle = `rgba(255,255,255,${al})`; x.beginPath(); x.arc(s.x, s.y, rad, 0, 6.283); x.fill();
      if (s.line) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(s.x, s.y, rad + 2.6, 0, 6.283); x.stroke(); }
      if (k === t0) { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.2; x.beginPath(); x.arc(s.x, s.y, rad + 6, 0, 6.283); x.stroke(); }
      if (k === sel) { x.strokeStyle = '#b8937f'; x.lineWidth = 1.6; x.beginPath(); x.arc(s.x, s.y, rad + 4, 0, 6.283); x.stroke(); }
    });
  }
  if (intro) requestAnimationFrame(() => { if (gal.run === run) frame(); }); else frame();
}
function galaxyHit(e) {
  if (!gal) return null;
  const r = gal.cv.getBoundingClientRect(), mx = (e.clientX - r.left) / Z, my = (e.clientY - r.top) / Z;
  let best = null, bd = 18 * 18;
  gal.stars.forEach(s => { if (s.sc < 0) return; const d = (s.x - mx) ** 2 + (s.y - my) ** 2; if (d < bd) { bd = d; best = s; } });
  return best;
}

const gCount = k => { const n = dayEvents(k).length; return n ? plural(n, 'thing') + ' logged' : 'quiet day'; };

/* ---------- recall + search ---------- */
function recallHtml(k) {
  const d = R('day:' + k) || {}, ev = dayEvents(k), st = SET();
  const focus = minOn(k), tasksDone = ev.filter(e => e.kind === 'task' && e.text.startsWith('Completed')).length;
  const filt = L.vFilt || 'all';
  const shown = ev.filter(e => filt === 'all' ? true : e.kind === filt);
  const chips = [];
  if (d.mood != null) chips.push(`<span class="vc"><i class="dot m${d.mood}"></i>${MOODS[d.mood]}</span>`);
  if (d.energy) chips.push(`<span class="vc">energy ${d.energy}/5</span>`);
  if (focus) chips.push(`<span class="vc">${dur(focus)} focus</span>`);
  if (tasksDone) chips.push(`<span class="vc">${plural(tasksDone, 'task')} done</span>`);
  if (d.water) chips.push(`<span class="vc">${num(d.water)} ml water</span>`);
  if (d.sleepH) chips.push(`<span class="vc">${dec(d.sleepH, 1)} h sleep</span>`);
  if (d.steps) chips.push(`<span class="vc">${num(d.steps)} steps</span>`);
  if (d.weight) chips.push(`<span class="vc">${d.weight} kg</span>`);
  (d.tags || []).forEach(t => chips.push(`<span class="vc tg">#${esc(t)}</span>`));
  const kinds = [...new Set(ev.map(e => e.kind))];
  return `<div class="vday">
    ${d.line ? `<blockquote>${esc(d.line)}</blockquote>` : ''}
    ${chips.length ? `<div class="vchips">${chips.join('')}</div>` : ''}
    ${kinds.length > 1 ? `<div class="vfilt"><button class="tg ${filt === 'all' ? 'on' : ''}" data-act="v-filt" data-v="all">All ${ev.length}</button>${kinds.map(x => `<button class="tg ${filt === x ? 'on' : ''}" data-act="v-filt" data-v="${x}">${VKINDS[x]}</button>`).join('')}</div>` : ''}
    <div class="tline">${shown.map(e => `<div class="te ${e.kind} ${e.cls}"><span class="tt2">${hm(e.t)}</span><i></i><div><b>${esc(e.text)}</b>${e.sub ? `<small>${VKINDS[e.kind]} · ${esc(e.sub)}</small>` : `<small>${VKINDS[e.kind]}</small>`}</div></div>`).join('') || empty(k > today() ? 'This day has not happened yet.' : 'Nothing was logged on this day.')}</div>
  </div>`;
}
function searchAll(q) {
  q = q.toLowerCase(); const out = [], c = cur();
  const hit = s => s && String(s).toLowerCase().includes(q);
  all('task').forEach(t => { if (hit(t.title) || hit(t.notes) || hit(t.tag)) out.push({ k: t.done && t.doneAt ? keyOf(t.doneAt) : keyOf(t.created || Date.now()), kind: 'task', text: t.title, sub: t.done ? 'completed' : 'open task' }); });
  all('day').forEach(d => { if (hit(d.line) || (d.tags || []).some(hit)) out.push({ k: d.date, kind: 'journal', text: d.line || (d.tags || []).map(x => '#' + x).join(' '), sub: d.mood != null ? MOODS[d.mood] : '' }); });
  all('sess').forEach(x => { if (hit(x.label) || hit(x.note) || hit(typeOf(x.cat).n)) out.push({ k: keyOf(x.start), kind: 'focus', text: x.label || typeOf(x.cat).n, sub: dur(x.min) }); });
  all('tx').forEach(t => { if (hit(t.note) || hit(t.cat)) out.push({ k: t.date, kind: 'money', text: t.note || t.cat, sub: `${t.kind === 'in' ? '+' : '−'}${dec(Math.abs(t.amt))} ${c}` }); });
  all('goal').forEach(g => { if (hit(g.n) || hit(g.why) || (g.ms || []).some(m => hit(m.t))) out.push({ k: keyOf(g.created || Date.now()), kind: 'goal', text: g.n, sub: g.done ? 'achieved' : goalP(g) + '%' }); });
  all('dl').forEach(d => { if (hit(d.n) || hit(d.notes)) out.push({ k: d.d, kind: 'deadline', text: d.n, sub: d.done ? 'done' : 'due' }); });
  all('wo').forEach(w => { if (hit(w.kind) || hit(w.note)) out.push({ k: w.date, kind: 'body', text: `${w.kind} · ${dur(w.min)}`, sub: w.note || '' }); });
  all('plan').forEach(p => { if (hit(p.n)) out.push({ k: p.date, kind: 'plan', text: p.n, sub: `${p.s}–${p.e} · ${REP[p.rep || 'once'].toLowerCase()}` }); });
  return out.sort((a, b) => b.k.localeCompare(a.k)).slice(0, 150);
}
ACT['v-filt'] = el => { L.vFilt = el.dataset.v; saveL(); };
ACT['v-day'] = el => { const v = el.dataset.v, c = L.vDay || today(); L.vDay = v === 'today' ? today() : addDays(c, +v); L.vFilt = 'all'; saveL(); };
ACT['v-mode'] = el => { L.vMode = el.dataset.v; saveL(); };
ACT['v-pick'] = el => { L.vDay = el.dataset.k; L.vMode = 'day'; L.vFilt = 'all'; saveL(); };
CHANGE['v-date'] = el => { if (el.value) { L.vDay = el.value; L.vFilt = 'all'; saveL(); } };
INPUT['v-search'] = el => { L.vq = el.value; saveL(); render(false); };

VIEWS.vault = {
  html() {
    const k = L.vDay || today(), mode = L.vMode || 'day';
    const f = firstDay(), span = diffDays(today(), f) + 1;
    let total = 0; for (const id in S.recs) if (!S.recs[id].del) total++;
    let right;
    if (mode === 'search') {
      const q = (L.vq || '').trim(), res = q.length >= 2 ? searchAll(q) : [];
      right = `<input class="search wide" id="vSearch" data-in="v-search" value="${esc(L.vq || '')}" placeholder="Search everything — tasks, lines, sessions, money, goals…" autocomplete="off" autofocus>
        <div class="list" data-scroll="vsearch">${q.length < 2 ? empty('Type at least two letters.') : res.map(r => `<button class="sres" data-act="v-pick" data-k="${r.k}"><span class="sd">${fmtDate(r.k)}</span><b>${esc(r.text)}</b><small>${VKINDS[r.kind]}${r.sub ? ' · ' + esc(r.sub) : ''}</small></button>`).join('') || empty('Nothing found.')}</div>`;
    } else {
      right = `<div class="vhead"><button class="ic" data-act="v-day" data-v="-1" aria-label="Previous day">‹</button><div class="vt"><b>${k === today() ? 'Today' : relDay(k) === fmtDate(k, { day: false }) ? DAYS[parseKey(k).getDay()] : relDay(k)}</b><span>${fmtDate(k, { year: true })}</span></div><button class="ic" data-act="v-day" data-v="1" aria-label="Next day">›</button><input type="date" data-ch="v-date" value="${k}" aria-label="Go to date"></div>
        <div class="list" data-scroll="vday">${recallHtml(k)}</div>`;
    }
    return `<div class="vault-page">
      <section class="card v-galaxy">
        <div class="ch"><h2>Your galaxy</h2><div class="daynav"><span class="meta">${plural(span, 'day')} · ${num(total)} things</span><select class="tsel" data-ch="v-layer" aria-label="What the stars show">${LAYERS.map(([i, l]) => `<option value="${i}" ${(L.vLayer || 'all') === i ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
        <div class="gx"><canvas id="galaxy"></canvas><div class="gtip" id="gtip"></div></div>
        <div class="glegend"><span><i class="s1"></i>quiet day</span><span><i class="s3"></i>busy day</span><span><i class="sl"></i>has a journal line</span><span><i class="st"></i>today</span><span><i class="ss"></i>selected</span></div>
      </section>
      <section class="card v-recall">
        <div class="ch"><div class="segs"><button class="seg ${mode === 'day' ? 'on' : ''}" data-act="v-mode" data-v="day">Recall a day</button><button class="seg ${mode === 'search' ? 'on' : ''}" data-act="v-mode" data-v="search">Search</button></div><div class="daynav">${mode === 'day' ? `${k !== today() ? '<button class="link" data-act="v-day" data-v="today">Today</button>' : ''}<button class="ic" data-act="v-random" title="Jump to a random day">Surprise me</button>${k <= today() && isVis('journal') ? `<button class="ic" data-act="j-edit" data-k="${k}">Edit day</button>` : ''}` : ''}</div></div>
        ${right}
      </section>
    </div>`;
  },
  mount(v, anim) {
    const cv = $('#galaxy', v), tip = $('#gtip', v); if (!cv) return;
    drawGalaxy(cv, anim);
    if (cv._on) return; cv._on = 1;
    cv.addEventListener('mousemove', e => {
      const s = galaxyHit(e);
      if (!s) { tip.classList.remove('on'); cv.style.cursor = ''; return; }
      cv.style.cursor = 'pointer';
      const d = R('day:' + s.k);
      tip.innerHTML = `<b>${fmtDate(s.k, { year: true })}</b><span>${gCount(s.k)}${d && d.mood != null ? ' · ' + MOODS[d.mood].toLowerCase() : ''}</span>${d && d.line ? `<em>“${esc(d.line.slice(0, 90))}”</em>` : ''}`;
      tip.style.left = s.x + 'px'; tip.style.top = s.y + 'px'; tip.classList.add('on');
    });
    cv.addEventListener('mouseleave', () => tip.classList.remove('on'));
    cv.addEventListener('click', e => { const s = galaxyHit(e); if (s) { L.vDay = s.k; L.vMode = 'day'; L.vFilt = 'all'; saveL(); render(false); } });
  }
};
let galRz; addEventListener('resize', () => { clearTimeout(galRz); galRz = setTimeout(() => { const cv = $('#galaxy'); if (cv) drawGalaxy(cv, false); }, 150); });
