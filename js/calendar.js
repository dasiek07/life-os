'use strict';
/* ==========================================================================
   CALENDAR — your time and the time of someone close in one picture.
   Day is the ring of Today. Week circle is one ring for seven days. Week and
   Month use the whole page. Colours belong to what you do; who does it is a
   texture: you are solid, the other person is striped, together is half and half.
   ========================================================================== */
const CV = [['circle', 'Day'], ['rings', 'Week circle'], ['week', 'Week'], ['month', 'Month']];
let calDrag = null, calPx = 0, calMh = 0, calWh = 0;
// one day for the whole calendar, kept in days.js
const cDay = () => dDay(), cView = () => CV.some(v => v[0] === L.cv) ? L.cv : 'circle', cWho = () => Pair.on && (L.cw === 'me' || L.cw === 'you') ? L.cw : 'both';
function cGo(k, view) {
  const o = cDay(), d = k > o ? 1 : -1; dyK = k === today() ? '' : k; dyPop = 0; hoverEv = null; if (view) { L.cv = view; saveL(); } render(false); if (k === o && !view || SET().motion !== 'full' || route !== 'calendar') return false;
  const ring = cView() === 'circle' || cView() === 'rings', e = $(ring && !view ? '.cl-b .dial-wrap' : '.cl-b,.dy-c .rw', panes.calendar.e);
  if (e) e.animate(view ? [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }] : ring ? [{ opacity: .3, transform: `rotate(${d * 9}deg) scale(.985)` }, { opacity: 1, transform: 'none' }] : [{ opacity: .2, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); return false;
}
function cStep(d) { const v = cView(), k = cDay(); if (v === 'month') { const x = parseKey(k), m = new Date(x.getFullYear(), x.getMonth() + d, 1, 12); return cGo(dkey(new Date(m.getFullYear(), m.getMonth(), Math.min(x.getDate(), daysInMonth(m.getFullYear(), m.getMonth())), 12))); } return cGo(addDays(k, d * (v === 'circle' ? 1 : 7))); }
ACT['c-day'] = el => +el.dataset.v ? cStep(+el.dataset.v) : cGo(today());
ACT['c-view'] = el => cGo(cDay(), el.dataset.v);
ACT['c-who'] = el => { L.cw = el.dataset.v; hoverEv = null; saveL(); };
ACT['c-pick'] = el => cGo(el.dataset.k, 'circle');

/* ---------- both people on one day ---------- */
let calMemo = { at: '', m: new Map() };
function calBlocks(k, who = cWho()) {
  const at = `${ver}|${DEMO}|${Pair.on}`; if (calMemo.at !== at) calMemo = { at, m: new Map() }; const id = k + who; if (calMemo.m.has(id)) return calMemo.m.get(id);
  let l = ringBlocks(k);
  if (Pair.on) {
    const pal = pcols(); l = l.filter(b => b.kind !== 'tog'); l.forEach(b => { b.w = b.tog ? 'both' : 'me'; });
    // your colours stay as they are on Today, the other person makes room
    pairBlocks(k).forEach(b => { if (pal && !b.hid) { const near = l.filter(x => x.n !== b.n && x.a < b.b + 30 && b.a - 30 < x.b).map(x => x.c); let j = Math.max(0, pal.indexOf(b.c)); if (near.includes(b.c)) { for (let q = 0; q < 10 && near.includes(pal[j]); q++) j = (j + 3) % 10; b.c = pal[j]; } } l.push(b); });
    l = laneBlocks(l.filter(b => who === 'both' || b.w === 'both' || b.w === who).sort((x, y) => x.a - y.a || (x.w === 'you') - (y.w === 'you') || y.b - x.b), 4);
  }
  calMemo.m.set(id, l); return l;
}
// focus of both people: { a, b, c, w, ev, id, i, n }. The button "Focus" hides it; all = count it anyway
const cFoc = () => L.cf !== 0;
ACT['c-foc'] = () => { L.cf = cFoc() ? 0 : 1; hoverEv = null; saveL(); };
// what the other person is doing right now, if they share it
const pLive = () => { const p = Pair.p; return p && p.live && Date.now() - p.live.since < 144e5 ? { ...p.live, c: p.live.col || Pair.col } : null; };
function calFoc(k, all, who = cWho()) {
  const on = Pair.on, l = []; if (!all && !cFoc()) return l;
  if (who !== 'you') {
    focOn(k).forEach(({ x, i, a, b }) => { l.push({ a, b, c: typeOf(x.cat).c, n: typeOf(x.cat).n + (x.label ? ': ' + x.label : ''), t: typeOf(x.cat).n, w: on ? 'me' : '', ev: 's' + x.id, id: x.id, i }); });
    liveOn(k).forEach(([a, b], i) => { l.push({ a, b, c: typeOf(T.cat).c, n: typeOf(T.cat).n, t: typeOf(T.cat).n, w: on ? 'me' : '', ev: 'live' + i, live: 1 }); });
  }
  if (on && who !== 'me' && Pair.p) {
    (Pair.p.foc[k] || []).forEach(([a, b, n, c], i) => l.push({ a, b, c: c || Pair.col, n: n || tr('Focus'), t: n || tr('Focus'), w: 'you', ev: 'p' + i }));
    const v = pLive(), s = v && segOn([v.since, Date.now()], k); if (s) l.push({ a: s[0], b: s[1], c: v.c, n: v.type || tr('Focus'), t: v.type || tr('Focus'), w: 'you', ev: 'plive', live: 1 });
  }
  return laneBlocks(l.sort((x, y) => x.a - y.a), 2);
}
// the other person's focus as a list, under yours
function pairLog(k) {
  if (!cFoc()) return ''; const l = calFoc(k, 1, 'you'), n = esc(Pair.name);
  return `<h4 class="plg">${n}<small>${l.length ? dur(l.reduce((a, x) => a + x.b - x.a, 0)) : ''}</small></h4>${l.map(x => `<div class="row lrow ${x.live ? 'now' : ''}" data-act="noop" data-ev="${x.ev}" style="--c:${x.c}"><span class="lt"><b>${fromMin(x.a)}</b><small>${x.live ? 'now' : x.b >= 1440 ? '24:00' : fromMin(x.b)}</small></span><i class="lb w-you"></i><span class="t">${esc(x.n)}</span><b>${dur(x.b - x.a)}</b></div>`).join('') || `<p class="hint">${k > today() ? 'This day is still ahead.' : `No focus from ${n} on this day.`}</p>`}`;
}
// hours in which nobody has anything, between 8:00 and 23:00
function freeSpans(k, min = 45) { const l = calBlocks(k, 'both'), out = []; let a = k === today() ? Math.max(480, Math.ceil(nowMin() / 15) * 15) : 480; [...l].sort((x, y) => x.a - y.a).forEach(b => { if (b.a - a >= min) out.push([a, Math.min(b.a, 1380)]); a = Math.max(a, b.b); }); if (1380 - a >= min) out.push([a, 1380]); return k < today() ? [] : out.filter(s => s[1] - s[0] >= min); }
const freeSum = k => freeSpans(k).reduce((a, s) => a + s[1] - s[0], 0);
const whoN = w => w === 'both' ? tr('together') : w === 'you' ? Pair.name : tr('you');
// d: views that show many days name their events id@day
const cAttr = (b, k, d) => `data-act="block-open" data-id="${esc(b.id)}" data-k="${k}" data-kind="${b.kind}" data-ev="${esc(b.id)}${d ? '@' + k : ''}"`;
const cTip = b => `data-tip="${esc(`${b.s}–${b.e} ${b.n}`)}"`;
const wCls = b => b.w ? 'w-' + b.w : '';

/* ---------- the middle of the ring ---------- */
function calCenter() {
  const v = cView(), k0 = cDay();
  if (hoverEv) {
    const i = hoverEv.lastIndexOf('@'), id = i < 0 ? hoverEv : hoverEv.slice(0, i), k = i < 0 ? k0 : hoverEv.slice(i + 1), b = calBlocks(k).find(x => x.id === id), f = b ? null : calFoc(k).find(x => x.ev === id), d = v === 'rings' ? DAY3[parseKey(k).getDay()] + ' ' : '';
    if (b) return [`${d}${b.s} – ${b.e}${b.w ? ' · ' + whoN(b.w) : b.more ? ' · ' + b.more : ''}`, b.n]; if (f) return [`${d}${fromMin(f.a)} – ${fromMin(f.b)} · ${dur(f.b - f.a)}${f.w === 'you' ? ' · ' + Pair.name : ''}`, f.n];
  }
  if (v === 'rings' && calHalf()) { const d = cvDayOf(), n = dyMin(calBlocks(d)), f = calFoc(d, 1).reduce((a, x) => a + x.b - x.a, 0); return [n ? dur(n) + ' planned' : 'Nothing planned', f ? dur(f) + ' focused' : '']; }
  if (v === 'rings') { let n = 0, f = 0; const ws = weekStart(k0); for (let i = 0; i < 7; i++) { n += dyMin(calBlocks(addDays(ws, i))); f += freeSum(addDays(ws, i)); } return [dur(n) + ' planned', f ? `${tr(Pair.on ? 'Free together' : 'Free')}: ${dur(f)}` : '']; }
  const l = calBlocks(k0); if (k0 === today()) return centerText(k0, l);
  const fo = k0 < today() ? calFoc(k0, 1).reduce((a, x) => a + x.b - x.a, 0) : 0; if (k0 < today()) return [l.length ? dur(dyMin(l)) + ' planned' : 'Nothing planned', fo ? dur(fo) + ' focused' : 'No focus logged'];
  const f = freeSum(k0); return [l.length ? dur(dyMin(l)) + ' planned' : 'Nothing planned', f ? `${tr(Pair.on ? 'Free together' : 'Free')}: ${dur(f)}` : l.length ? plural(l.length, 'block') : ''];
}

/* ---------- one day: the ring of Today ---------- */
function calLegend(k) {
  const by = {}; calFoc(k).forEach(x => { const q = x.w + '|' + x.t; (by[q] = by[q] || { ...x, m: 0 }).m += x.b - x.a; });
  return `<div class="legend"><span><i class="lg-plan"></i>Outer: plan</span><span><i class="lg-tk"></i>Timed task</span><span class="lg-in">Inner: focus</span>${Object.values(by).sort((a, b) => b.m - a.m).slice(0, 6).map(x => `<span><i class="${wCls(x)}" style="--c:${x.c};background-color:${x.w === 'you' ? 'transparent' : x.c}"></i>${esc(x.t)} ${dur(x.m)}${x.w === 'you' ? ' · ' + esc(Pair.name) : ''}</span>`).join('')}</div>`;
}
const cvSegs = () => `<div class="segs">${CV.map(([i, l]) => `<button class="seg ${cView() === i ? 'on' : ''}" data-act="c-view" data-v="${i}">${l}</button>`).join('')}</div>`;
const focBtn = () => `<button class="cfo ${cFoc() ? 'on' : ''}" data-act="c-foc" aria-pressed="${cFoc()}" title="Show or hide focus sessions"><i></i>Focus</button>`;
const whoBar = (cls = '') => Pair.on ? `<div class="cwho ${cls}">${[['both', 'Both', ''], ['me', 'Only me', 'w-me'], ['you', esc(Pair.name), 'w-you']].map(([i, l, c]) => `<button class="${cWho() === i ? 'on' : ''}" data-act="c-who" data-v="${i}">${c ? `<i class="${c}"></i>` : ''}${l}</button>`).join('')}<span><i class="w-both"></i>Together</span>${focBtn()}</div>` : cls === 'solo' ? `<div class="cwho">${focBtn()}</div>` : '';

// not enough room: what repeats every day goes first
const calCut = (l, n) => { if (l.length <= n) return l; const c = l.filter(b => b.rep !== 'daily'); return (c.length ? c : l).slice(0, n - 1); };
/* ---------- the week as one ring: seven days around, their names beside them ---------- */
const WP = [152, 186], WF = [127, 145];
function calWeekRing(k) {
  ro = 0; const ws = weekStart(k), t = today(), nm = nowMin(), ks = [...Array(7)].map((_, i) => addDays(ws, i)), bl = ks.map(d => calBlocks(d)), lo = Math.min(360, ...bl.flat().map(b => Math.floor(b.a / 60) * 60));
  // minute m of day i, as a place on a ring of 1440
  const f = (i, m) => (i + .022 + .956 * clamp((m - lo) / (1440 - lo), 0, 1)) / 7 * 1440, lane = (b, [r0, r1]) => { const h = (r1 - r0 - (b.of - 1) * 1.5) / b.of, z = r1 - b.ln * (h + 1.5); return [z - h, z]; };
  const half = calHalf(); let s = hxDefs(bl.flat().concat(ks.flatMap(d => calFoc(d)))), grp = ['', ''];
  const room = half ? 99 : innerWidth <= 940 ? 9 : Math.max(3, Math.floor(((calPx || 420) / 4 - 34) / 20));
  ks.forEach((d, i) => {
    const l = bl[i], isT = d === t, dt = parseKey(d), a = ang(f(i, (lo + 1440) / 2)), [x, y] = pt(104, a);
    s += `<path class="cwz ${isT ? 'td' : ''}" data-act="${half ? 'c-roll' : 'c-pick'}" data-v="${i}" data-k="${d}" d="${sector(84, 194, f(i, lo), f(i, 1440))}"/><path class="ctk" stroke-width="${WP[1] - WP[0]}" d="${arc((WP[0] + WP[1]) / 2, f(i, lo), f(i, 1440))}"/><path class="ctk" stroke-width="${WF[1] - WF[0]}" d="${arc((WF[0] + WF[1]) / 2, f(i, lo), f(i, 1440))}"/>`;
    if (isT && nm > lo) s += `<path class="gone" d="${arc((WP[0] + WP[1]) / 2, f(i, lo), f(i, nm))}" stroke-width="${WP[1] - WP[0]}"/>`;
    for (let h = Math.ceil(lo / 180) * 3; h <= 24; h += 3) { const q = ang(f(i, h * 60)), mj = h === 12 || h === 18, [x1, y1] = pt(mj ? 188 : 190.5, q), [x2, y2] = pt(194, q); s += `<line class="tick ${mj ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }
    l.forEach(b => { const r = lane(b, WP), z = f(i, Math.max(b.b, b.a + 20)); s += `<path class="ev ${evState(b, d, nm)} ${b.kind === 'task' ? 'tk' : ''} ${hoverEv === b.id + '@' + d ? 'hi' : ''}" ${cAttr(b, d, 1)} style="--c:${b.c}${hxFill(b)}" d="${sector(...r, f(i, b.a), z)}"/>${hxHalf(b, ...r, f(i, b.a), z)}`; });
    calFoc(d).forEach(x => { s += `<path class="fs ${hoverEv === x.ev + '@' + d ? 'hi' : ''}" ${x.id ? `data-act="sess-open" data-id="${x.id}" data-s="${x.i}"` : 'data-act="noop"'} data-ev="${x.ev}@${d}" style="--c:${x.c}${hxFill(x)}" d="${sector(...lane(x, WF), f(i, x.a), f(i, Math.max(x.b, x.a + 20)))}"/>`; });
    if (!half) s += `<g class="cwn ${isT ? 'td' : ''}"><text x="${x.toFixed(1)}" y="${(y - 6).toFixed(1)}">${DAY3[dt.getDay()]}</text><text class="n" x="${x.toFixed(1)}" y="${(y + 8).toFixed(1)}">${dt.getDate()}</text></g>`;
    if (isT && nm >= lo) { const q = ang(f(i, nm)), [hx, hy] = pt(WF[0] - 3, q), [gx, gy] = pt(195, q); s += `<line class="hand" x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${gy.toFixed(1)}"/><circle class="nowdot" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="4"/>`; }
    if (half) return;
    // the day beside the ring: Monday to Thursday on the right, Friday to Sunday on the left going up
    const left = i > 3, n = left ? 3 : 4, j = left ? 6 - i : i, y0 = j * 400 / n + 6, y1 = (j + 1) * 400 / n - 8, [px, py] = pt(196, a), ly = clamp(py, y0 + 8, y1 - 8), show = calCut(l, room + (left ? 1 : 0));
    s += `<path class="lead" style="--c:${isT ? '#fff' : '#7d808c'}" d="M${px.toFixed(1)} ${py.toFixed(1)}L${left ? -9 : 409} ${ly.toFixed(1)}"/>`;
    const g = `<div class="cwg ${isT ? 'td' : ''} ${d < t ? 'old' : ''}" style="--o:${i}"><button class="cwg-h" data-act="c-pick" data-k="${d}"><b>${DAY3[dt.getDay()]} ${dt.getDate()}</b><small>${l.length ? dur(dyMin(l)) : 'free'}</small></button>${show.map(b => `<button class="cwl ${hoverEv === b.id + '@' + d ? 'hi' : ''}" ${cAttr(b, d, 1)} ${cTip(b)} style="--c:${b.c}"><i class="${wCls(b)}"></i><time>${b.s}</time><span>${esc(b.n)}</span></button>`).join('')}${show.length < l.length ? `<button class="cwl more2" data-act="c-pick" data-k="${d}">+${l.length - show.length} more</button>` : ''}</div>`;
    if (left) grp[1] = g + grp[1]; else grp[0] += g;
  });
  if (half) return calHalfHtml(ks, bl, s);
  const [t1, t2] = calCenter();
  return `<div class="cl-b cwk"><div class="cwc l">${grp[1]}</div><div class="dial-wrap"><i class="oring o1"></i><svg class="dial" viewBox="0 0 400 400">${s}</svg><div class="dial-center"><div class="dc-label" id="clLab">${esc(tr(t1))}</div><div class="dc-sub" id="clSub">${esc(tr(t2))}</div></div></div><div class="cwc r">${grp[0]}</div></div>`;
}

/* ---------- the week in hours, over the whole page ---------- */
const calAll = d => [...all('dl').filter(x => x.d === d && !x.done).map(x => ['dl-open', x.id, x.n]), ...all('task').filter(x => x.due === d && !x.s && !x.done).sort((a, b) => (a.pri || 9) - (b.pri || 9)).map(x => ['task-open', x.id, x.title])];
function calWeek(k) {
  const ws = weekStart(k), ks = [...Array(7)].map((_, i) => addDays(ws, i)), bl = ks.map(d => calBlocks(d)), fo = ks.map(d => calFoc(d)), fl = bl.flat().concat(fo.flat()), lo = Math.min(8, ...fl.map(b => Math.floor(b.a / 60))), hi = Math.min(24, Math.max(22, ...fl.map(b => Math.ceil(b.b / 60)))), W = (hi - lo) * 60, y = m => ((m - lo * 60) / W * 100).toFixed(3), t = today(), nm = nowMin(), px = (calWh || 440) / W, al = ks.map(d => cWho() === 'you' ? [] : calAll(d)), any = al.some(x => x.length);
  // focus stands as a thin strip at the right edge of the day it was on
  const fs = (x, d) => `<button class="cwfs ${wCls(x)} ${x.live ? 'live' : ''} ${hoverEv === x.ev + '@' + d ? 'hi' : ''}" ${x.id ? `data-act="sess-open" data-id="${x.id}" data-s="${x.i}"` : 'data-act="noop"'} data-ev="${x.ev}@${d}" data-tip="${esc(`${fromMin(x.a)}–${x.b >= 1440 ? '24:00' : fromMin(x.b)} ${x.n}${x.w === 'you' ? ' · ' + Pair.name : ''}`)}" aria-label="${esc(x.n)}" style="--c:${x.c};top:${y(x.a)}%;height:${(Math.max(x.b - x.a, 6 / px) / W * 100).toFixed(3)}%;--ln:${x.ln}"><i></i></button>`;
  const ev = (b, d, fw) => { const h = Math.max(b.b - b.a, 18 / px), sz = h * px, w = 1 / b.of; return `<button class="cwe ${wCls(b)} ${b.kind === 'task' ? 'tk' : ''} ${sz < 34 ? 'xs' : sz < 52 ? 'sm' : ''} ${hoverEv === b.id + '@' + d ? 'hi' : ''} ${d < t || d === t && b.b <= nm ? 'past' : ''}" ${cAttr(b, d, 1)} ${sz < 34 || b.of > 1 ? cTip(b) : ''} style="--c:${b.c};top:${y(b.a)}%;height:${(h / W * 100).toFixed(3)}%;left:calc((100% - ${fw}px) * ${(b.ln * w).toFixed(4)});width:calc((100% - ${fw}px) * ${w.toFixed(4)})"><i></i><span><b>${esc(b.n)}</b><small>${b.of > 1 ? b.s : `${b.s}–${b.e}${whoTag(b)}`}</small></span></button>`; };
  return `<div class="cl-b cw" data-scroll="cweek"><div class="cw-i"><div class="cw-h"><span></span>${ks.map((d, i) => `<button class="${d === t ? 'td' : ''} ${d < t ? 'old' : ''}" data-act="c-pick" data-k="${d}"><b>${parseKey(d).getDate()}</b><span>${(innerWidth < 1300 ? DAY3 : DAYS)[parseKey(d).getDay()]}<small>${bl[i].length ? dur(dyMin(bl[i])) : 'free'}</small></span></button>`).join('')}</div>
    ${any ? `<div class="cw-a"><span></span>${al.map((l, i) => `<div>${l.slice(0, l.length > 2 ? 1 : 2).map(([a, id, n]) => `<button class="${a === 'dl-open' ? 'dl' : ''}" data-act="${a}" data-id="${id}" data-tip="${esc(n)}"><i></i>${esc(n)}</button>`).join('')}${l.length > 2 ? `<button class="more2" data-act="c-pick" data-k="${ks[i]}">+${l.length - 1} more</button>` : ''}</div>`).join('')}</div>` : ''}
    <div class="cw-g" data-lo="${lo}" data-hi="${hi}" style="--n:${hi - lo}"><div class="cw-t">${[...Array(hi - lo)].map((_, i) => `<span style="top:${y((lo + i) * 60)}%">${i && (px * 60 > 24 || !((lo + i) % 2)) ? pad(lo + i) + ':00' : ''}</span>`).join('')}</div>${ks.map((d, i) => `<div class="cw-d ${d === t ? 'td' : ''} ${i > 4 ? 'we' : ''}" data-cday="${d}">${bl[i].map(b => ev(b, d, fo[i].length ? 4 + 9 * Math.max(...fo[i].map(x => x.of)) : 0)).join('')}${fo[i].map(x => fs(x, d)).join('')}${d === t && nm > lo * 60 && nm < hi * 60 ? `<u style="top:${y(nm)}%"></u>` : ''}</div>`).join('')}</div></div></div>`;
}
/* ---------- the month: a small ring for every day and what is on it ---------- */
function miniRing(l) {
  const o = noonTop(), at = m => ((m + o) / 1440 * 2 - .5) * Math.PI, P = (r, a) => `${(30 + Math.cos(a) * r).toFixed(1)} ${(30 + Math.sin(a) * r).toFixed(1)}`, A = (r, b, w, c, x = '') => `<path class="${x}" stroke="${c}" stroke-width="${w.toFixed(1)}" d="M${P(r, at(b.a) + .03)}A${r} ${r} 0 ${b.b - b.a > 720 ? 1 : 0} 1 ${P(r, at(Math.max(b.b, b.a + 24)) - .03)}"/>`;
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25.500"/>${l.map(b => { const w = 6.4 / b.of, r = +(28.7 - w * (b.ln + .5)).toFixed(2); return b.w === 'both' ? A(+(r + w / 4).toFixed(2), b, w / 2, b.c) + A(+(r - w / 4).toFixed(2), b, w / 2, b.c, 'st') : A(r, b, b.of > 1 ? w - .8 : w, b.c, b.w === 'you' ? 'st' : ''); }).join('')}</svg>`;
}
function calMonth(k) {
  const m = monthKey(k), [y, mo] = m.split('-').map(Number), s0 = weekStart(m + '-01'), rows = Math.ceil((diffDays(m + '-01', s0) + daysInMonth(y, mo - 1)) / 7), t = today(), nMax = Math.max(2, Math.floor(((calMh || 90) - (innerWidth < 1250 ? 70 : 11)) / 16.7)); let h = '';
  for (let i = 0; i < rows * 7; i++) {
    const d = addDays(s0, i), l = calBlocks(d), dl = cWho() === 'you' ? [] : all('dl').filter(x => x.d === d && !x.done), tot = dl.length + l.length, cut = tot > nMax ? nMax - 1 : nMax, it = [...dl.map(x => `<em class="dl"><i></i>${esc(x.n)}</em>`), ...[...l].sort((a, b) => (b.w === 'both') - (a.w === 'both') || (a.rep === 'daily') - (b.rep === 'daily') || a.a - b.a).slice(0, Math.max(0, cut - dl.length)).sort((a, b) => a.a - b.a).map(b => `<em style="--c:${b.c}"><i class="${wCls(b)}"></i><time>${b.s}</time>${esc(b.n)}</em>`)];
    h += `<button class="cmd ${monthKey(d) === m ? '' : 'out'} ${d === t ? 'td' : ''} ${d < t ? 'old' : ''} ${i % 7 > 4 ? 'we' : ''}" data-act="c-pick" data-k="${d}" aria-label="${fmtDate(d)}: ${plural(l.length, 'block')}"><span class="cmr">${miniRing(l)}<b>${+d.slice(8)}</b></span><span class="cml">${it.slice(0, cut).join('')}${tot > cut ? `<small>+${tot - cut} more</small>` : ''}</span></button>`;
  }
  return `<div class="cl-b cm"><div class="cm-h">${[1, 2, 3, 4, 5, 6, 0].map(x => `<span>${(innerWidth < 1100 ? DAY3 : DAYS)[x]}</span>`).join('')}</div><div class="cm-g" style="--r:${rows}">${h}</div></div>`;
}

/* ---------- the two of you, on the right ---------- */
// one day of one person as two thin lines: the plan on top, focus below
function dayLine(k, w) {
  const pl = calBlocks(k, w), fo = calFoc(k, 0, w), lo = Math.min(420, ...pl.concat(fo).map(b => Math.floor(b.a / 60) * 60)), W = 1440 - lo, nm = nowMin(), P = (a, b) => `left:${((a - lo) / W * 100).toFixed(2)}%;width:${(Math.max(b - a, 8) / W * 100).toFixed(2)}%`;
  return `<div class="cpl"><div class="cpl-r">${pl.map(b => `<i class="${wCls(b)}" style="--c:${b.c};${P(b.a, b.b)}" data-tip="${esc(`${b.s}–${b.e} ${b.n}`)}"></i>`).join('')}</div>${cFoc() ? `<div class="cpl-r f">${fo.map(x => `<i class="${wCls(x)} ${x.live ? 'live' : ''}" style="--c:${x.c};${P(x.a, x.b)}" data-tip="${esc(`${tr('Focus')} ${fromMin(x.a)}–${x.b >= 1440 ? '24:00' : fromMin(x.b)} ${x.t}`)}"></i>`).join('')}</div>` : ''}${k === today() && nm > lo ? `<u style="left:${((nm - lo) / W * 100).toFixed(2)}%"></u>` : ''}<div class="cpl-h">${[8, 12, 16, 20].map(h => `<span style="left:${((h * 60 - lo) / W * 100).toFixed(2)}%">${h}</span>`).join('')}</div></div>`;
}
function calPeople(day) {
  const k = today(), nm = nowMin(), other = day !== k, one = (w, n, live) => {
    if (other) { const pl = calBlocks(day, w), fm = calFoc(day, 1, w).reduce((a, x) => a + x.b - x.a, 0); return `<div class="cp"><span class="cp-a w-${w}">${esc((n || '?').trim()[0].toUpperCase())}</span><div><b>${esc(n)}</b><strong>${pl.length ? plural(pl.length, 'block') : 'Nothing planned'}</strong><small>${[relDay(day), pl.length ? tr(dur(dyMin(pl)) + ' planned') : '', fm ? tr(dur(fm) + ' focused') : ''].filter(Boolean).join(' · ')}</small></div>${dayLine(day, w)}</div>`; }
    const l = calBlocks(k, w).filter(b => b.w === w || b.w === 'both' || !b.w), now = l.find(b => nm >= b.a && nm < b.b), nx = l.find(b => b.a > nm), sub = live ? `focusing for ${dur((Date.now() - live.since) / 60000)}` : now ? `until ${now.e}` : nx ? `next ${nx.s} ${mk(nx.n)}` : 'nothing more today';
    return `<div class="cp ${live ? 'live' : ''}" style="--c:${live ? live.c : now ? now.c : '#8f929d'}"><span class="cp-a w-${w}">${esc((n || '?').trim()[0].toUpperCase())}</span><div><b>${esc(n)}</b><strong>${live ? esc(live.type || tr('Focus')) : now ? esc(now.n) : 'Free now'}</strong><small>${sub}</small></div>${dayLine(k, w)}</div>`;
  };
  const me = SET().name || tr('You'), p = Pair.p, lv = active() && T.run && !T.brk ? { since: (T.segs[0] || [T.seg])[0], type: typeOf(T.cat).n, c: typeOf(T.cat).c } : null, pl = pLive();
  return `<div class="cps ${Pair.on ? '' : 'one'}">${one('me', me, lv)}${p ? one('you', Pair.raw, pl) : Pair.on ? `<p class="hint">Connected. ${esc(Pair.name)} has not opened the app since then.</p>` : ''}</div>`;
}
const togRow = (b, k) => { const mine = !!R(b.id), r = mine ? theirResp(b.id, k) : respOf(b.id, k), at = `data-act="pair-resp" data-id="${esc(b.id)}" data-k="${k}" data-n="${esc(unmk(b.n))}"`; return `<div class="ctg" style="--c:${b.c}"><button class="ctg-t" ${cAttr(b, k)}><small>${relDay(k)} · ${b.s}–${b.e}</small><b>${esc(b.n)}</b>${mine ? `<small>${togNote(b.id, k)}</small>` : ''}</button>${mine ? '' : `<div class="ctg-b"><button class="tg ${r === 'yes' ? 'on' : ''}" ${at} data-v="yes">I am in</button><button class="tg ${r === 'no' ? 'on' : ''}" ${at} data-v="no">Cannot</button></div>`}</div>`; };
ACT['c-plan'] = el => { const a = +el.dataset.a, b = Math.min(+el.dataset.b, a + 120); planNew(el.dataset.k, a, b, Pair.on ? { tog: 1 } : {}); return false; };
function calSide(k) {
  const t = today(), from = k > t ? k : t, tog = [], fr = []; for (let i = 0; i < 21 && tog.length < 5; i++) { const d = addDays(t, i); calBlocks(d, 'both').forEach(b => { if (b.w === 'both' && (i || b.b > nowMin())) tog.push([b, d]); }); }
  for (let i = 0; i < 8 && fr.length < 5; i++) { const d = addDays(from, i), l = freeSpans(d, 90).sort((a, b) => (b[1] > 1020) - (a[1] > 1020) || (b[1] - b[0]) - (a[1] - a[0]))[0]; if (l) fr.push([d, l]); }
  return `<section class="card cl-s"><div class="ch">${Pair.on && cView() === 'circle' ? sideSegs() : `<h2>${Pair.on ? 'You two' : 'You'}</h2>`}${Pair.on ? '<div class="daynav"><button class="ic" data-act="pair-wave" title="Send a small hello">Say hi</button><button class="ic" data-act="pair-open">Sharing</button></div>' : ''}</div>${Pair.on ? whoBar('sml') : ''}${calPeople(cView() === 'circle' ? k : t)}
    <div class="list" data-scroll="cal-s">${Pair.on ? '' : `<div class="cinv"><div class="cinv-r"><i></i><i></i></div><b>Better with two</b><p>Connect with someone close. You see each other’s plans and focus here, find free time together and plan things for both of you.</p><button class="btn primary" data-act="pair-open">Connect someone</button></div>`}
      <div class="cs2">${Pair.on ? `<div><h4>Together</h4>${tog.map(x => togRow(...x)).join('') || '<p class="hint">Nothing planned together yet. Pick a free time.</p>'}</div>` : ''}
      <div><h4>${Pair.on ? 'Both of you are free' : 'You are free'}</h4>${fr.map(([d, [a, b]]) => `<button class="cfr" data-act="c-plan" data-k="${d}" data-a="${b > 1080 && a < 1080 ? 1080 : a}" data-b="${b}"><span><b>${relDay(d)}</b><small>${fromMin(a)}–${fromMin(b)} · ${dur(b - a)}</small></span><em>Plan</em></button>`).join('') || '<p class="hint">No longer gap in the next days.</p>'}</div></div></div></section>`;
}
DRAWERS.tog = (id, k) => { const b = pairBlocks(k).find(x => x.id === id); if (!b) return null; const both = b.w === 'both', r = respOf(id, k), at = `data-act="pair-resp" data-id="${esc(id)}" data-k="${k}" data-n="${esc(unmk(b.n))}"`;
  return drHead(esc(b.n), `${fmtDate(k)} · ${b.s}–${b.e} · ${dur(b.b - b.a)}`) + `<div class="pl-info"><b>${both ? `${esc(Pair.name)} planned this for both of you` : `This is in the calendar of ${esc(Pair.name)}`}</b>${b.more ? `<small>${esc(b.more)}</small>` : ''}<small>Only ${esc(Pair.name)} can change it.</small></div>${both ? `<div class="frow"><button class="btn ${r === 'yes' ? 'primary' : ''}" ${at} data-v="yes">I am in</button><button class="btn ${r === 'no' ? 'primary' : ''}" ${at} data-v="no">I cannot make it</button></div><p class="hint">If you cannot make it, it disappears from your own day.</p>` : ''}<div class="dr-foot"><button class="btn" data-act="drawer-close">Close</button></div>`; };

VIEWS.calendar = {
  html() {
    if (cView() === 'circle') return Day.html();
    const k = cDay(), v = cView(), d = parseKey(k), ws = weekStart(k), wd = Math.round(diffDays(ws, weekStart(today())) / 7), wide = v === 'week' || v === 'month', title = v === 'month' ? `${MON[d.getMonth()]} ${d.getFullYear()}` : `${fmtDate(ws, { day: false })} – ${fmtDate(addDays(ws, 6), { day: false })}`, sub = v === 'month' ? '' : wd === 0 ? 'This week' : wd === 1 ? 'Next week' : wd === -1 ? 'Last week' : wd > 0 ? `In ${wd} weeks` : `${-wd} weeks ago`;
    return `<div class="cl ${wide ? 'wide' : ''}"><section class="card cl-m h-orbit v-${v}" data-sw="cal"><div class="ch"><div class="daynav"><button class="ic" data-act="c-day" data-v="-1" aria-label="Earlier">‹</button><button class="ic" data-act="c-day" data-v="1" aria-label="Later">›</button>${k !== today() ? '<button class="ic" data-act="c-day" data-v="0">Today</button>' : ''}</div>
        <div class="dy-t"><h2>${title}</h2><span class="meta">${sub}</span></div><div class="daynav">${cvSegs()}</div></div>
        ${v === 'rings' ? calWeekRing(k) : v === 'week' ? calWeek(k) : calMonth(k)}
        <div class="cl-f">${v === 'month' && !Pair.on ? '' : whoBar('solo')}${v !== 'month' && ws <= today() ? `<button class="btn ghost" data-act="review-open" data-v="${ws}">Look back at this week</button>` : ''}<button class="btn" data-act="plan-new" data-k="${k}">+ New block</button></div></section>${wide ? '' : calSide(k)}</div>`;
  },
  mount(v, sw) {
    // turned the tablet or changed the window: the other layout takes over
    if (cView() === 'rings' && !!$('.cwv', v) !== calHalf()) patch(v, VIEWS.calendar.html());
    const g = $('.cl,.dy', v); if (!g) return;
    if (!g._on) { g._on = 1; g.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const t = e.target.closest('[data-ev]'); setHover(t ? t.dataset.ev : null); }); g.addEventListener('pointerleave', () => setHover(null)); }
    if (cView() === 'circle') return Day.mount(v);
    // names and rows are laid out by the real size, so draw once more when it changes
    const w = $('.dial-wrap', v), c1 = $('.cmd', v), g1 = $('.cw-g', v), px = w ? Math.round(w.offsetWidth) : 0, mh = c1 ? c1.offsetHeight : 0, wh = g1 ? g1.offsetHeight : 0; let again = 0;
    if (px && Math.abs(px - calPx) > 6) { calPx = px; again = 1; } if (mh && Math.abs(mh - calMh) > 4) { calMh = mh; again = 1; } if (wh && Math.abs(wh - calWh) > 10) { calWh = wh; again = 1; } if (again) patch(v, VIEWS.calendar.html());
    cvMount(v);
    const c = $('.cw', v), on = c && ($(`.cw-d[data-cday="${cDay()}"]`, c)); if (on && c.scrollWidth > c.clientWidth + 4 && (sw || c._k !== cDay())) { c._k = cDay(); c.scrollLeft = on.offsetLeft - (c.clientWidth - on.offsetWidth) / 2; }
  }
};

