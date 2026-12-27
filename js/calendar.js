'use strict';
/* ==========================================================================
   CALENDAR — your time and the time of someone close in one picture.
   Circle: one day, you outside, the other person inside, together across both.
   Week circle: seven rings, one for every day. Week: hours. Month: the overview.
   ========================================================================== */
const CV = [['circle', 'Day'], ['rings', 'Week circle'], ['week', 'Week'], ['month', 'Month']], TOGC = '#e6d68f';
let calK = '', calDrag = null, calHov = '', calPx = 0;
const cDay = () => calK || today(), cView = () => CV.some(v => v[0] === L.cv) ? L.cv : 'circle', cWho = () => Pair.on && (L.cw === 'me' || L.cw === 'you') ? L.cw : 'both';
function cGo(k, view) {
  const o = cDay(), d = k > o ? 1 : -1; calK = k === today() ? '' : k; calHov = ''; if (view) { L.cv = view; saveL(); } render(false); if (k === o && !view || SET().motion !== 'full' || route !== 'calendar') return false;
  const e = $('.cl-b', panes.calendar.e); if (e) e.animate(view ? [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }] : cView() === 'circle' || cView() === 'rings' ? [{ opacity: .25, transform: `rotate(${d * 10}deg)` }, { opacity: 1, transform: 'none' }] : [{ opacity: .2, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); return false;
}
function cStep(d) { const v = cView(), k = cDay(); if (v === 'month') { const x = parseKey(k), m = new Date(x.getFullYear(), x.getMonth() + d, 1, 12); return cGo(dkey(new Date(m.getFullYear(), m.getMonth(), Math.min(x.getDate(), daysInMonth(m.getFullYear(), m.getMonth())), 12))); } return cGo(addDays(k, d * (v === 'circle' ? 1 : 7))); }
ACT['c-day'] = el => +el.dataset.v ? cStep(+el.dataset.v) : cGo(today());
ACT['c-view'] = el => cGo(cDay(), el.dataset.v);
ACT['c-who'] = el => { L.cw = el.dataset.v; saveL(); };
ACT['c-pick'] = el => cGo(el.dataset.k, 'circle');
ACT['c-sel'] = el => cGo(el.dataset.k);
CHANGE['c-date'] = el => { if (/^\d{4}-\d\d-\d\d$/.test(el.value)) cGo(el.value); return false; };
ACT['c-ev'] = el => { const { id, k, kind } = el.dataset; return kind === 'tog' ? openDrawer('tog', id, k) : ACT['block-open'](el); };

/* ---------- both people on one day ---------- */
function calBlocks(k, who = cWho()) {
  const mine = ownBlocks(k).map(b => ({ ...b, w: b.tog && Pair.on ? 'both' : 'me', c: b.tog && Pair.on ? TOGC : myCol() })), l = mine.concat(Pair.on ? pairBlocks(k) : []);
  return l.filter(b => who === 'both' || b.w === 'both' || b.w === who).sort((a, b) => a.a - b.a || b.b - a.b);
}
// hours in which nobody has anything, between 8:00 and 23:00
function freeSpans(k, min = 45) { const l = calBlocks(k, 'both'), out = []; let a = k === today() ? Math.max(480, Math.ceil(nowMin() / 15) * 15) : 480; [...l].sort((x, y) => x.a - y.a).forEach(b => { if (b.a - a >= min) out.push([a, Math.min(b.a, 1380)]); a = Math.max(a, b.b); }); if (1380 - a >= min) out.push([a, 1380]); return k < today() ? [] : out.filter(s => s[1] - s[0] >= min); }
const cAttr = (b, k) => `data-act="c-ev" data-id="${esc(b.id)}" data-k="${k}" data-kind="${b.kind}" data-cv="${esc(b.id + "|" + k)}" data-tip="${esc(`${b.s}–${b.e} ${b.n}`)}" style="--c:${b.c}"`;
const whoN = w => w === 'both' ? tr('together') : w === 'you' ? Pair.name : tr('you');
// people who are busy twice at the same time get thinner lanes
function calLanes(l) { ['me', 'you', 'both'].forEach(w => { let ends = [], g = [], end = -1; const close = () => { g.forEach(x => { x.of = ends.length; }); g = []; ends = []; }; l.filter(b => b.w === w).forEach(b => { if (b.a >= end) close(); let i = ends.findIndex(e => e <= b.a); if (i < 0) i = ends.length < 3 ? ends.length : 0; ends[i] = b.b; b.ln = i; g.push(b); end = Math.max(end, b.b); }); close(); }); return l; }

/* ---------- one day as a circle ---------- */
const CB = { me: [167, 191], you: [139, 163], both: [139, 191] };
function calBand(b) { const solo = cWho() !== 'both' || !Pair.on, [r0, r1] = solo ? [145, 191] : CB[b.w], h = (r1 - r0) / b.of; return [r1 - (b.ln + 1) * h + (b.ln < b.of - 1 ? 1 : 0), r1 - b.ln * h]; }
function calCircle(k) {
  ro = noonTop(); const l = calLanes(calBlocks(k)), nm = nowMin(), isT = k === today(), duo = cWho() === 'both' && Pair.on, free = freeSpans(k); let s = '';
  for (let q = 0; q < 48; q++) { const h = q / 2, a = ang(h * 60), mj = h % 3 === 0, [x1, y1] = pt(mj ? 112 : 115, a), [x2, y2] = pt(118, a); s += `<line class="tick ${mj ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; if (mj) { const [x, y] = pt(101, a); s += `<text class="hl ${h % 6 ? 'sm' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${pad(h)}</text>`; } }
  s += duo ? `<circle class="cbd" style="--c:${myCol()}" cx="200" cy="200" r="179" stroke-width="24"/><circle class="cbd" style="--c:${Pair.col}" cx="200" cy="200" r="151" stroke-width="24"/>` : `<circle class="cbd" style="--c:${cWho() === 'you' ? Pair.col : myCol()}" cx="200" cy="200" r="168" stroke-width="46"/>`;
  free.forEach(([a, b]) => { s += `<path class="cfree" d="${arc(128, a + 4, b - 4)}" data-tip="${esc(`${tr('Free')} ${fromMin(a)}–${fromMin(b)}`)}"/>`; });
  l.forEach(b => { s += `<path class="cev w-${b.w} ${isT && nm >= b.a && nm < b.b ? 'now' : ''} ${calHov === b.id + '|' + k ? 'hi' : ''}" ${cAttr(b, k)} d="${sector(...calBand(b), b.a, Math.max(b.b, b.a + 9))}"/>`; });
  // real focus: a fine bright line at the edge of each person
  if (cWho() !== 'you') sessOn(k).forEach(x => segsOf(x).forEach(g => { const [a, b] = span(g, k); s += `<path class="cfoc" style="--c:${typeOf(x.cat).c}" d="${arc(195.5, a, Math.max(b, a + 4))}"/>`; }));
  if (cWho() !== 'me' && Pair.p) (Pair.p.foc[k] || []).forEach(([a, b, , c]) => { s += `<path class="cfoc" style="--c:${c || Pair.col}" d="${arc(duo ? 135 : 195.5, a, Math.max(b, a + 4))}"/>`; });
  if (isT) { const a = ang(nm), [x1, y1] = pt(120, a), [x2, y2] = pt(196, a); s += `<line class="hand" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><circle class="nowdot" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.5"/>`; }
  s += '<path class="dgh" id="cGhost"/>';
  // names around the circle, pushed apart when it gets crowded
  const d = calPx || 520, gap = 40 / d, lim = .5 - 14 / d, side = [[], []]; let lines = '', names = '';
  l.forEach(b => { const a = ang((b.a + Math.min(b.b, 1440)) / 2), y = Math.sin(a) * .5; side[Math.cos(a) >= 0 ? 0 : 1].push({ b, a, y0: y, y: clamp(y, -lim, lim) }); });
  side.forEach((q, sd) => {
    const max = Math.max(1, Math.floor(2 * lim / gap) + 1); q.sort((x, y) => x.y0 - y.y0); while (q.length > max) q.pop();
    for (let i = 1; i < q.length; i++) q[i].y = Math.max(q[i].y, q[i - 1].y + gap); if (q.length && q[q.length - 1].y > lim) { q[q.length - 1].y = lim; for (let i = q.length - 2; i >= 0; i--) q[i].y = Math.min(q[i].y, q[i + 1].y - gap); }
    q.forEach(({ b, a, y }) => { const x = Math.sqrt(Math.max(0, .525 * .525 - y * y)) + .012, z = sd ? -1 : 1, [ax, ay] = pt(199, a), [bx, by] = pt(calBand(b)[1] + 1, a);
      lines += `<path class="clead" style="--c:${b.c}" d="M${bx.toFixed(1)} ${by.toFixed(1)}L${ax.toFixed(1)} ${ay.toFixed(1)}L${(200 + z * (x - .008) * 400).toFixed(1)} ${(200 + y * 400).toFixed(1)}"/>`;
      names += `<button class="rl ${sd ? 'l' : 'r'} ${calHov === b.id + '|' + k ? 'hi' : ''}" ${cAttr(b, k).replace('style="', `style="--x:${x.toFixed(4)};--y:${y.toFixed(4)};`)}><b><i></i>${b.s}–${b.e}</b><span>${esc(b.n)}</span></button>`; });
  });
  ro = 0; const dt = parseKey(k), [t1, t2] = calMid(k, l, free);
  return `<div class="cl-b rw"><div class="dial-wrap" data-cring="${k}"><i class="oring o1"></i><svg class="dial" viewBox="0 0 400 400">${s}${lines}</svg><div class="dial-center"><div class="dc-time ${isT ? '' : 'w'}">${isT ? `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}` : `${DAY3[dt.getDay()]} ${dt.getDate()}`}</div><div class="dc-label" id="cLab">${t1}</div><div class="dc-sub" id="cSub">${t2}</div></div></div>${names}</div><div class="cl-a">${l.map(b => `<button class="${isT && b.b <= nm ? 'past' : ''}" ${cAttr(b, k)}><b>${b.s}<small>${b.e}</small></b><span>${esc(b.n)}<small>${esc(whoN(b.w))}</small></span></button>`).join('') || '<p class="hint">Nothing here yet. Hold a finger on the ring and pull to draw a block.</p>'}</div>`;
}
function calMid(k, l, free) {
  const sum = free.reduce((a, s) => a + s[1] - s[0], 0), tg = l.find(b => b.w === 'both' && (k > today() || b.b > nowMin()));
  if (k < today()) return [Pair.on ? 'That day' : 'Your day', l.length ? plural(l.length, 'block') : 'Nothing planned']; if (tg) return [`${tg.s} ${tr('together')}`, esc(tg.n)];
  return [Pair.on ? 'Free together' : 'Free', sum ? dur(sum) : 'no time left'];
}
function calHover(v) {
  if (v === calHov) return; calHov = v; $$('#view [data-cv]').forEach(e => e.classList.toggle('hi', !!v && e.dataset.cv === v)); const a = $('#cLab'), b = $('#cSub'); if (!a) return;
  if (!v) { const k = cView() === 'circle' ? cDay() : '', x = k ? calMid(k, calBlocks(k), freeSpans(k)) : ringsMid(); a.innerHTML = x[0]; b.innerHTML = x[1]; return; }
  const i = v.lastIndexOf('|'), k = v.slice(i + 1), e = calBlocks(k).find(x => x.id === v.slice(0, i)); if (e) { a.innerHTML = `${e.s}–${e.e} · ${esc(whoN(e.w))}`; b.innerHTML = esc(e.n); }
}

/* ---------- seven rings, one for every day of the week ---------- */
const ringsMid = () => { const ws = weekStart(cDay()); let f = 0; for (let i = 0; i < 7; i++) f += freeSpans(addDays(ws, i)).reduce((a, s) => a + s[1] - s[0], 0); return [Pair.on ? 'Free together' : 'Free', f ? dur(f) : '—']; };
function calRings(k) {
  ro = 0; const ws = weekStart(k), t = today(), nm = nowMin(), duo = cWho() === 'both' && Pair.on; let s = '';
  for (let h = 0; h < 24; h += 3) { const a = ang(h * 60), [x, y] = pt(197, a), [x1, y1] = pt(66, a), [x2, y2] = pt(189, a); s += `<line class="cspoke" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><text class="hl sm" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${pad(h)}</text>`; }
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), r1 = 188 - i * 17.6, r0 = r1 - 15.6, c = (r0 + r1) / 2; s += `<circle class="cwr ${d === t ? 'td' : ''} ${d === k ? 'sel' : ''}" cx="200" cy="200" r="${c.toFixed(1)}" stroke-width="15.6" data-act="c-pick" data-k="${d}" data-tip="${esc(fmtDate(d))}"/>`;
    calLanes(calBlocks(d)).forEach(b => { const [a, z] = !duo || b.w === 'both' ? [r0, r1] : b.w === 'me' ? [c - .8, r1] : [r0, c + .8]; s += `<path class="cev w-${b.w} ${calHov === b.id + '|' + d ? 'hi' : ''}" ${cAttr(b, d)} d="${sector(a, z, b.a, Math.max(b.b, b.a + 14))}"/>`; });
    const [lx, ly] = pt(c, ang(0)); s += `<g class="cwl ${d === t ? 'td' : ''}"><rect x="${(lx - 17).toFixed(1)}" y="${(ly - 7.6).toFixed(1)}" width="34" height="15.2" rx="7.6"/><text x="${lx.toFixed(1)}" y="${(ly + .6).toFixed(1)}">${DS[parseKey(d).getDay()]} ${parseKey(d).getDate()}</text></g>`;
    if (d === t) { const [hx, hy] = pt(r0 - 1, ang(nm)), [gx, gy] = pt(r1 + 1, ang(nm)); s += `<line class="hand" x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${gy.toFixed(1)}"/>`; }
  }
  const [a, b] = ringsMid(); return `<div class="cl-b rw rgs"><div class="dial-wrap"><svg class="dial" viewBox="0 0 400 400">${s}</svg><div class="dial-center"><div class="dc-label" id="cLab">${a}</div><div class="dc-sub" id="cSub">${b}</div></div></div></div>`;
}

/* ---------- the week in hours ---------- */
const calLo = ks => { let lo = 7; ks.forEach(d => calBlocks(d).forEach(b => { lo = Math.min(lo, Math.floor(b.a / 60)); })); return lo; };
function calWeek(k) {
  const ws = weekStart(k), ks = [...Array(7)].map((_, i) => addDays(ws, i)), lo = calLo(ks), W = 1440 - lo * 60, y = m => ((m - lo * 60) / W * 100).toFixed(3), t = today(), nm = nowMin(), duo = cWho() === 'both' && Pair.on;
  return `<div class="cl-b cw" data-scroll="cweek"><div class="cw-i"><div class="cw-h"><span></span>${ks.map(d => `<button class="${d === t ? 'td' : ''} ${d === k ? 'on' : ''}" data-act="c-pick" data-k="${d}"><small>${DAY3[parseKey(d).getDay()]}</small><b>${parseKey(d).getDate()}</b></button>`).join('')}</div>
    <div class="cw-g" data-lo="${lo}"><div class="cw-t">${[...Array(24 - lo)].map((_, i) => `<span style="top:${y((lo + i) * 60)}%">${i ? pad(lo + i) : ''}</span>`).join('')}</div>${ks.map(d => `<div class="cw-d ${d === t ? 'td' : ''} ${d === k ? 'on' : ''}" data-cday="${d}" style="--n:${24 - lo}">${freeSpans(d, 60).map(([a, b]) => `<i class="cw-f" style="top:${y(a)}%;height:${(b - a) / W * 100}%"></i>`).join('')}${calLanes(calBlocks(d)).map(b => { const w = duo && b.w !== 'both' ? 50 : 100, x0 = duo && b.w === 'you' ? 50 : 0, lw = w / b.of, h = Math.max(b.b - b.a, 18); return `<button class="cwe w-${b.w} ${h < 80 ? 'sm' : ''} ${calHov === b.id + '|' + d ? 'hi' : ''}" ${cAttr(b, d).replace('style="', `style="top:${y(b.a)}%;height:${(h / W * 100).toFixed(3)}%;left:${x0 + b.ln * lw}%;width:${lw}%;`)}><b>${esc(b.n)}</b><small>${b.s}</small></button>`; }).join('')}${d === t && nm > lo * 60 ? `<u style="top:${y(nm)}%"></u>` : ''}</div>`).join('')}</div></div></div>`;
}
/* ---------- the month ---------- */
function calMonth(k) {
  const m = monthKey(k), [y, mo] = m.split('-').map(Number), s0 = weekStart(m + '-01'), rows = Math.ceil((diffDays(m + '-01', s0) + daysInMonth(y, mo - 1)) / 7), t = today(); let h = '';
  for (let i = 0; i < rows * 7; i++) {
    const d = addDays(s0, i), l = calBlocks(d), sum = w => Math.min(100, l.filter(b => b.w === w).reduce((a, b) => a + b.b - b.a, 0) / 6), tg = l.filter(b => b.w === 'both'), dl = all('dl').filter(x => x.d === d && !x.done);
    h += `<button class="cmd ${monthKey(d) === m ? '' : 'out'} ${d === t ? 'td' : ''} ${d === k ? 'on' : ''}" data-act="c-pick" data-k="${d}" aria-label="${fmtDate(d)}"><b>${+d.slice(8)}</b><span class="cmb">${cWho() !== 'you' ? `<i style="width:${sum('me')}%;--c:${myCol()}"></i>` : ''}${Pair.on && cWho() !== 'me' ? `<i style="width:${sum('you')}%;--c:${Pair.col}"></i>` : ''}</span>${tg.slice(0, 2).map(b => `<em style="--c:${TOGC}">${esc(b.n)}</em>`).join('')}${dl.slice(0, tg.length ? 1 : 2).map(x => `<em class="dl">${esc(x.n)}</em>`).join('')}</button>`;
  }
  return `<div class="cl-b cm"><div class="cm-h">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div><div class="cm-g" style="--r:${rows}">${h}</div></div>`;
}

/* ---------- the two of you, on the right ---------- */
function calPeople() {
  const k = today(), nm = nowMin(), one = (w, n, c, live) => {
    const l = calBlocks(k, w).filter(b => b.w === w || b.w === 'both'), now = l.find(b => nm >= b.a && nm < b.b), nx = l.find(b => b.a > nm), sub = live ? `focusing for ${dur((Date.now() - live.since) / 60000)}` : now ? `until ${now.e}` : nx ? `next ${nx.s} ${mk(nx.n)}` : 'nothing more today';
    return `<div class="cp ${live ? 'live' : ''}" style="--c:${c}"><span class="cp-a">${esc((n || '?').trim()[0].toUpperCase())}</span><div><b>${esc(n)}</b><strong>${live ? esc(live.type || tr('Focus')) : now ? esc(now.n) : 'Free now'}</strong><small>${sub}</small></div></div>`;
  };
  const me = SET().name || tr('You'), p = Pair.p, lv = active() && T.run && !T.brk ? { since: (T.segs[0] || [T.seg])[0], type: typeOf(T.cat).n } : null, old = p && p.live && Date.now() - p.live.since > 144e5;
  return `<div class="cps">${one('me', me, myCol(), lv)}${p ? one('you', Pair.raw, Pair.col, old ? null : p.live) : Pair.on ? `<p class="hint">Connected. ${esc(Pair.name)} has not opened the app since then.</p>` : ''}</div>`;
}
const togRow = (b, k) => { const mine = !!R(b.id), r = mine ? theirResp(b.id, k) : respOf(b.id, k), at = `data-act="pair-resp" data-id="${esc(b.id)}" data-k="${k}" data-n="${esc(unmk(b.n))}"`; return `<div class="ctg"><button class="ctg-t" ${cAttr(b, k)}><small>${relDay(k)} · ${b.s}–${b.e}</small><b>${esc(b.n)}</b>${mine ? `<small>${togNote(b.id, k)}</small>` : ''}</button>${mine ? '' : `<div class="ctg-b"><button class="tg ${r === 'yes' ? 'on' : ''}" ${at} data-v="yes">I am in</button><button class="tg ${r === 'no' ? 'on' : ''}" ${at} data-v="no">Cannot</button></div>`}</div>`; };
ACT['c-plan'] = el => { const a = +el.dataset.a, b = Math.min(+el.dataset.b, a + 120); planNew(el.dataset.k, a, b, Pair.on ? { tog: 1 } : {}); return false; };
function calSide(k) {
  const t = today(), from = k > t ? k : t, tog = [], fr = []; for (let i = 0; i < 21 && tog.length < 5; i++) { const d = addDays(t, i); calBlocks(d, 'both').forEach(b => { if (b.w === 'both' && (i || b.b > nowMin())) tog.push([b, d]); }); }
  for (let i = 0; i < 8 && fr.length < 5; i++) { const d = addDays(from, i), l = freeSpans(d, 90).sort((a, b) => (b[1] > 1020) - (a[1] > 1020) || (b[1] - b[0]) - (a[1] - a[0]))[0]; if (l) fr.push([d, l]); }
  return `<section class="card cl-s"><div class="ch"><h2>${Pair.on ? 'You two' : 'You'}</h2>${Pair.on ? '<div class="daynav"><button class="ic" data-act="pair-wave" title="Send a small hello">Say hi</button><button class="ic" data-act="pair-open">Sharing</button></div>' : ''}</div>${calPeople()}
    <div class="list" data-scroll="cal-s">${Pair.on ? '' : `<div class="cinv"><div class="cinv-r"><i></i><i></i></div><b>Better with two</b><p>Connect with someone close. You see each other’s plans and focus here, find free time together and plan things for both of you.</p><button class="btn primary" data-act="pair-open">Connect someone</button></div>`}
      ${Pair.on ? `<h4>Together</h4>${tog.map(x => togRow(...x)).join('') || '<p class="hint">Nothing planned together yet. Pick a free time below.</p>'}` : ''}
      <h4>${Pair.on ? 'Both of you are free' : 'You are free'}</h4>${fr.map(([d, [a, b]]) => `<button class="cfr" data-act="c-plan" data-k="${d}" data-a="${b > 1080 && a < 1080 ? 1080 : a}" data-b="${b}"><span><b>${relDay(d)}</b><small>${fromMin(a)}–${fromMin(b)} · ${dur(b - a)}</small></span><em>Plan</em></button>`).join('') || '<p class="hint">No longer gap in the next days.</p>'}</div></section>`;
}
DRAWERS.tog = (id, k) => { const b = pairBlocks(k).find(x => x.id === id); if (!b) return null; const both = b.w === 'both', r = respOf(id, k), at = `data-act="pair-resp" data-id="${esc(id)}" data-k="${k}" data-n="${esc(unmk(b.n))}"`;
  return drHead(esc(b.n), `${fmtDate(k)} · ${b.s}–${b.e} · ${dur(b.b - b.a)}`) + `<div class="pl-info"><b>${both ? `${esc(Pair.name)} planned this for both of you` : `This is in the calendar of ${esc(Pair.name)}`}</b>${b.more ? `<small>${esc(b.more)}</small>` : ''}<small>Only ${esc(Pair.name)} can change it.</small></div>${both ? `<div class="frow"><button class="btn ${r === 'yes' ? 'primary' : ''}" ${at} data-v="yes">I am in</button><button class="btn ${r === 'no' ? 'primary' : ''}" ${at} data-v="no">I cannot make it</button></div><p class="hint">If you cannot make it, it disappears from your own day.</p>` : ''}<div class="dr-foot"><button class="btn" data-act="drawer-close">Close</button></div>`; };

VIEWS.calendar = {
  html() {
    const k = cDay(), v = cView(), d = parseKey(k), ws = weekStart(k), wd = Math.round(diffDays(ws, weekStart(today())) / 7), title = v === 'circle' ? longDate(d, d.getFullYear() !== new Date().getFullYear()) : v === 'month' ? `${MON[d.getMonth()]} ${d.getFullYear()}` : `${fmtDate(ws, { day: false })} – ${fmtDate(addDays(ws, 6), { day: false })}`, sub = v === 'circle' ? dyRel(k) : v === 'month' ? '' : wd === 0 ? 'This week' : wd === 1 ? 'Next week' : wd === -1 ? 'Last week' : wd > 0 ? `In ${wd} weeks` : `${-wd} weeks ago`;
    return `<div class="cl"><section class="card cl-m h-orbit v-${v}" data-sw="cal"><div class="ch"><div class="daynav"><button class="ic" data-act="c-day" data-v="-1" aria-label="Earlier">‹</button><button class="ic" data-act="c-day" data-v="1" aria-label="Later">›</button>${k !== today() ? '<button class="ic" data-act="c-day" data-v="0">Today</button>' : ''}</div>
        <div class="dy-t"><h2>${title}</h2><span class="meta">${sub}</span></div><div class="daynav"><div class="segs">${CV.map(([i, l]) => `<button class="seg ${v === i ? 'on' : ''}" data-act="c-view" data-v="${i}">${l}</button>`).join('')}</div></div></div>
        ${v === 'circle' ? calCircle(k) : v === 'rings' ? calRings(k) : v === 'week' ? calWeek(k) : calMonth(k)}
        <div class="cl-f">${Pair.on ? `<div class="cwho">${[['both', 'Both', `linear-gradient(90deg,${myCol()} 50%,${Pair.col} 50%)`], ['me', 'Only me', myCol()], ['you', esc(Pair.name), Pair.col]].map(([i, l, c]) => `<button class="${cWho() === i ? 'on' : ''}" data-act="c-who" data-v="${i}"><i style="background:${c}"></i>${l}</button>`).join('')}<span><i style="background:${TOGC}"></i>Together</span></div>` : ''}<button class="btn" data-act="plan-new" data-k="${k}">+ New block</button></div></section>${calSide(k)}</div>`;
  },
  mount(v, sw) {
    const g = $('.cl', v); if (!g) return;
    if (!g._on) { g._on = 1; g.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const t = e.target.closest('[data-cv]'); calHover(t ? t.dataset.cv : ''); }); g.addEventListener('pointerleave', () => calHover('')); }
    const w = $('.dial-wrap', v), px = w ? Math.round(w.offsetWidth) : 0; if (px && Math.abs(px - calPx) > 6) { calPx = px; patch(v, VIEWS.calendar.html()); }
    const c = $('.cw', v), on = c && $('.cw-d.on', c); if (c && c.scrollWidth > c.clientWidth + 4 && (sw || c._k !== cDay())) { c._k = cDay(); c.scrollLeft = on.offsetLeft - (c.clientWidth - on.offsetWidth) / 2; }
  }
};

/* ---------- draw a new block: on the circle or in the week ---------- */
const cdAt = (d, e) => { if (d.ring) return dAng(d.el, e).m; const r = d.el.getBoundingClientRect(); return clamp(d.lo + (e.clientY - r.top) / r.height * (1440 - d.lo), d.lo, 1440); };
document.addEventListener('pointerdown', e => {
  if (e.button || !e.target.closest || calDrag || e.target.closest('.cev,.cwe,.rl')) return; const col = e.target.closest('#view [data-cday]'), rg = e.target.closest('#view [data-cring]'); if (!col && !rg) return; const touch = e.pointerType !== 'mouse';
  const d = { el: col || rg, ring: !!rg, k: col ? col.dataset.cday : rg.dataset.cring, touch, x: e.clientX, y: e.clientY, on: false, acc: 0, lo: col ? +col.parentElement.dataset.lo * 60 : 0 }; if (rg) { const p = dAng(rg, e).d; if (p < 134 || p > 200) return; }
  d.prev = cdAt(d, e); d.a = Math.round(d.prev / 15) * 15; d.r = [d.a, d.a + 30]; calDrag = d; if (touch) d.t = setTimeout(cdOn, 260);
});
function cdOn() { const d = calDrag; if (!d || d.on) return; d.on = true; document.body.classList.add('dragging', 'drawing'); hideTip(); if (d.touch) buzz(12); else snd('grab'); cdPaint(); }
function cdPaint() {
  const d = calDrag, [a, b] = d.r, txt = `${fromMin(a)} – ${b >= 1440 ? '24:00' : fromMin(b)}`; if (d.n === txt) return; d.n = txt; snd('tick');
  if (d.ring) { ro = noonTop(); $('#cGhost').setAttribute('d', sector(167, 191, a, b)); ro = 0; $('#cLab').textContent = dur(b - a); $('#cSub').textContent = txt; return; }
  if (!d.g) { d.g = document.createElement('div'); d.g.className = 'cw-n'; d.el.append(d.g); } d.g.style.top = (a - d.lo) / (1440 - d.lo) * 100 + '%'; d.g.style.height = (b - a) / (1440 - d.lo) * 100 + '%'; d.g.textContent = txt;
}
document.addEventListener('pointermove', e => {
  const d = calDrag; if (!d) return; if (!d.on) { const f = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (d.touch) { if (f > 9) cdEnd(); return; } if (f < 6) return; cdOn(); }
  const m = cdAt(d, e); let s = m - d.prev; if (d.ring) { if (s > 720) s -= 1440; if (s < -720) s += 1440; } d.acc += s; d.prev = m; const z = Math.round((d.a + d.acc) / 15) * 15; d.r = [clamp(Math.min(d.a, z), 0, 1425), clamp(Math.max(d.a, z, Math.min(d.a, z) + 15), 15, 1440)]; cdPaint();
});
function cdEnd() { const d = calDrag; calDrag = null; if (!d) return null; clearTimeout(d.t); document.body.classList.remove('dragging', 'drawing'); if (d.g) d.g.remove(); const g = $('#cGhost'); if (g) g.setAttribute('d', ''); return d; }
document.addEventListener('pointercancel', cdEnd);
document.addEventListener('pointerup', () => { const d = cdEnd(); if (!d || !d.on) return; eatClick(); setTimeout(() => planNew(d.k, d.r[0], d.r[1]), 0); });
