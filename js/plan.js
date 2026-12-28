'use strict';
/* ==========================================================================
   PLAN MY DAY — open work meets free time. Looks at what is due, what an exam
   needs today and which goal falls behind, and fits it into the gaps between
   your blocks, the important things into the hours in which you usually focus.
   It only suggests: nothing changes before you press the button.
   ========================================================================== */
const PLD = [15, 30, 45, 60, 90, 120], estOf = t => t.est || 45;
ACT['task-est'] = el => { upd(el.dataset.id, { est: +el.dataset.v }); };
// how much of your focus happens in every hour, 0 to 1; a normal study day until there is enough to learn from
function focHours() {
  const ix = index(); if (ix.fh) return ix.fh; const h = Array(24).fill(0), from = Date.now() - 60 * 864e5; let sum = 0;
  all('sess').forEach(x => { if (x.start < from) return; segsOf(x).forEach(([a, b]) => { for (let t = a; t < b; t += 6e5) { h[new Date(t).getHours()] += 10; sum += 10; } }); });
  const base = i => i >= 9 && i < 13 ? 1 : i >= 15 && i < 20 ? .75 : i >= 7 && i < 22 ? .45 : .1, s = h.map((v, i) => (h[(i + 23) % 24] + 2 * v + h[(i + 1) % 24]) / 4), mx = Math.max(1, ...s);
  return ix.fh = s.map((v, i) => sum < 600 ? base(i) : .15 + .85 * v / mx);
}
const spansOf = (k, skip) => blocksFor(k).filter(b => !b.done && !(skip && skip(b))).map(b => [b.a, b.b]);
// the best free start for m minutes, with a quarter of an hour to breathe; -1 when there is none
function bestStart(m, busy, lo, hi, imp) {
  const w = focHours(); let best = -1, bs = -1;
  for (let a = Math.ceil(lo / 15) * 15; a + m <= hi; a += 15) {
    if (busy.some(([x, y]) => a < y + 10 && a + m + 10 > x)) continue; let v = 0; for (let t = a; t < a + m; t += 15) v += w[Math.floor(t / 60)] || 0;
    const s = v / (m / 15) * imp - (a - lo) / 1440 * .25; if (s > bs + 1e-9) { bs = s; best = a; }
  }
  return best;
}
const pdFrom = k => Math.max(SET().pdA, k === today() ? nowMin() + 5 : 0);
/* ---------- what could be done on a day: { id, n, m, why, w: how important, kind, ... } ---------- */
function pdItems(k) {
  const o = [], one = oneThing(), PRI = { 1: 30, 2: 15, 3: -10 };
  openTasks().forEach(t => {
    if (t.s && t.due) return; const x = t.due ? diffDays(t.due, k) : null, is1 = one && one.task && one.task.id === t.id;
    if (all('plan').some(p => p.tid === t.id && p.date === k)) return;
    if (x != null && x <= 0) o.push({ id: t.id, kind: 'task', n: t.title, m: estOf(t), w: (x < 0 && k === today() ? 100 : 85) + (PRI[t.pri] || 0) + (is1 ? 40 : 0), why: is1 ? 'the one thing this week' : t.due < today() ? 'overdue' : x < 0 ? 'still open from today' : 'due that day' });
    else if (is1) o.push({ id: t.id, kind: 'later', n: t.title, m: estOf(t), w: 110, why: 'the one thing this week' });
    else if (x === 1 || x != null && x <= 3 && t.pri && t.pri < 3) o.push({ id: t.id, kind: 'later', n: t.title, m: estOf(t), w: 45 + (PRI[t.pri] || 0), why: `due ${relDay(t.due).toLowerCase()}` });
  });
  all('dl').filter(d => d.hrs && !d.done && d.d > k).forEach(d => { if (all('plan').some(p => p.did === d.id && p.date === k)) return; const s = exSpread(d).days.find(x => x[0] === k); if (!s) return; let m = s[1]; for (let i = 0; m > 0; i++, m -= 90) { const q = m > 120 ? 90 : m; o.push({ id: d.id + ':' + i, did: d.id, kind: 'prep', n: d.n, m: q, w: 95 - i, why: `the exam is in ${plural(diffDays(d.d, k), 'day')}` }); if (q === m) break; } });
  activeGoals().forEach(g => { const p = goalPace(g), s = (g.ms || []).find(m => !m.d); if (!s || !p || p.d >= 0 || msTask(g, s)) return; o.push({ id: g.id + ':' + s.id, gid: g.id, mid: s.id, kind: 'step', n: s.t, m: 60, w: 40 + Math.min(20, -p.d), why: `next step: ${g.n}` }); });
  return o.sort((a, b) => b.w - a.w);
}
let PD = null;
function pdMake() {
  const k = PD.k, lo = pdFrom(k), hi = SET().pdB, busy = spansOf(k), it = pdItems(k), yes = [], no = []; let left = SET().pdMax;
  it.forEach(x => {
    x.m = PD.min[x.id] || x.m; if (PD.off[x.id]) { no.push({ ...x, off: 1 }); return; } if (left < Math.min(30, x.m) && !PD.min[x.id]) { no.push({ ...x, full: 1 }); return; }
    let m = x.m, a = bestStart(m, busy, lo, hi, x.w > 70 ? 1.4 : .7); while (a < 0 && m > 30) { m = m > 60 ? m - 30 : 30; a = bestStart(m, busy, lo, hi, 1); }
    if (a < 0) { no.push({ ...x, full: 1 }); return; } busy.push([a, a + m]); left -= m; yes.push({ ...x, a, b: a + m, part: m < x.m });
  });
  return { yes: yes.sort((a, b) => a.a - b.a), no };
}
ACT['plan-day'] = el => { const k = el && el.dataset && el.dataset.k, late = nowMin() > SET().pdB - 45; PD = { k: k && k >= today() ? k : late ? addDays(today(), 1) : today(), off: {}, min: {} }; return openDrawer('dayplan', ''); };
const pdRe = () => { renderDrawer(); return false; };
ACT['pd-k'] = el => { PD.k = el.dataset.v; PD.off = {}; return pdRe(); };
ACT['pd-max'] = el => { setSet({ pdMax: +el.dataset.v }); return pdRe(); };
ACT['pd-off'] = el => { const i = el.dataset.id; if (PD.off[i]) delete PD.off[i]; else PD.off[i] = 1; return pdRe(); };
CHANGE['pd-min'] = el => { PD.min[el.dataset.id] = +el.value; return pdRe(); };
CHANGE['pd-hour'] = el => { const m = toMin(el.value || '08:00'); if (el.dataset.f === 'pdA' ? m < SET().pdB - 60 : m > SET().pdA + 60) setSet({ [el.dataset.f]: m }); return pdRe(); };
ACT['pd-move'] = el => { const t = R(el.dataset.id); if (!t) return false; upd(t.id, { due: addDays(PD.k, 1) }); return pdRe(); };
ACT['pd-ok'] = () => {
  const k = PD.k, y = pdMake().yes, was = [], made = []; if (!y.length) return false;
  y.forEach(x => {
    const s = fromMin(x.a), e = fromMin(x.b), blk = f => made.push(add('plan', { s, e, date: k, rep: 'once', skip: [], ...f }).id), t = x.kind === 'task' && R(x.id);
    if (t && !t.rep) { was.push({ ...t }); upd(t.id, { due: k, s, e }); }
    else if (t || x.kind === 'later') blk({ n: unmk(x.n), tid: x.id });
    else if (x.kind === 'prep') blk({ n: exName(R(x.did)), did: x.did, sid: R(x.did).sid || '' });
    else { const r = add('task', { title: x.n, notes: '', pri: 0, due: k, s, e, tag: '', subs: [], done: false, doneAt: 0, gid: x.gid, mid: x.mid, est: x.m }); made.push(r.id); }
  });
  closeDrawer(); render(false); toast(`${plural(y.length, 'block')} added to ${relDay(k)}`, () => { made.forEach(remove); was.forEach(restore); render(false); }); return false;
};
DRAWERS.dayplan = () => {
  if (!PD) return null; const k = PD.k, t = today(), { yes, no } = pdMake(), bl = calBlocks(k, 'me').map(b => ({ ...b })), col = x => x.kind === 'prep' ? subjCol(R(R(x.did).sid)) : x.kind === 'step' ? areaCol(R(x.gid).cat) : tagCol(R(x.id).tag);
  const nw = yes.map(x => ({ id: 'pd' + x.id, kind: 'task', n: x.n, a: x.a, b: x.b, s: fromMin(x.a), e: fromMin(x.b), c: col(x) })), ringL = laneBlocks([...bl.filter(b => b.kind !== 'tog' || b.tog), ...nw].sort((a, b) => a.a - b.a)), sum = yes.reduce((a, x) => a + x.b - x.a, 0);
  const sel = x => `<select data-ch="pd-min" data-id="${x.id}" aria-label="How long">${[...new Set([...PLD, x.m])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === (x.b ? x.b - x.a : x.m) ? 'selected' : ''}>${dur(m)}</option>`).join('')}</select>`;
  const rows = [...yes.map(x => [x.a, `<div class="pdr" style="--c:${col(x)}"><button class="chk on" data-act="pd-off" data-id="${x.id}" aria-label="Leave it out" title="Leave it out"></button><b class="pdt">${fromMin(x.a)}<small>${fromMin(x.b)}</small></b><span>${esc(x.kind === 'prep' ? exName(R(x.did)) : x.n)}<small>${esc(tr(x.why))}${x.part ? ' · shorter, to fit the gap' : ''}</small></span>${sel(x)}</div>`]), ...bl.filter(b => b.b > pdFrom(k)).map(b => [b.a, `<div class="pdr was"><i></i><b class="pdt">${b.s}<small>${b.e}</small></b><span>${esc(b.n)}</span></div>`])].sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  const d = parseKey(k), o = noonTop(); ro = o; const svg = dialSVG(k, { blocks: ringL, foc: [] }); ro = 0;
  return drHead('Plan my day', yes.length ? `${plural(yes.length, 'suggestion')} · ${dur(sum)}` : 'Nothing to suggest') + `
  <div class="pdw"><section><div class="pd-d"><svg class="dial" viewBox="0 0 400 400" aria-hidden="true">${svg}</svg><div><b>${DAY3[d.getDay()]} ${d.getDate()}</b><small>${dur(sum)} new</small></div></div>
    <div class="segs">${[[t, 'Today'], [addDays(t, 1), 'Tomorrow']].map(([v, l]) => `<button class="seg ${v === k ? 'on' : ''}" data-act="pd-k" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="segs">${[[180, 'Calm'], [300, 'Normal'], [480, 'Full']].map(([v, l]) => `<button class="seg ${SET().pdMax === v ? 'on' : ''}" data-act="pd-max" data-v="${v}" title="Up to ${dur(v)}">${l}</button>`).join('')}</div>
    <div class="frow"><label class="fl">Not before<input type="time" step="900" data-ch="pd-hour" data-f="pdA" value="${fromMin(SET().pdA)}"></label><label class="fl">Not after<input type="time" step="900" data-ch="pd-hour" data-f="pdB" value="${fromMin(SET().pdB)}"></label></div>
    <p class="hint">Important things go into the hours in which you usually focus best. There is always a short pause between them.</p></section>
  <section><div class="pdl" data-scroll="pdl">${rows || empty('This day is free and nothing is waiting. Enjoy it.')}</div>
    ${no.length ? `<h4>Left out</h4><div class="pdn">${no.map(x => `<div class="pdr"><button class="chk" data-act="pd-off" data-id="${x.id}" ${x.off ? '' : 'disabled'} aria-label="Add it"></button><span>${esc(x.n)}<small>${x.off ? esc(tr(x.why)) : 'does not fit in this day'}</small></span>${x.kind === 'task' ? `<button class="ic" data-act="pd-move" data-id="${x.id}">${relDay(addDays(k, 1))}</button>` : ''}</div>`).join('')}</div>` : ''}
    <div class="dr-foot"><button class="btn primary" data-act="pd-ok" ${yes.length ? '' : 'disabled'}>Put it into ${k === t ? 'my day' : relDay(k)}</button></div></section></div>`;
};
