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
function blocksFor(k) {
  const b = planFor(k).map(p => ({ id: p.id, kind: 'plan', n: p.n, s: p.s, e: p.e, a: toMin(p.s), b: blockEnd(p.s, p.e), rep: p.rep, more: p.src ? ttMore(p) : '' }));
  all('task').filter(t => t.due === k && t.s).forEach(t => b.push({ id: t.id, kind: 'task', n: t.title, s: t.s, e: t.e || fromMin(blockEnd(t.s, t.e)), a: toMin(t.s), b: blockEnd(t.s, t.e), done: t.done }));
  return b.sort((x, y) => x.a - y.a || x.b - y.b);
}
const REP = { once: 'Once', daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' };
function parsePlan(v) {
  const m = v.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?)?\s+(.+)$/i);
  if (!m) return 'Start with a time, e.g. 14:00–15:30 Gym';
  const h1 = +m[1], m1 = +(m[2] || 0);
  if (h1 > 23 || m1 > 59) return 'That start time does not exist';
  let e;
  if (m[3] != null) { const h2 = +m[3], m2 = +(m[4] || 0); if (h2 > 23 || m2 > 59) return 'That end time does not exist'; e = pad(h2) + ':' + pad(m2); }
  else e = fromMin(Math.min(h1 * 60 + m1 + 60, 1439));
  let n = m[5].trim(), rep = 'once';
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
  add('plan', { ...p, date: today(), skip: [] });
  i.value = '';
  if (p.rep !== 'once') toast(`Added · ${REP[p.rep].toLowerCase()}`);
};
ACT['block-open'] = el => el.dataset.kind === 'task' ? openDrawer('task', el.dataset.id) : openDrawer('plan', el.dataset.id, today());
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
  <label class="fl">Name<input id="dPlan" data-in="plan-name" data-id="${p.id}" value="${esc(p.n)}" autocomplete="off"></label>
  <div class="frow">
    <label class="fl sm">Start<input type="time" data-ch="plan-f" data-f="s" data-id="${p.id}" value="${p.s}"></label>
    <label class="fl sm">End<input type="time" data-ch="plan-f" data-f="e" data-id="${p.id}" value="${p.e || ''}"></label>
    <label class="fl">Repeat<select data-ch="plan-f" data-f="rep" data-id="${p.id}">${Object.keys(REP).map(r => `<option value="${r}" ${(p.rep || 'once') === r ? 'selected' : ''}>${REP[r]}</option>`).join('')}</select></label>
  </div>
  <div class="dr-foot">
    ${p.rep && p.rep !== 'once' && k ? `<button class="btn" data-act="plan-skip" data-id="${p.id}" data-k="${k}">Skip ${k === today() ? 'today' : fmtDate(k)}</button>` : ''}
    <button class="btn danger" data-act="plan-del" data-id="${p.id}">${p.rep && p.rep !== 'once' ? 'Delete all repeats' : 'Delete'}</button>
  </div>`;
};

/* ---------- the ring: a whole day as a circle ---------- */
let ro = 0; // turns the ring so that noon is on top, only while the Today ring is drawn
const C0 = 200, ang = m => (m + ro) / 1440 * Math.PI * 2 - Math.PI / 2, pt = (r, a) => [C0 + Math.cos(a) * r, C0 + Math.sin(a) * r];
function arc(r, m1, m2) {
  if (m2 - m1 >= 1439) m2 = m1 + 1439;
  const a1 = ang(m1), a2 = ang(m2), [x1, y1] = pt(r, a1), [x2, y2] = pt(r, a2), large = (m2 - m1) > 720 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}
let hoverEv = null;
const RINGW = { slim: [17, 11], normal: [24, 17], bold: [30, 23] }, RP = 167, RF = 138; // plan band, focus band
const noonTop = () => SET().ringt === 'noon' ? 720 : 0;
// where on the ring is the pointer? (quarter hours)
function dialMin(el, e) { const r = el.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2; return (Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 96) * 15 + 1440 - noonTop()) % 1440; }
const evState = (e, k, nm) => e.done ? 'past' : k !== today() ? (k < today() ? 'past' : 'future') : nm >= e.b ? 'past' : nm >= e.a ? 'now' : 'future';
function dialSVG(k) {
  const nm = nowMin(), isToday = k === today(), blocks = blocksFor(k), [wp, wf] = RINGW[SET().ringw] || RINGW.normal;
  let s = '';
  for (let q = 0; q < 48; q++) {
    const h = q / 2, a = ang(h * 60), mj = h % 3 === 0, [x1, y1] = pt(mj ? 186 : h % 1 ? 191.5 : 189, a), [x2, y2] = pt(194, a);
    s += `<line class="tick ${mj ? 'h' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    if (mj) { const [lx, ly] = pt(114, a); s += `<text class="hl ${h % 6 ? 'sm' : ''}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${pad(h)}</text>`; }
  }
  s += `<circle class="track" cx="200" cy="200" r="${RP}" stroke-width="${wp}"/><circle class="track" cx="200" cy="200" r="${RF}" stroke-width="${wf}"/>`;
  // the part of the day that is over is a little lighter
  if (isToday && nm > 1) s += `<path class="gone" d="${arc(RP, 0, nm)}" stroke-width="${wp}"/><path class="gone" d="${arc(RF, 0, nm)}" stroke-width="${wf}"/>`;
  blocks.forEach(e => {
    s += `<path class="ev ${evState(e, k, nm)} ${e.kind === 'task' ? 'tk' : ''} ${hoverEv === e.id ? 'hi' : ''}" data-ev="${e.id}" data-kind="${e.kind}" data-act="block-open" data-id="${e.id}" d="${arc(RP, e.a + 1.5, Math.max(e.b - 1.5, e.a + 9))}" stroke-width="${wp - 4}"/>`;
  });
  // what really happened: focus sessions on the inner band, one colour per type of work
  sessOn(k).forEach(x => {
    const ty = typeOf(x.cat);
    segsOf(x).forEach((g, i) => { const [m1, m2] = span(g, k); s += `<path class="fs ${hoverEv === 's' + x.id ? 'hi' : ''}" style="stroke:${ty.c}" data-ev="s${x.id}" data-act="sess-open" data-id="${x.id}" data-s="${i}" d="${arc(RF, m1, Math.min(1439, Math.max(m1 + 5, m2)))}" stroke-width="${wf - 3}"/>`; });
  });
  if (isToday) liveSegs().filter(g => keyOf(g[0]) === k).forEach(g => { const [m1, m2] = span(g, k); s += `<path class="fs live" style="stroke:${typeOf(T.cat).c}" d="${arc(RF, m1, Math.max(m1 + 4, m2))}" stroke-width="${wf - 3}"/>`; });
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
function ringNames(k) {
  const nm = nowMin(), d = ringPx || 520, gap = 39 / d, lim = .5 - 15 / d, side = [[], []];
  blocksFor(k).forEach(e => { const a = ang((e.a + Math.min(e.b, 1440)) / 2), c = Math.cos(a), y = Math.sin(a) * .5; side[c >= 0 ? 0 : 1].push({ e, a, y0: y, y: clamp(y, -lim, lim) }); });
  let lines = '', html = '';
  side.forEach((l, sd) => {
    const max = Math.max(1, Math.floor(2 * lim / gap) + 1);
    l.sort((a, b) => a.y0 - b.y0);
    while (l.length > max) { const i = l.findIndex(x => evState(x.e, k, nm) === 'past'); l.splice(i < 0 ? l.length - 1 : i, 1); }
    for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + gap);
    if (l.length && l[l.length - 1].y > lim) { l[l.length - 1].y = lim; for (let i = l.length - 2; i >= 0; i--) l[i].y = Math.min(l[i].y, l[i + 1].y - gap); }
    l.forEach(({ e, a, y }) => {
      const x = Math.sqrt(Math.max(0, .525 * .525 - y * y)) + .012, s = sd ? -1 : 1, st = evState(e, k, nm), [ax, ay] = pt(197, a);
      lines += `<path class="lead ${st}" d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${(200 + s * (x - .008) * 400).toFixed(1)} ${(200 + y * 400).toFixed(1)}"/>`;
      html += `<button class="rl ${sd ? 'l' : 'r'} ${st} ${hoverEv === e.id ? 'hi' : ''}" style="--x:${x.toFixed(4)};--y:${y.toFixed(4)}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}" title="${esc(`${e.s}–${e.e} ${e.n}`)}"><b>${e.s}${st === 'now' ? ' · now' : e.kind === 'task' ? (e.done ? ' ✓' : ' · task') : e.more ? ' · ' + esc(e.more) : ''}</b><span>${esc(e.n)}</span></button>`;
    });
  });
  return { lines, html };
}
function centerText(k) {
  const nm = nowMin(), blocks = blocksFor(k), hov = hoverEv && blocks.find(b => b.id === hoverEv);
  if (hov) return [`${hov.s} – ${hov.e}${hov.more ? ' · ' + hov.more : ''}`, hov.n];
  if (hoverEv && hoverEv[0] === 's') { const x = R(hoverEv.slice(1)); if (x && x.type === 'sess') return [`${hm(x.start)} – ${hm(endOf(x))} · ${dur(x.min)}`, typeOf(x.cat).n + (x.label ? ': ' + x.label : '')]; }
  const now = blocks.find(e => nm >= e.a && nm < e.b && !e.done), next = blocks.find(e => e.a > nm);
  if (now) return [`Now · ${dur(now.b - nm)} left${now.more ? ' · ' + now.more : ''}`, now.n];
  if (next) return [`Next · in ${dur(next.a - nm)}${next.more ? ' · ' + next.more : ''}`, next.n];
  return ['Day complete', blocks.length ? 'Nothing else planned' : 'Plan your day below'];
}
function paintCenter() {
  const l = $('#dcLabel'), s = $('#dcSub'); if (!l) return;
  const [a, b] = centerText(today()); l.textContent = a; s.textContent = b;
}
function setHover(id) {
  if (hoverEv === id) return; hoverEv = id;
  $$('#dial [data-ev]').forEach(p => p.classList.toggle('hi', p.dataset.ev === id));
  $$('.h-orbit .rl, #planList .blk').forEach(c => c.classList.toggle('hi', c.dataset.ev === id));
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
    if (id === 'habits') { const hs = habits(); if (!hs.length) return; const n = hs.filter(h => h.days && h.days[k]).length; out.push(`<div class="hs hs-hab"><small>Habits ${n} of ${hs.length}</small><div class="hh">${hs.slice(0, 7).map(h => `<button class="${h.days && h.days[k] ? 'on' : ''}" data-act="habit-day" data-id="${h.id}" data-k="${k}" data-tip="${esc(h.n)}" aria-label="${esc(h.n)}">${esc(h.n[0] || '·')}</button>`).join('')}</div></div>`); return; }
    const f = HST[id]; if (!f) return; const x = f(k);
    out.push(`<button class="hs" ${x.act || (x.go && isVis(x.go) ? `data-act="go" data-v="${x.go}"` : 'data-act="noop"')}><b>${esc(x.b)}</b><small>${esc(x.s)}</small>${x.p != null ? `<i style="width:${clamp(x.p, 0, 100).toFixed(1)}%"></i>` : ''}</button>`);
  });
  return out.length ? `<div class="hst">${out.join('')}</div>` : '';
}
function orbitCard() {
  const k = today(), n = new Date(), blocks = blocksFor(k), nm = nowMin(), st = SET(); ro = noonTop();
  const left = blocks.filter(e => e.b > nm && !e.done).length, [lab, sub] = centerText(k), focusMin = minOn(k), list = st.ringl === 'list', names = st.ringl === 'around' ? ringNames(k) : { lines: '', html: '' };
  const last = addDays(k, -7), copy = !blocks.length && planFor(last).some(p => p.date === last && p.rep === 'once');
  const by = {}; sessOn(k).forEach(x => { by[x.cat] = (by[x.cat] || 0) + x.min; });
  const big = st.ringc === 'left' ? dur(1440 - nm) : st.ringc === 'focus' ? dur(focusMin) : `${pad(n.getHours())}:${pad(n.getMinutes())}`;
  const html = `<section class="card h-orbit">
    <div class="ch"><h2>Your day</h2><span class="meta">${left ? plural(left, 'block') + ' left' : 'nothing left'} · ${dur(focusMin)} focused</span></div>
    <div class="orbit-body ${list ? 'wl' : ''} ${st.ringl === 'off' ? 'nl' : ''}"><div class="rw" id="ringBox">
      <div class="dial-wrap" data-drop="task-dial">${dialOrbits(k)}<svg class="dial" id="dial" viewBox="0 0 400 400">${dialSVG(k)}${names.lines}</svg>
        <div class="dial-center"><div class="dc-time ${st.ringc === 'clock' ? '' : 'w'}" id="dcTime">${big}</div>${st.ringc === 'left' ? '<small class="dc-u">left today</small>' : st.ringc === 'focus' ? '<small class="dc-u">focused</small>' : ''}<div class="dc-label" id="dcLabel">${esc(lab)}</div><div class="dc-sub" id="dcSub">${esc(sub)}</div>${active() && !T.brk ? `<div class="dc-live" style="--c:${typeOf(T.cat).c}"><i></i>${esc(typeOf(T.cat).n)} ${dur(elapsed() / 60000)}</div>` : ''}</div>
      </div>${names.html}</div>
      ${list ? `<div class="plan-list" id="planList" data-scroll="plan">${blocks.map(e => `<button class="blk ${evState(e, k, nm).replace('future', '')} ${e.kind === 'task' ? 'tk' : ''}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}"><b>${e.s}–${e.e}${e.rep && e.rep !== 'once' ? ' <i title="Repeats">↻</i>' : ''}${e.kind === 'task' ? ` <i>${e.done ? '✓ task' : 'task'}</i>` : ''}</b><span>${esc(e.n)}</span></button>`).join('') || empty('No plan yet.')}</div>` : ''}
    </div>
    <div class="legend"><span><i class="lg-plan"></i>Plan</span>${Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 5).map(c => `<span><i style="background:${typeOf(c).c}"></i>${esc(typeOf(c).n)} ${dur(by[c])}</span>`).join('') || '<span><i class="lg-focus"></i>Focus sessions</span>'}${copy ? '<button class="link" data-act="plan-copy">Copy the plan from last week</button>' : ''}</div>
    ${handStrip(k)}
    <form class="adder" data-form="plan-add"><input id="inPlan" placeholder="Add a block… e.g. 14:00–15:30 Gym · add “daily” to repeat" autocomplete="off"><button class="plus" aria-label="Add block">+</button><button type="button" class="ic tt-btn" data-act="tt-open" title="Your classes. Import them from a file."><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/></svg><span>Timetable</span></button></form>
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
    <span class="t">${esc(d.n)}<small>${DAYS[pd.getDay()]}, ${MON3[pd.getMonth()]} ${pd.getDate()}</small><i class="tbar"><i style="width:${gone * 100}%"></i></i></span>
    <button class="chk" data-act="dl-done" data-id="${d.id}" title="Mark as done" aria-label="Mark as done"></button>
  </div>`;
}
function deadlinesCard() {
  const L2 = openDl(), wk = addDays(today(), 7);
  const soon = L2.filter(d => d.d <= wk), later2 = L2.filter(d => d.d > wk);
  const body = (soon.length ? `<div class="gl">This week</div>${soon.map(dlRow).join('')}` : '') + (later2.length ? `<div class="gl">Later</div>${later2.map(dlRow).join('')}` : '') || empty('No deadlines. Add one below.');
  return `<section class="card h-dl">
    <div class="ch"><h2>Deadlines</h2><span class="meta">${soon.length} this week</span></div>
    <div class="list" data-scroll="dl">${body}</div>
    <form class="adder" data-form="dl-add"><input id="inDl" placeholder="What is due?" autocomplete="off"><input id="inDlDate" type="date" aria-label="Due date" value="${L.dlDate || addDays(today(), 7)}" data-ch="dl-date"><button class="plus" aria-label="Add deadline">+</button></form>
  </section>`;
}
CHANGE['dl-date'] = el => { L.dlDate = el.value; saveL(); return false; };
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
  if (!d.done) toast(`“${d.n}” done`, () => { restore(before); render(false); });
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
  <label class="fl">Notes<textarea data-in="dl-notes" data-id="${d.id}" rows="4" placeholder="Requirements, links, room…">${esc(d.notes || '')}</textarea></label>
  <div class="dr-foot">
    <button class="btn primary" data-act="dl-done" data-id="${d.id}">${d.done ? 'Reopen' : 'Mark as done'}</button>
    ${d.done ? '' : `<button class="btn" data-act="dl-prep" data-id="${d.id}">Add a prep task today</button>`}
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
    habits: () => ({ go: 'goals', l: 'Habits today', b: `${hs.filter(h => h.days && h.days[k]).length} of ${hs.length}` }),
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