/* ---------- draw a new block in the week (the ring of a day is drawn on in draw.js) ---------- */
const cdAt = (d, e) => { const r = d.el.getBoundingClientRect(); return clamp(d.lo + (e.clientY - r.top) / r.height * (d.hi - d.lo), d.lo, d.hi); };
document.addEventListener('pointerdown', e => {
  if (e.button || !e.target.closest || calDrag || e.target.closest('.cwe')) return; const col = e.target.closest('#view [data-cday]'); if (!col) return; const touch = e.pointerType !== 'mouse';
  const d = { el: col, k: col.dataset.cday, touch, x: e.clientX, y: e.clientY, on: false, acc: 0, lo: +col.parentElement.dataset.lo * 60, hi: +col.parentElement.dataset.hi * 60 };
  d.prev = cdAt(d, e); d.a = Math.round(d.prev / 15) * 15; d.r = [d.a, d.a + 30]; calDrag = d; if (touch) d.t = setTimeout(cdOn, 380);
});
function cdOn() { const d = calDrag; if (!d || d.on) return; d.on = true; document.body.classList.add('dragging', 'drawing'); hideTip(); if (d.touch) buzz(12); else snd('grab'); cdPaint(); }
function cdPaint() {
  const d = calDrag, [a, b] = d.r, txt = `${fromMin(a)} – ${b >= 1440 ? '24:00' : fromMin(b)}`; if (d.n === txt) return; d.n = txt; snd('tick');
  if (!d.g) { d.g = document.createElement('div'); d.g.className = 'cw-n'; d.el.append(d.g); } d.g.style.top = (a - d.lo) / (d.hi - d.lo) * 100 + '%'; d.g.style.height = (b - a) / (d.hi - d.lo) * 100 + '%'; d.g.textContent = txt;
}
document.addEventListener('pointermove', e => {
  const d = calDrag; if (!d) return; if (!d.on) { const f = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (d.touch) { if (f > 9) cdEnd(); return; } if (f < 6) return; cdOn(); }
  const m = cdAt(d, e); d.acc += m - d.prev; d.prev = m; const z = Math.round((d.a + d.acc) / 15) * 15; d.r = [clamp(Math.min(d.a, z), 0, 1425), clamp(Math.max(d.a, z, Math.min(d.a, z) + 15), 15, 1440)]; cdPaint();
});
function cdEnd() { const d = calDrag; calDrag = null; if (!d) return null; clearTimeout(d.t); document.body.classList.remove('dragging', 'drawing'); if (d.g) d.g.remove(); return d; }
document.addEventListener('pointercancel', cdEnd);
document.addEventListener('pointerup', () => { const d = cdEnd(); if (!d || !d.on) return; eatClick(); setTimeout(() => planNew(d.k, d.r[0], d.r[1]), 0); });
