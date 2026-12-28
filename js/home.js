'use strict';
/* ==========================================================================
   TODAY — the orbit of your day (plan + timed tasks + real focus sessions),
   deadlines, and the home screen that ties every module together.
   plan: { n, s, e, date, rep: once|daily|weekdays|weekly, skip[] }
   dl:   { n, d, notes, done, doneAt }
   ========================================================================== */
function planFor(k) {
  const wd = parseKey(k).getDay();
  return all('plan').filter(p => {
    if ((p.skip || []).includes(k)) return false;
    const from = p.date || '0000-00-00';
    if (p.rep === 'daily') return k >= from;
    if (p.rep === 'weekdays') return k >= from && wd > 0 && wd < 6;
    if (p.rep === 'weekly') return k >= from && parseKey(from).getDay() === wd;
    return p.date === k;
  });
}
const blockEnd = (s, e) => { const a = toMin(s); let b = e ? toMin(e) : a + 30; if (b <= a) b = Math.min(a + 30, 1439); return b; };
// your own blocks, and with them what someone close planned for the two of you
const blocksFor = k => { const b = ownBlocks(k), t = togBlocks(k); return t.length ? b.concat(t).sort((x, y) => x.a - y.a || x.b - y.b) : b; };
function ownBlocks(k) {
  const b = planFor(k).map(p => ({ id: p.id, kind: 'plan', n: p.n, s: p.s, e: p.e, a: toMin(p.s), b: blockEnd(p.s, p.e), rep: p.rep, c: colOf(p.n), more: p.src ? ttMore(p) : '', tog: p.tog }));
  all('task').filter(t => t.due === k && t.s).forEach(t => b.push({ id: t.id, kind: 'task', n: t.title, s: t.s, e: t.e || fromMin(blockEnd(t.s, t.e)), a: toMin(t.s), b: blockEnd(t.s, t.e), done: t.done, c: colOf(t.title) }));
  return b.sort((x, y) => x.a - y.a || x.b - y.b);
}
/* every name has its own soft colour, the same one every day; it can be changed in the block */
const PCOLS = { soft: ['#9fb8ff', '#8ee0c2', '#e2a6c6', '#e6d68f', '#bda4f2', '#86cfe8', '#b9d98c', '#e89aa4', '#c8ccd8', '#b89f88'], vivid: ['#5f8dff', '#35cf9c', '#ee6fb0', '#f2d14e', '#a06bff', '#3cbdf0', '#9ad63f', '#f26a7d', '#d6dae6', '#b08d6c'] };
const pcols = () => PCOLS[SET().ringk] || null;
function colMap() {
  const ix = index(); if (ix.cols) return ix.cols;
  // names that meet on the same weekday get different colours for as long as there are enough of them
  const m = ix.cols = {}, by = (a, b) => (a.created || 0) - (b.created || 0) || String(a.id).localeCompare(b.id), use = Array(10).fill(0), on = use.map(() => Array(7).fill(0)), nm = {};
  const see = (n, r, w, all7) => { const x = nm[String(n).toLowerCase()] = nm[String(n).toLowerCase()] || { w, d: Array(7).fill(0), col: null }; if (all7) x.d.fill(1); else if (r) x.d[parseKey(r).getDay()] = 1; return x; };
  all('plan').sort(by).forEach(p => { const x = see(p.n, p.date, 1, p.rep === 'daily'); if (p.rep === 'weekdays') [1, 2, 3, 4, 5].forEach(i => { x.d[i] = 1; }); if (p.col != null && x.col == null) x.col = p.col; });
  all('task').filter(t => t.s).sort(by).forEach(t => see(t.title, t.due, .05));
  const put1 = (q, x, i) => { m[q] = i; use[i] += x.w; x.d.forEach((v, j) => { on[i][j] += v * x.w; }); };
  const wide = x => x.d.reduce((a, v) => a + v, 0) * x.w, l = Object.entries(nm).sort((a, b) => wide(b[1]) - wide(a[1])); l.filter(([, x]) => x.col != null).forEach(([q, x]) => put1(q, x, x.col));
  l.filter(([, x]) => x.col == null).forEach(([q, x]) => {
    const h = parseInt(ttHash(q).slice(-6), 36) % 10; let best = h, bs = 1e9;
    for (let j = 0; j < 10; j++) { const i = (h + j) % 10, s = x.d.reduce((a, v, d) => a + v * on[i][d], 0) * 100 + use[i]; if (s < bs - 1e-9) { bs = s; best = i; } }
    put1(q, x, best);
  });
  return m;
}
const colOf = n => { const p = pcols(); return p ? p[colMap()[String(n).toLowerCase()] || 0] : '#c9ccd6'; };
// blocks at the same time get lanes next to each other; at = where the name points to
function ringBlocks(k) {
  const l = blocksFor(k), pal = pcols();
  if (pal) l.forEach((e, i) => { if (!pal.includes(e.c)) return; const near = l.slice(0, i).filter(x => x.n !== e.n && x.b > e.a - 30).map(x => x.c); if (near.includes(e.c)) { let j = pal.indexOf(e.c); for (let q = 0; q < 10 && near.includes(pal[j]); q++) j = (j + 3) % 10; e.c = pal[j]; } });
  return laneBlocks(l);
}
function laneBlocks(l, max = 3) {
  let g = [], end = -1, ends = [];
  const close = () => { g.forEach(e => { e.of = ends.length; }); g = []; ends = []; };
  l.forEach(e => {
    const b = Math.max(e.b, e.a + 9); if (e.a >= end) close();
    let n = ends.findIndex(x => x <= e.a); if (n < 0) n = ends.length < max ? ends.length : ends.indexOf(Math.min(...ends));
    ends[n] = b; e.ln = n; g.push(e); end = Math.max(end, b);
  });
  close();
  l.forEach(e => {
    let best = 0, from = 0, run = 0; e.at = (e.a + Math.min(e.b, 1440)) / 2; if (!e.ln) return;
    for (let m = e.a; m < e.b; m += 5) { if (l.some(x => x !== e && x.ln < e.ln && m >= x.a - 2 && m < x.b + 2)) run = 0; else { run += 5; if (run > best) { best = run; from = m + 5 - run; } } }
    if (best) e.at = from + best / 2;
  });
  return l;
}
const REP = { once: 'Once', daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' };
function parsePlan(v) {
  const m = v.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:(?:-|–|—|to|do)\s*(\d{1,2})(?:[:.](\d{2}))?)?\s+(.+)$/i);
  if (!m) return 'Start with a time, e.g. 14:00–15:30 Gym';
  const h1 = +m[1], m1 = +(m[2] || 0);
  if (h1 > 23 || m1 > 59) return 'That start time does not exist';
  let e;
  if (m[3] != null) { const h2 = +m[3], m2 = +(m[4] || 0); if (h2 > 23 || m2 > 59) return 'That end time does not exist'; e = pad(h2) + ':' + pad(m2); }
  else e = fromMin(Math.min(h1 * 60 + m1 + 60, 1439));
  let n = m[5].trim(), rep = 'once';
  if (PL) n = n.replace(/\s+(codziennie|co dzie[nń])$/i, ' daily').replace(/\s+(w dni robocze|co dzie[nń] roboczy)$/i, ' weekdays').replace(/\s+co tydzie[nń]$/i, ' weekly');
  n = n.replace(/\s+(daily|every\s*day|weekdays|every\s*weekday|weekly|every\s*week)$/i, (x, r) => {
    r = r.toLowerCase().replace(/\s+/g, '');
    rep = r === 'daily' || r === 'everyday' ? 'daily' : r.startsWith('weekday') || r === 'everyweekday' ? 'weekdays' : 'weekly';
    return '';
  }).trim();
  if (!n) return 'Name the block, e.g. 14:00–15:30 Gym';
  return { s: pad(h1) + ':' + pad(m1), e, n, rep };
}
ACT['plan-copy'] = () => { const k = today(), l = planFor(addDays(k, -7)).filter(p => p.rep === 'once'); l.forEach(p => add('plan', { n: p.n, s: p.s, e: p.e, rep: 'once', date: k, skip: [] })); toast(plural(l.length, 'block') + ' copied'); };
FORM['plan-add'] = f => {
  const i = f.querySelector('input'), p = parsePlan(i.value.trim());
  if (typeof p === 'string') { if (i.value.trim()) toast(p); return false; }
  add('plan', { ...p, date: f.dataset.k || today(), skip: [] });
  i.value = '';
  if (p.rep !== 'once') toast(`Added · ${REP[p.rep].toLowerCase()}`);
};
ACT['block-open'] = el => el.dataset.kind === 'tog' ? openDrawer('tog', el.dataset.id, el.dataset.k || today()) : el.dataset.kind === 'task' ? openDrawer('task', el.dataset.id) : openDrawer('plan', el.dataset.id, el.dataset.k || today());
ACT['plan-col'] = el => { const p = R(el.dataset.id); if (!p) return false; const n = p.n.toLowerCase(), v = el.dataset.v === '' ? null : +el.dataset.v; all('plan').filter(x => x.n.toLowerCase() === n).forEach(x => upd(x.id, { col: v })); };
INPUT['plan-name'] = el => later('pn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
CHANGE['plan-f'] = el => {
  const p = R(el.dataset.id); if (!p || !el.value) return false;
  const f = { [el.dataset.f]: el.value };
  if (el.dataset.f === 'rep' && el.value !== 'once' && drawer && drawer.k && drawer.k < p.date) f.date = drawer.k;
  upd(p.id, f);
};
ACT['plan-skip'] = el => { const p = R(el.dataset.id); if (!p) return false; upd(p.id, { skip: [...(p.skip || []), el.dataset.k] }); closeDrawer(); toast('Skipped for this day'); return false; };
ACT['plan-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Block removed', () => { restore(r); render(false); }); return false; };
DRAWERS.plan = (id, k) => {
  const p = R(id); if (!p) return null;
  return drHead('Plan block', p.rep && p.rep !== 'once' ? `${REP[p.rep]} since ${fmtDate(p.date)}` : fmtDate(p.date)) + `
  ${p.src ? `<div class="pl-info"><b>${esc(ttMore(p) || p.full)}</b>${p.who ? `<small>${esc(p.who)}</small>` : ''}${p.place ? `<small>${esc(p.place)}</small>` : ''}<small>From your timetable. A newer file can change it.</small></div>` : ''}
  <label class="fl">Name<input id="dPlan" enterkeyhint="done" data-in="plan-name" data-id="${p.id}" value="${esc(p.n)}" autocomplete="off"></label>
  <div class="frow">
    <label class="fl sm">Start<input type="time" data-ch="plan-f" data-f="s" data-id="${p.id}" value="${p.s}"></label>
    <label class="fl sm">End<input type="time" data-ch="plan-f" data-f="e" data-id="${p.id}" value="${p.e || ''}"></label>
    <label class="fl">Repeat<select data-ch="plan-f" data-f="rep" data-id="${p.id}">${Object.keys(REP).map(r => `<option value="${r}" ${(p.rep || 'once') === r ? 'selected' : ''}>${REP[r]}</option>`).join('')}</select></label>
  </div>
  ${pcols() ? `<div class="dsec"><h4>Colour</h4><div class="swatches pcol">${pcols().map((c, i) => `<button class="swc ${colMap()[p.n.toLowerCase()] === i ? 'on' : ''}" style="--c:${c}" data-act="plan-col" data-id="${p.id}" data-v="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}${p.col != null ? `<button class="link" data-act="plan-col" data-id="${p.id}" data-v="">Automatic</button>` : ''}</div></div>` : ''}
  ${Pair.on ? `<div class="opt tgo"><div><b>Together</b><small>${p.tog ? togNote(p.id, k || p.date) : `Shows up in the calendar of ${esc(Pair.name)} too`}</small></div><div class="octl">${sw(p.tog, `data-act="plan-tog" data-id="${p.id}" data-k="${k || p.date}"`, 'Together')}</div></div>` : ''}
  <div class="dr-foot">
    <button class="btn primary" data-act="drawer-close">Done</button>
    ${p.rep && p.rep !== 'once' && k ? `<button class="btn" data-act="plan-skip" data-id="${p.id}" data-k="${k}">Skip ${k === today() ? 'today' : fmtDate(k)}</button>` : ''}
    <button class="btn danger" data-act="plan-del" data-id="${p.id}">${p.rep && p.rep !== 'once' ? 'Delete all repeats' : 'Delete'}</button>
  </div>`;
};

const togNote = (id, k) => { const r = theirResp(id, k); return r === 'yes' ? `${esc(Pair.name)} is coming` : r === 'no' ? `${esc(Pair.name)} cannot make it` : `Waiting for an answer from ${esc(Pair.name)}`; };
ACT['plan-tog'] = el => { const p = R(el.dataset.id); if (!p) return false; upd(p.id, { tog: p.tog ? 0 : 1 }); if (!p.tog) Pair.ping('plan', `${p.n} · ${fmtDate(el.dataset.k)} ${p.s}`.replace(/[\uE000\uE001]/g, '')); };

/* ---------- the ring: a whole day as a circle ---------- */
let ro = 0; // turns the ring so that noon is on top, only while the Today ring is drawn
const C0 = 200, ang = m => (m + ro) / 1440 * Math.PI * 2 - Math.PI / 2, pt = (r, a) => [C0 + Math.cos(a) * r, C0 + Math.sin(a) * r];
function arc(r, m1, m2) {
  if (m2 - m1 >= 1439) m2 = m1 + 1439;
  const a1 = ang(m1), a2 = ang(m2), [x1, y1] = pt(r, a1), [x2, y2] = pt(r, a2), large = (m2 - m1) > 720 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}
// a piece of a band with softly rounded corners and a real gap to its neighbour
function sector(r0, r1, m1, m2) {
  const g = 1.9 / ((r0 + r1) / 2) * 229.2; m1 += g; m2 = Math.min(m2, m1 + 1436) - g; if (m2 - m1 < 2.5) { const c = (m1 + m2) / 2; m1 = c - 1.25; m2 = c + 1.25; }
  r0 += 1.4; r1 -= 1.4; const f = p => p.map(x => x.toFixed(2)).join(' '), a = ang(m1), b = ang(m2), lg = m2 - m1 > 720 ? 1 : 0;
  return `M${f(pt(r1, a))}A${r1.toFixed(2)} ${r1.toFixed(2)} 0 ${lg} 1 ${f(pt(r1, b))}L${f(pt(r0, b))}A${r0.toFixed(2)} ${r0.toFixed(2)} 0 ${lg} 0 ${f(pt(r0, a))}Z`;
}
// inner and outer edge of the lane a block sits in
const laneR = (e, w) => { const h = (w - 2 - (e.of - 1) * 1.5) / e.of, r1 = RP + (w - 2) / 2 - e.ln * (h + 1.5); return [r1 - h, r1]; };
let hoverEv = null;
const RINGW = { slim: [17, 11], normal: [24, 17], bold: [30, 23] }, RP = 167, RF = 138; // plan band, focus band
const noonTop = () => SET().ringt === 'noon' ? 720 : 0;
// where on the ring is the pointer? (quarter hours)
function dialMin(el, e) { const r = el.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2; return (Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 96) * 15 + 1440 - noonTop()) % 1440; }
/* two people on one ring: yours is solid, the other person is striped, together is half and half */
const hxDefs = l => { const cs = [...new Set(l.filter(e => e.w && e.w !== 'me').map(e => e.c))]; return cs.length ? `<defs>${cs.map(c => `<pattern id="hx${c.slice(1)}" patternUnits="userSpaceOnUse" width="5.2" height="5.2" patternTransform="rotate(45)"><rect width="5.2" height="5.2" fill="#15151a"/><rect width="5.2" height="5.2" fill="${c}" opacity=".2"/><rect width="2.5" height="5.2" fill="${c}"/></pattern>`).join('')}</defs>` : ''; };
const hxFill = e => e.w && e.w !== 'me' ? `;fill:url(#hx${e.c.slice(1)})` : '';
const hxHalf = (e, r0, r1, a, b) => e.w === 'both' ? `<path class="hxh" style="--c:${e.c}" d="${sector((r0 + r1) / 2 - 1, r1 + .8, a + .6, b - .6)}"/>` : '';
const evState = (e, k, nm) => e.done ? 'past' : k !== today() ? 'future' : nm >= e.b ? 'past' : nm >= e.a ? 'now' : 'future';
// o = { blocks, foc }: the Calendar brings its own lists with two people in them
function dialSVG(k, o = {}) {
  const nm = nowMin(), isToday = k === today(), blocks = o.blocks || ringBlocks(k), [wp, wf] = RINGW[SET().ringw] || RINGW.normal;
  let s = hxDefs(blocks.concat(o.foc || []));
  for (let q = 0; q < 48; q++) {
    const h = q / 2, a = ang(h * 60), mj = h % 3 === 0, [x1, y1] = pt(mj ? 186 : h % 1 ? 191.5 : 189, a), [x2, y2] = pt(194, a);
    s += `<line class="tick ${mj ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    if (mj) { const [lx, ly] = pt(114, a); s += `<text class="hl ${h % 6 ? 'sm' : ''}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${pad(h)}</text>`; }
  }
  s += `<circle class="track" cx="200" cy="200" r="${RP}" stroke-width="${wp}"/><circle class="track" cx="200" cy="200" r="${RF}" stroke-width="${wf}"/>`;
  // the part of the day that is over is a little lighter
  if (isToday && nm > 1) s += `<path class="gone" d="${arc(RP, 0, nm)}" stroke-width="${wp}"/><path class="gone" d="${arc(RF, 0, nm)}" stroke-width="${wf}"/>`;
  blocks.forEach(e => {
    s += `<path class="ev ${evState(e, k, nm)} ${e.kind === 'task' ? 'tk' : ''} ${hoverEv === e.id ? 'hi' : ''}" data-ev="${e.id}" data-kind="${e.kind}" data-act="block-open" data-id="${e.id}" data-k="${k}" style="--c:${e.c}${hxFill(e)}" d="${sector(...laneR(e, wp), e.a, Math.max(e.b, e.a + 9))}"/>${hxHalf(e, ...laneR(e, wp), e.a, Math.max(e.b, e.a + 9))}`;
  });
  if (o.foc) o.foc.forEach(x => { const h = (wf - 2 - (x.of - 1) * 1.5) / x.of, r1 = RF + wf / 2 - 1 - x.ln * (h + 1.5); s += `<path class="fs ${x.live ? 'live' : ''} ${hoverEv === x.ev ? 'hi' : ''}" style="--c:${x.c}${hxFill(x)}" data-ev="${x.ev}" ${x.id ? `data-act="sess-open" data-id="${x.id}" data-s="${x.i}"` : `data-act="noop" data-id="${x.ev}"`} d="${sector(r1 - h, r1, x.a, Math.max(x.a + 6, x.b))}"/>`; });
  // what really happened: focus sessions on the inner band, one colour per type of work
  if (!o.foc) sessOn(k).forEach(x => {
    const ty = typeOf(x.cat);
    segsOf(x).forEach((g, i) => { const [m1, m2] = span(g, k); s += `<path class="fs ${hoverEv === 's' + x.id ? 'hi' : ''}" style="--c:${ty.c}" data-ev="s${x.id}" data-act="sess-open" data-id="${x.id}" data-s="${i}" d="${sector(RF - wf / 2 + 1, RF + wf / 2 - 1, m1, Math.max(m1 + 6, m2))}"/>`; });
  });
  if (isToday && !o.foc) liveSegs().filter(g => keyOf(g[0]) === k).forEach(g => { const [m1, m2] = span(g, k); s += `<path class="fs live" style="--c:${typeOf(T.cat).c}" d="${sector(RF - wf / 2 + 1, RF + wf / 2 - 1, m1, Math.max(m1 + 6, m2))}"/>`; });
  if (isToday) {
    const an = ang(nm), [hx1, hy1] = pt(RF - wf / 2 - 3, an), [hx2, hy2] = pt(195, an), [dx, dy] = pt(195, an);
    s += `<line class="hand" x1="${hx1.toFixed(1)}" y1="${hy1.toFixed(1)}" x2="${hx2.toFixed(1)}" y2="${hy2.toFixed(1)}"/><circle class="nowdot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="4.5"/>`;
  }
  return s;
}
// the moving parts are separate layers, so the ring itself is never repainted
const dialOrbits = (k, r = 195) => { const [x, y] = pt(r, ang(nowMin())); return `<i class="oring o1"></i><i class="oring o2"></i><i class="osat s1" data-v="-3" data-h="1"></i><i class="osat s2" data-v="6" data-h="1"></i>${k === today() ? `<i class="ohalo" data-h="${nowMin()}|${r}|${ro}" style="--x:${((x - 200) / 4).toFixed(2)};--y:${((y - 200) / 4).toFixed(2)}"></i>` : ''}`; };

/* names around the ring: each one sits next to its own block, pushed apart when it gets crowded */
let ringPx = 0;
const whoTag = e => e.w === 'you' ? ' · ' + esc(Pair.name) : e.w === 'both' ? ' · together' : '';
function ringNames(k, px = ringPx, list) {
  const nm = nowMin(), wp = (RINGW[SET().ringw] || RINGW.normal)[0], d = px || 520, gap = 39 / d, lim = .5 - 15 / d, side = [[], []];
  (list || ringBlocks(k)).forEach(e => { const a = ang(e.at), c = Math.cos(a), y = Math.sin(a) * .5; side[c >= 0 ? 0 : 1].push({ e, a, y0: y, y: clamp(y, -lim, lim) }); });
  let lines = '', html = '';
  side.forEach((l, sd) => {
    const max = Math.max(1, Math.floor(2 * lim / gap) + 1);
    l.sort((a, b) => a.y0 - b.y0);
    while (l.length > max) { const i = l.findIndex(x => evState(x.e, k, nm) === 'past'); l.splice(i < 0 ? l.length - 1 : i, 1); }
    for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + gap);
    if (l.length && l[l.length - 1].y > lim) { l[l.length - 1].y = lim; for (let i = l.length - 2; i >= 0; i--) l[i].y = Math.min(l[i].y, l[i + 1].y - gap); }
    l.forEach(({ e, a, y }) => {
      const x = Math.sqrt(Math.max(0, .525 * .525 - y * y)) + .012, s = sd ? -1 : 1, st = evState(e, k, nm), [ax, ay] = pt(197, a), [bx, by] = pt(laneR(e, wp)[1] + 1.5, a);
      lines += `<path class="lead ${st}" style="--c:${e.c}" d="M${bx.toFixed(1)} ${by.toFixed(1)}L${ax.toFixed(1)} ${ay.toFixed(1)}L${(200 + s * (x - .008) * 400).toFixed(1)} ${(200 + y * 400).toFixed(1)}"/>`;
      html += `<button class="rl ${sd ? 'l' : 'r'} ${st} ${hoverEv === e.id ? 'hi' : ''}" style="--c:${e.c};--x:${x.toFixed(4)};--y:${y.toFixed(4)}" data-k="${k}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}" title="${esc(`${e.s}–${e.e} ${e.n}`)}"><b><i${e.w ? ` class="w-${e.w}"` : ''}></i>${e.s}${whoTag(e)}${st === 'now' ? ' · now' : e.kind === 'task' ? (e.done ? ' ✓' : ' · task') : e.more ? ' · ' + esc(e.more) : ''}</b><span>${esc(e.n)}</span></button>`;
    });
  });
  return { lines, html };
}
function centerText(k, list) {
  const nm = nowMin(), blocks = list || blocksFor(k), hov = hoverEv && blocks.find(b => b.id === hoverEv);
  if (hov) return [`${hov.s} – ${hov.e}${hov.more ? ' · ' + hov.more : ''}`, hov.n];
  if (hoverEv && hoverEv[0] === 's') { const x = R(hoverEv.slice(1)); if (x && x.type === 'sess') return [`${hm(x.start)} – ${hm(endOf(x))} · ${dur(x.min)}`, typeOf(x.cat).n + (x.label ? ': ' + x.label : '')]; }
  const now = blocks.find(e => nm >= e.a && nm < e.b && !e.done), next = blocks.find(e => e.a > nm);
  if (now) return [`Now · ${dur(now.b - nm)} left${now.more ? ' · ' + now.more : ''}`, now.n];
  if (next) return [`Next · in ${dur(next.a - nm)}${next.more ? ' · ' + next.more : ''}`, next.n];
  return ['Day complete', blocks.length ? 'Nothing else planned' : 'Plan your day below'];
}
function paintCenter() {
  if (route === 'calendar') { const z = $('#clLab'); if (z) { const [x, y] = calCenter(); z.textContent = x; $('#clSub').textContent = y; } return; }
  const l = $('#dcLabel'), s = $('#dcSub'); if (!l) return;
  const [a, b] = centerText(today()); l.textContent = a; s.textContent = b;
}
function setHover(id) {
  if (hoverEv === id) return; hoverEv = id;
  $$('.h-orbit .dial [data-ev]').forEach(p => p.classList.toggle('hi', p.dataset.ev === id));
  $$('.h-orbit .rl, #planList .blk, .lrow[data-ev], .cl [data-ev]:not(path)').forEach(c => c.classList.toggle('hi', c.dataset.ev === id));
  paintCenter();
}
// time that is still free today, up to 22:00
function freeLeft() { const nm = nowMin(), end = 1320, b = blocksFor(today()).filter(e => !e.done); let n = 0; for (let m = Math.max(nm, 420); m < end; m += 5) if (!b.some(e => m >= e.a && m < e.b)) n += 5; return n; }
const HST = {
  free: k => ({ b: dur(freeLeft()), s: 'free until 22:00' }),
  left: () => { const l = 1440 - nowMin(); return { b: dur(l), s: 'left today', p: 100 - l / 14.4 }; },
  focus: k => { const m = minOn(k), g = SET().focusGoal; return { b: dur(m), s: g ? 'of ' + dur(g) + ' focus' : 'focused', p: g ? m / g * 100 : null, go: 'focus' }; },
  week: k => { let m = 0; const ws = weekStart(k); for (let i = 0; i < 7; i++) m += minOn(addDays(ws, i)); return { b: dur(m), s: 'focus this week', go: 'focus' }; },
  streak: () => ({ b: plural(checkStreak(), 'day'), s: 'journal streak', go: 'journal' }),
  water: k => { const g = SET().waterGoal, w = DAY(k).water || 0; return { b: num(w) + ' ml', s: 'tap to add 250', p: g ? w / g * 100 : null, act: 'data-act="water" data-d="250"' }; },
  sleep: k => { const h = DAY(k).sleepH; return { b: h ? dec(h, 1) + ' h' : '—', s: 'slept', p: h ? h / SET().sleepGoal * 100 : null, go: 'body' }; },
  goal: () => { const g = activeGoals()[0]; return g ? { b: goalP(g) + '%', s: g.n, p: goalP(g), go: 'goals' } : { b: '—', s: 'no goal yet', go: 'goals' }; },
};
const HSTN = { free: 'Free time', left: 'Day left', habits: 'Habits', streak: 'Journal streak', focus: 'Focus today', week: 'Focus this week', water: 'Water', sleep: 'Sleep', goal: 'Nearest goal' };
function handStrip(k) {
  const st = SET(), d = DAY(k), out = [];
  if (st.hcheck) out.push(`<div class="hs hs-mood"><small>${d.mood != null ? 'Feeling ' + MOODS[d.mood].toLowerCase() : 'How are you?'}</small><div class="mm">${[0, 1, 2, 3, 4].map(i => `<button class="${d.mood === i ? 'on' : ''}" data-act="mood" data-k="${k}" data-v="${i}" title="${MOODS[i]}" aria-label="Mood: ${MOODS[i]}">${moon(MOON_F[i], 24)}</button>`).join('')}</div></div>
    <div class="hs hs-en"><small>${d.energy ? 'Energy: ' + ENERGY[d.energy - 1].toLowerCase() : 'Energy'}</small><div class="ee">${[1, 2, 3, 4, 5].map(i => `<button class="${d.energy >= i ? 'lit' : ''}" style="--h:${30 + i * 14}%" data-act="day-scale" data-k="${k}" data-f="energy" data-v="${i}" title="${ENERGY[i - 1]}" aria-label="Energy: ${ENERGY[i - 1]}"></button>`).join('')}</div></div>`);
  st.hstats.forEach(id => {
    if (id === 'habits') { const hs = habits(); if (!hs.length) return; const n = hs.filter(h => h.days && h.days[k]).length; out.push(`<div class="hs hs-hab"><small ${isVis('habits') ? 'data-act="go" data-v="habits" class="lk"' : ''}>Habits ${n} of ${hs.length}</small><div class="hh">${hs.slice(0, 7).map(h => `<button class="${h.days && h.days[k] ? 'on' : ''}" data-act="habit-day" data-id="${h.id}" data-k="${k}" data-tip="${esc(h.n)}" aria-label="${esc(h.n)}">${esc(h.n[0] || '·')}</button>`).join('')}</div></div>`); return; }
    const f = HST[id]; if (!f) return; const x = f(k);
    out.push(`<button class="hs" ${x.act || (x.go && isVis(x.go) ? `data-act="go" data-v="${x.go}"` : 'data-act="noop"')}><b>${esc(x.b)}</b><small>${esc(tr(x.s))}</small>${x.p != null ? `<i style="width:${clamp(x.p, 0, 100).toFixed(1)}%"></i>` : ''}</button>`);
  });
  return out.length ? `<div class="hst">${out.join('')}</div>` : '';
}
// what the bands and colours mean
function ringLegend(k, extra = '') {
  const by = {}; sessOn(k).forEach(x => { by[x.cat] = (by[x.cat] || 0) + x.min; });
  return `<div class="legend"><span><i class="lg-plan"></i>Outer: plan</span><span><i class="lg-tk"></i>Timed task</span><span class="lg-in">Inner: focus</span>${Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 5).map(c => `<span><i style="background:${typeOf(c).c}"></i>${esc(typeOf(c).n)} ${dur(by[c])}</span>`).join('')}${extra}</div>`;
}
function orbitCard() {
  const k = today(), n = new Date(), blocks = blocksFor(k), nm = nowMin(), st = SET(); ro = noonTop();
  const left = blocks.filter(e => e.b > nm && !e.done).length, [lab, sub] = centerText(k), focusMin = minOn(k), list = st.ringl === 'list', names = st.ringl === 'around' ? ringNames(k) : { lines: '', html: '' };
  const last = addDays(k, -7), copy = !blocks.length && planFor(last).some(p => p.date === last && p.rep === 'once');
  const big = st.ringc === 'left' ? dur(1440 - nm) : st.ringc === 'focus' ? dur(focusMin) : `${pad(n.getHours())}:${pad(n.getMinutes())}`;
  const html = `<section class="card h-orbit">
    <div class="ch"><h2>Your day</h2><span class="meta">${left ? plural(left, 'block') + ' left' : 'nothing left'} · ${dur(focusMin)} focused</span><button class="ic pdb" data-act="plan-day" title="Fits your open tasks into your free time. You decide what stays.">Plan my day</button></div>
    <div class="orbit-body ${list ? 'wl' : ''} ${st.ringl === 'off' ? 'nl' : ''}"><div class="rw" id="ringBox">
      <div class="dial-wrap" data-ring="${k}" data-drop="task-dial">${dialOrbits(k)}<svg class="dial" id="dial" viewBox="0 0 400 400">${dialSVG(k)}${names.lines}</svg>
        <div class="dial-center"><div class="dc-time ${st.ringc === 'clock' ? '' : 'w'}" id="dcTime">${big}</div>${st.ringc === 'left' ? '<small class="dc-u">left today</small>' : st.ringc === 'focus' ? '<small class="dc-u">focused</small>' : ''}<div class="dc-label" id="dcLabel">${esc(lab)}</div><div class="dc-sub" id="dcSub">${esc(sub)}</div>${active() && !T.brk ? `<div class="dc-live" style="--c:${typeOf(T.cat).c}"><i></i>${esc(typeOf(T.cat).n)} ${dur(elapsed() / 60000)}</div>` : ''}</div>
      </div>${names.html}</div>
      ${list ? `<div class="plan-list" id="planList" data-scroll="plan">${blocks.map(e => `<button class="blk ${evState(e, k, nm).replace('future', '')} ${e.kind === 'task' ? 'tk' : ''}" style="--c:${e.c}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}"><b>${e.s}–${e.e}${e.rep && e.rep !== 'once' ? ' <i title="Repeats">↻</i>' : ''}${e.kind === 'task' ? ` <i>${e.done ? '✓ task' : 'task'}</i>` : ''}</b><span>${esc(e.n)}</span></button>`).join('') || empty('No plan yet.')}</div>` : ''}
    </div>
    ${ringLegend(k, copy ? '<button class="link" data-act="plan-copy">Copy the plan from last week</button>' : '')}
    ${handStrip(k)}
    <form class="adder" data-form="plan-add"><input id="inPlan" placeholder="Add a block… e.g. 14:00–15:30 Gym · add “daily” to repeat" autocomplete="off"><button class="plus" aria-label="Add block">+</button><button type="button" class="ic tch" data-act="plan-new" data-k="${k}">Pick a time</button><button type="button" class="ic tt-btn" data-act="tt-open" title="Your classes. Import them from a file."><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/></svg><span>Timetable</span></button></form>
  </section>`;
  ro = 0; return html;
}
/* ---------- deadlines ---------- */
const openDl = () => all('dl').filter(d => !d.done).sort((a, b) => a.d.localeCompare(b.d));
function dlRow(d) {
  const x = diffDays(d.d), pd = parseKey(d.d);
  const cls = x < 0 ? 'past' : x === 0 ? 'today' : x <= 3 ? 'soon' : '';
  const big = x === 0 ? 'TODAY' : String(Math.abs(x)), small = x === 0 ? '' : x < 0 ? (Math.abs(x) === 1 ? 'day late' : 'days late') : (x === 1 ? 'day' : 'days');
  const c0 = keyOf(d.created || Date.now()), span = Math.max(1, diffDays(d.d, c0)), gone = clamp(diffDays(today(), c0) / span, 0, 1);
  return `<div class="row dl ${cls}" data-act="dl-open" data-id="${d.id}">
    <div class="cd"><b>${big}</b><small>${small}</small></div>
    <span class="t">${esc(d.n)}<small>${d.hrs ? `${dur(exDone(d))} of ${dur(d.hrs * 60)}` : `${mk(DAYS[pd.getDay()])}, ${dayMon(pd.getDate(), pd.getMonth())}`}</small><i class="tbar"><i style="width:${gone * 100}%"></i></i></span>
    <button class="chk" data-act="dl-done" data-id="${d.id}" title="Mark as done" aria-label="Mark as done"></button>
  </div>`;
}
const dlShort = k => { const x = parseKey(k); return dayMon(x.getDate(), x.getMonth()); };
function deadlinesCard() {
  const L2 = openDl(), wk = addDays(today(), 7);
  const soon = L2.filter(d => d.d <= wk), later2 = L2.filter(d => d.d > wk);
  const body = (soon.length ? `<div class="gl">This week</div>${soon.map(dlRow).join('')}` : '') + (later2.length ? `<div class="gl">Later</div>${later2.map(dlRow).join('')}` : '') || empty('No deadlines. Add one below.');
  return `<section class="card h-dl">
    <div class="ch"><h2>Deadlines</h2><span class="meta">${soon.length} this week</span></div>
    <div class="list" data-scroll="dl">${body}</div>
    <form class="adder" data-form="dl-add"><input id="inDl" placeholder="What is due?" autocomplete="off"><label class="dlp" title="Due date"><span id="inDlTxt">${dlShort(L.dlDate || addDays(today(), 7))}</span><input id="inDlDate" type="date" aria-label="Due date" value="${L.dlDate || addDays(today(), 7)}" data-ch="dl-date"></label><button class="plus" aria-label="Add deadline">+</button></form>
  </section>`;
}
CHANGE['dl-date'] = el => { L.dlDate = el.value; saveL(); const t = $('#inDlTxt'); if (t && el.value) t.textContent = dlShort(el.value); return false; };
FORM['dl-add'] = f => {
  const n = f.querySelector('#inDl').value.trim(), d = f.querySelector('#inDlDate').value;
  if (!n) { toast('Name the deadline first'); return false; }
  if (!d) { toast('Pick a date'); return false; }
  add('dl', { n, d, notes: '', done: false, doneAt: 0 });
  L.dlDate = ''; saveL();
};
ACT['dl-open'] = el => openDrawer('dl', el.dataset.id);
ACT['dl-done'] = el => {
  const d = R(el.dataset.id); if (!d) return false;
  const before = { ...d };
  upd(d.id, { done: !d.done, doneAt: d.done ? 0 : Date.now() });
  if (!d.done) toast(`“${mk(d.n)}” done`, () => { restore(before); render(false); });
};
ACT['dl-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Deadline deleted', () => { restore(r); render(false); }); return false; };
INPUT['dl-name'] = el => later('dn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
INPUT['dl-notes'] = el => later('dnn' + el.dataset.id, () => upd(el.dataset.id, { notes: el.value }));
CHANGE['dl-d'] = el => { if (el.value) upd(el.dataset.id, { d: el.value }); };
ACT['dl-prep'] = el => {
  const d = R(el.dataset.id); if (!d) return false;
  add('task', { title: 'Prepare: ' + d.n, notes: '', pri: 1, due: today(), s: '', e: '', tag: '', subs: [], done: false, doneAt: 0 });
  toast('Prep task added for today');
};
DRAWERS.dl = id => {
  const d = R(id); if (!d) return null;
  const x = diffDays(d.d);
  return drHead('Deadline', d.done ? `Done ${fmtDate(keyOf(d.doneAt))}` : x < 0 ? `${plural(-x, 'day')} late` : x === 0 ? 'Due today' : `In ${plural(x, 'day')}`) + `
  <label class="fl">What<input id="dDl" data-in="dl-name" data-id="${d.id}" value="${esc(d.n)}" autocomplete="off"></label>
  <label class="fl">Due date<input type="date" data-ch="dl-d" data-id="${d.id}" value="${d.d}"></label>
  ${examSec(d)}
  <label class="fl">Notes<textarea data-in="dl-notes" data-id="${d.id}" rows="3" placeholder="Requirements, links, room…">${esc(d.notes || '')}</textarea></label>
  <div class="dr-foot">
    <button class="btn primary" data-act="dl-done" data-id="${d.id}">${d.done ? 'Reopen' : 'Mark as done'}</button>
    ${d.done || d.sid ? '' : `<button class="btn" data-act="dl-prep" data-id="${d.id}">Add a prep task today</button>`}
    <button class="btn danger" data-act="dl-del" data-id="${d.id}">Delete</button>
  </div>`;
};

/* ---------- header tiles ---------- */
function summaryTiles() {
  const k = today(), nm = nowMin(), blocks = blocksFor(k);
  const now = blocks.find(e => nm >= e.a && nm < e.b && !e.done), next = blocks.find(e => e.a > nm);
  const soon = openDl().filter(d => diffDays(d.d) <= 3).length;
  const open = tasksDueToday().length;
  const cut = s => s.length > 24 ? s.slice(0, 23) + '…' : s;
  const hs = habits(), all4 = {
    habits: () => ({ go: 'habits', l: 'Habits today', b: `${hs.filter(h => h.days && h.days[k]).length} of ${hs.length}` }),
    water: () => ({ go: 'body', l: 'Water', b: num(DAY(k).water || 0) + ' ml' }),
    money: () => ({ go: 'money', l: 'Balance', b: dec(balance(), 0) + ' ' + cur() }),
    streak: () => ({ go: 'journal', l: 'Journal streak', b: plural(checkStreak(), 'day') }),
    live: () => ({ go: 'focus', l: 'Working on', b: cut(T.label || typeOf(T.cat).n) }),
  }, base = [
    { go: 'tasks', l: 'Tasks today', b: String(open), hot: tasksDueToday().some(isLate) },
    { go: 'focus', l: 'Focus today', b: dur(sessOn(k).reduce((a, x) => a + x.min, 0)) },
    { go: 'today', l: now ? 'Happening now' : 'Next up', b: now ? cut(now.n) : next ? `${next.s} · ${cut(next.n)}` : 'Day is clear' },
    { go: 'today', l: 'Due in 3 days', b: String(soon), hot: soon > 0 },
  ], ids = ['tasks', 'focus', 'next', 'due'];
  const on = SET().tiles, out = on.map(t => ids.includes(t) ? base[ids.indexOf(t)] : all4[t] ? all4[t]() : null).filter(Boolean);
  // Today already shows these on the page itself, so the header does not repeat them
  if (route === 'today') { const x = nextExam(), rest = on.filter(t => ['water', 'money', 'streak'].includes(t)).map(t => all4[t]()); if (x) rest.unshift({ act: 'dl-tile', go: x.id, l: 'Next exam', b: `${cut(mk(x.n))} · ${plural(diffDays(x.d), 'day')}` }); return rest; }
  if (T.run && !T.brk) out.unshift(all4.live());
  return out;
}

/* ---------- home ---------- */
VIEWS.today = {
  html() {
    const h = SET().home, r = (h.includes('dl') ? deadlinesCard() : '') + (h.includes('focus') ? focusCard() : '');
    return `<div class="home ${h.includes('tasks') ? '' : 'no-t'} ${r ? '' : 'no-r'} ${h.includes('dl') && h.includes('focus') ? '' : 'one-r'}">
      ${h.includes('tasks') ? tasksCard() : ''}
      ${orbitCard()}
      ${r ? `<div class="col-right">${r}</div>` : ''}
    </div>`;
  },
  mount(v) {
    const box = $('.h-orbit', v); if (!box) return;
    if (!box._on) {
      box._on = 1;
      box.addEventListener('pointerover', e => { const t = e.target.closest('[data-ev]'); setHover(t ? t.dataset.ev : null); });
      box.addEventListener('pointerleave', () => setHover(null));
    }
    // names are spaced by the real size of the ring, so place them again once when it changes
    const px = Math.round($('.dial-wrap', box).offsetWidth);
    if (px && Math.abs(px - ringPx) > 6) { ringPx = px; if (SET().ringl === 'around') { patch(v, VIEWS.today.html()); } }
  }
};