'use strict';
/* ==========================================================================
   GOALS + HABITS
   goal:  { n, cat, due, why, p(0-100 manual), ms[{id,t,d,at}], done, doneAt }
   habit: { n, target(1-7 per week), days{ 'YYYY-MM-DD': at(ms) }, order }
   ========================================================================== */
const GCATS = ['Study', 'Health', 'Skills', 'Career', 'Money', 'Personal', 'Projects'];
const goalP = g => { const ms = g.ms || []; return ms.length ? Math.round(ms.filter(m => m.d).length / ms.length * 100) : clamp(g.p || 0, 0, 100); };
const activeGoals = () => all('goal').filter(g => !g.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.created || 0) - (b.created || 0));
const habits = () => all('habit').sort((a, b) => (a.order || 0) - (b.order || 0) || (a.created || 0) - (b.created || 0));

function habitWeek(h, k = today()) { const ws = weekStart(k); let n = 0; for (let i = 0; i < 7; i++) if (h.days && h.days[addDays(ws, i)]) n++; return n; }
function habitStreak(h) {
  const days = h.days || {}, t = today();
  if ((h.target || 7) >= 7) { let s = 0, k = days[t] ? t : addDays(t, -1); while (days[k] && s < 3650) { s++; k = addDays(k, -1); } return { n: s, unit: 'day' }; }
  let s = 0, ws = weekStart(t);
  if (habitWeek(h, ws) < h.target) ws = addDays(ws, -7);
  while (habitWeek(h, ws) >= h.target && s < 520) { s++; ws = addDays(ws, -7); }
  return { n: s, unit: 'week' };
}
const streakTxt = h => { const s = habitStreak(h); return s.n ? `${s.n} ${s.unit}${s.n > 1 ? 's' : ''}` : '—'; };
function habitRate(h, days = 30) { let n = 0; for (let i = 0; i < days; i++) if (h.days && h.days[addDays(today(), -i)]) n++; return Math.min(100, Math.round(n / (days * (h.target || 7) / 7) * 100)); }

ACT['habit-day'] = el => {
  const h = R(el.dataset.id), k = el.dataset.k; if (!h) return false;
  if (k > today()) return false;
  const days = { ...(h.days || {}) };
  if (days[k]) delete days[k]; else days[k] = Date.now();
  upd(h.id, { days });
  if (k === today() && days[k]) {
    const hs = habits(), doneAll = hs.every(x => x.id === h.id ? true : x.days && x.days[k]);
    if (doneAll && hs.length > 1) toast('Every habit done today');
  }
};
ACT['habit-open'] = el => openDrawer('habit', el.dataset.id);
FORM['habit-add'] = f => {
  const n = f.querySelector('input').value.trim(), target = +f.querySelector('select').value || 7;
  if (!n) return false;
  add('habit', { n, target, days: {}, order: Date.now() });
  f.querySelector('input').value = '';
};
INPUT['habit-name'] = el => later('hn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
CHANGE['habit-target'] = el => { upd(el.dataset.id, { target: +el.value }); };
ACT['habit-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast(`Habit “${mk(r.n)}” deleted`, () => { restore(r); render(false); }); return false; };
DRAWERS.habit = id => {
  const h = R(id); if (!h) return null;
  const total = Object.keys(h.days || {}).length;
  return drHead('Habit', `${total} times so far · ${habitRate(h)}% of target in 30 days`) + `
  <label class="fl">Name<input id="dHab" data-in="habit-name" data-id="${h.id}" value="${esc(h.n)}" autocomplete="off"></label>
  <label class="fl">Target<select data-ch="habit-target" data-id="${h.id}">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}" ${(h.target || 7) === n ? 'selected' : ''}>${n === 7 ? 'Every day' : n + '× a week'}</option>`).join('')}</select></label>
  <div class="dsec"><h4>Colour</h4><div class="swatches pcol">${(pcols() || PCOLS.soft).map((c, i) => `<button class="swc ${habCol(h) === c ? 'on' : ''}" style="--c:${c}" data-act="habit-col" data-id="${h.id}" data-v="${c}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>
  <div class="dsec"><h4>Last 12 weeks</h4>${habitHeat(h)}</div>
  <div class="dr-foot"><button class="btn danger" data-act="habit-del" data-id="${h.id}">Delete habit</button></div>`;
};

/* ---------- goals actions ---------- */
ACT['goal-open'] = el => openDrawer('goal', el.dataset.id);
FORM['goal-add'] = f => {
  const n = f.querySelector('input').value.trim(); if (!n) return false;
  const g = add('goal', { n, cat: f.querySelector('select').value, due: '', why: '', p: 0, ms: [], done: false, doneAt: 0 });
  f.querySelector('input').value = '';
  openDrawer('goal', g.id);
};
INPUT['goal-name'] = el => later('gn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
INPUT['goal-why'] = el => later('gw' + el.dataset.id, () => upd(el.dataset.id, { why: el.value }));
INPUT['goal-p'] = el => { const o = $('#gpOut'); if (o) o.textContent = el.value + '%'; later('gp' + el.dataset.id, () => upd(el.dataset.id, { p: +el.value })); };
CHANGE['goal-f'] = el => { upd(el.dataset.id, { [el.dataset.f]: el.value }); };
FORM['ms-add'] = f => {
  const g = R(f.dataset.id), i = f.querySelector('input'), v = i.value.trim(); if (!g || !v) return false;
  upd(g.id, { ms: [...(g.ms || []), { id: uid(), t: v, d: false, at: 0 }] }); i.value = '';
};
ACT['ms-toggle'] = el => {
  const g = R(el.dataset.id); if (!g) return false;
  const ms = (g.ms || []).map(m => m.id === el.dataset.m ? { ...m, d: !m.d, at: m.d ? 0 : Date.now() } : m);
  upd(g.id, { ms });
  if (ms.length && ms.every(m => m.d) && !g.done) toast('All milestones done — mark the goal as achieved?');
};
ACT['ms-del'] = el => { const g = R(el.dataset.id); if (!g) return false; upd(g.id, { ms: (g.ms || []).filter(m => m.id !== el.dataset.m) }); };
ACT['goal-done'] = el => {
  const g = R(el.dataset.id); if (!g) return false;
  upd(g.id, { done: !g.done, doneAt: g.done ? 0 : Date.now() });
  if (!g.done) { closeDrawer(); toast(`Goal achieved: ${mk(g.n)}`); return false; }
};
ACT['goal-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Goal deleted', () => { restore(r); render(false); }); return false; };
ACT['goals-achieved'] = () => { L.gAch = !L.gAch; saveL(); };
DRAWERS.goal = id => {
  const g = R(id); if (!g) return null;
  const ms = g.ms || [], p = goalP(g);
  return drHead(g.done ? 'Achieved goal' : 'Goal', g.done ? `Achieved ${fmtDate(keyOf(g.doneAt))}` : `Started ${fmtDate(keyOf(g.created || Date.now()))}`) + `
  <div class="g-hero" style="--c:${areaCol(g.cat)}">${ring(p, 84, 7, p + '%')}<div><label class="fl">Goal<input id="dGoal" data-in="goal-name" data-id="${g.id}" value="${esc(g.n)}" autocomplete="off"></label></div></div>
  <div class="frow">
    <label class="fl">Area<select data-ch="goal-f" data-f="cat" data-id="${g.id}">${GCATS.map(c => `<option ${g.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="fl">Target date<input type="date" data-ch="goal-f" data-f="due" data-id="${g.id}" value="${g.due || ''}"></label>
  </div>
  <label class="fl">Why it matters<textarea data-in="goal-why" data-id="${g.id}" rows="2" placeholder="The reason you will remember on a hard day">${esc(g.why || '')}</textarea></label>
  <div class="fl">Milestones <small>${ms.length ? `${ms.filter(m => m.d).length} of ${ms.length} — progress follows them` : 'add steps, or set progress by hand'}</small>
    <div class="subs">${ms.map(m => `<div class="sub ${m.d ? 'done' : ''}"><button class="chk sm" data-act="ms-toggle" data-id="${g.id}" data-m="${m.id}" aria-label="Toggle milestone"></button><span>${esc(m.t)}${m.d && m.at ? `<small>${fmtDate(keyOf(m.at), { day: false })}</small>` : ''}</span><button class="x" data-act="ms-del" data-id="${g.id}" data-m="${m.id}" aria-label="Remove milestone">×</button></div>`).join('')}</div>
    <form class="adder" data-form="ms-add" data-id="${g.id}"><input id="dMs" placeholder="Add a milestone…" autocomplete="off"><button class="plus" aria-label="Add milestone">+</button></form>
  </div>
  ${ms.length ? '' : `<label class="fl">Progress <b id="gpOut">${p}%</b><input type="range" min="0" max="100" step="5" value="${p}" data-in="goal-p" data-id="${g.id}"></label>`}
  <div class="dr-foot">
    <button class="btn primary" data-act="goal-done" data-id="${g.id}">${g.done ? 'Reopen goal' : 'Mark as achieved'}</button>
    <button class="btn danger" data-act="goal-del" data-id="${g.id}">Delete</button>
  </div>`;
};

/* ---------- Goals tab ----------
   Every goal is a trail up a hill: tap a stone on it when that step is done.
   Habits are round buttons on top: one tap for today, the ring around it is the week. */
const areaCol = c => { const i = GCATS.indexOf(c); return (pcols() || PCOLS.soft)[(i < 0 ? 8 : i) % 10]; };
const habCol = h => { const i = habits().findIndex(x => x.id === h.id); return h.c || (pcols() || PCOLS.soft)[((i < 0 ? 0 : i) + 1) % 8]; };
const GICO = { Study: '<path d="M3.5 9L12 5l8.5 4L12 13z"/><path d="M7 11v4.4c2.8 2 7.200 2 10 0V11M20.500 9v5"/>', Health: '<path d="M12 19.500S4.500 15 4.500 9.700A3.900 3.900 0 0 1 12 8a3.900 3.900 0 0 1 7.500 1.700c0 5.300-7.500 9.800-7.500 9.800z"/>', Skills: '<path d="M12 4l2.300 5 5.400.600-4 3.700 1.100 5.300L12 16l-4.800 2.600 1.100-5.300-4-3.700 5.400-.6z"/>', Career: '<rect x="4" y="8" width="16" height="11" rx="2.500"/><path d="M9 8V5.500h6V8M4 12.500h16"/>', Money: '<circle cx="12" cy="12" r="8"/><path d="M14.800 9.200c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.700.8-2.700 2 0 2.900 5.600 1.300 5.600 4.300 0 1.300-1.200 2.100-2.900 2.100-1.300 0-2.400-.5-3-1.500M12 6.200v11.600"/>', Personal: '<circle cx="12" cy="8.500" r="3.700"/><path d="M4.800 19.500c.8-3.600 3.700-5.500 7.200-5.500s6.400 1.900 7.200 5.500"/>', Projects: '<path d="M14.500 5.500a4.500 4.500 0 0 0-5.700 5.700L4 16v4h4l4.800-4.800a4.500 4.500 0 0 0 5.700-5.700l-2.800 2.800-2.700-.6-.6-2.700z"/>' };
// the hill: one smooth line from the bottom left to the flag
const trailY = t => 88 - 62 * Math.pow(t, 1.12) + Math.sin(t * 8.2) * 6 * (1 - t * .55), trailX = t => 16 + 272 * t;
function trail(g) {
  const ms = g.ms || [], n = ms.length, p = goalP(g) / 100, pts = (a, b) => { let s = ''; for (let i = 0; i <= 44; i++) { const t = a + (b - a) * i / 44; s += `${i ? 'L' : 'M'}${trailX(t).toFixed(1)} ${trailY(t).toFixed(1)}`; } return s; };
  const at = i => (i + 1) / n, x1 = trailX(1), y1 = trailY(1), big = n > 9 ? 4.5 : 6.5, cur = ms.findIndex(m => !m.d);
  return `<svg class="trail" viewBox="0 0 320 104" aria-hidden="true"><path class="tr-h" d="${pts(0, 1)}L${trailX(1).toFixed(1)} 104L16 104Z"/><path class="tr-b" d="${pts(0, 1)}"/>${p > 0 ? `<path class="tr-p" d="${pts(0, p)}"/>` : ''}
    <path class="tr-f ${p >= 1 ? 'on' : ''}" d="M${x1} ${y1}v-22l15 5.500-15 5.500"/>${ms.map((m, i) => { const x = trailX(at(i)).toFixed(1), y = trailY(at(i)).toFixed(1); return `<g class="tr-s ${m.d ? 'on' : ''} ${i === cur ? 'cur' : ''}" data-act="ms-toggle" data-id="${g.id}" data-m="${m.id}" data-tip="${esc(m.t)}"><circle class="hit" cx="${x}" cy="${y}" r="${n > 9 ? 11 : 15}"/><circle cx="${x}" cy="${y}" r="${big}"/></g>`; }).join('')}
    ${n ? '' : `<circle class="tr-w" cx="${trailX(p).toFixed(1)}" cy="${trailY(p).toFixed(1)}" r="7"/>`}</svg>`;
}
ACT['goal-step'] = el => { const g = R(el.dataset.id); if (!g) return false; const p = clamp((g.p || 0) + +el.dataset.v, 0, 100); upd(g.id, { p }); if (p === 100) toast('That is 100%. Mark the goal as achieved?'); };
function goalCard(g) {
  const p = goalP(g), ms = g.ms || [], next = ms.find(m => !m.d), x = g.due ? diffDays(g.due) : null;
  const due = x == null ? '' : x < 0 ? `${plural(-x, 'day')} over` : x === 0 ? 'due today' : `${plural(x, 'day')} left`;
  return `<article class="gc" style="--c:${areaCol(g.cat)}" data-act="goal-open" data-id="${g.id}">
    <header><span class="gc-i">${svgI(GICO[g.cat] || GICO.Skills)}</span><div><b>${esc(g.n)}</b><small>${esc(g.cat || '')}${due ? ` · <em class="${x < 0 ? 'over' : ''}">${due}</em>` : ''}</small></div><strong>${p}<i>%</i></strong></header>
    ${trail(g)}
    ${next ? `<button class="gc-n" data-act="ms-toggle" data-id="${g.id}" data-m="${next.id}"><i></i><span><small>Next step</small>${esc(next.t)}</span></button>`
      : ms.length || p >= 100 ? `<button class="gc-n fin" data-act="goal-done" data-id="${g.id}"><i></i><span><small>Every step is done</small>Mark as achieved</span></button>`
      : `<div class="gc-m"><button class="btn" data-act="goal-step" data-id="${g.id}" data-v="-10" aria-label="Less progress">−</button><span>Move it by hand</span><button class="btn" data-act="goal-step" data-id="${g.id}" data-v="10" aria-label="More progress">+</button></div>`}
  </article>`;
}
function habitBtn(h, k) {
  const on = h.days && h.days[k], tg = h.target || 7, wk = habitWeek(h, k), s = habitStreak(h), c = 2 * Math.PI * 34;
  return `<button class="hb ${on ? 'on' : ''}" style="--c:${habCol(h)}" data-act="habit-day" data-id="${h.id}" data-k="${k}" aria-pressed="${!!on}"><span class="hb-r"><svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="34"/><circle class="p" cx="38" cy="38" r="34" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - Math.min(1, wk / tg))).toFixed(1)}"/></svg><i>${on ? svgI('<path d="M6 12.500l4 4L18 8"/>') : esc((h.n || '·').trim()[0].toUpperCase())}</i></span><b>${esc(h.n)}</b><small>${s.n > 1 ? `${plural(s.n, s.unit)} in a row` : `${wk} of ${tg} this week`}</small></button>`;
}
function habitHeat(h) {
  const k = today(), ws = addDays(weekStart(k), -77), ks = Object.keys(h.days || {}).sort(); let best = 0, run = 0, prev = null; ks.forEach(d => { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  return `<div class="hdetail" style="--c:${habCol(h)}"><div class="heat"><div class="hrowlab">${WL.map((x, i) => `<span>${i % 2 ? '' : x}</span>`).join('')}</div>${[...Array(12)].map((_, w) => `<div class="hcol">${[...Array(7)].map((_, d) => { const day = addDays(ws, w * 7 + d), on = h.days && h.days[day]; return `<i class="${day > k ? 'fut' : on ? 'on' : ''}" ${day > k ? '' : `data-act="habit-day" data-id="${h.id}" data-k="${day}"`} data-tip="${fmtDate(day)}${on ? ' · done' : ''}"></i>`; }).join('')}</div>`).join('')}</div>
    <div class="hstats"><div><b>${habitRate(h)}%</b><span>of target, 30 days</span></div><div><b>${streakTxt(h)}</b><span>current streak</span></div><div><b>${best}</b><span>best run (days)</span></div><div><b>${ks.length}</b><span>times in total</span></div></div></div>`;
}
ACT['habit-col'] = el => { upd(el.dataset.id, { c: el.dataset.v }); };
VIEWS.goals = {
  html() {
    const gs = activeGoals(), ach = all('goal').filter(g => g.done).sort((a, b) => b.doneAt - a.doneAt), hs = habits(), k = today(), d7 = [...Array(7)].map((_, i) => addDays(k, i - 6)), n = hs.filter(h => h.days && h.days[k]).length;
    const wkDone = hs.reduce((a, h) => a + Math.min(h.target || 7, habitWeek(h)), 0), wkGoal = hs.reduce((a, h) => a + (h.target || 7), 0);
    return `<div class="gp">
      <section class="card gp-t"><div class="ch"><h2>Habits today</h2><span class="meta">${hs.length ? n === hs.length ? 'every one done' : `${n} of ${hs.length} done` : ''}</span></div>
        <div class="hbs">${hs.map(h => habitBtn(h, k)).join('') || empty('Add a habit on the right. It becomes a button here.')}</div></section>
      <section class="card gp-g g-goals"><div class="ch"><h2>Goals</h2><span class="meta">${gs.length} active${ach.length ? ` · ${ach.length} achieved` : ''}</span></div>
        <div class="list" data-scroll="gp-g"><div class="gcs">${gs.map(goalCard).join('')}</div>${gs.length ? '' : `<div class="tk0"><b>What do you want to reach?</b><small>Write it below. Then add a few small steps, and the trail draws itself.</small></div>`}
          ${ach.length ? `<button class="more" data-act="goals-achieved">${L.gAch ? 'Hide' : 'Show'} achieved (${ach.length})</button>${L.gAch ? `<div class="ach">${ach.map(g => `<button class="achip" data-act="goal-open" data-id="${g.id}" style="--c:${areaCol(g.cat)}">${esc(g.n)} <small>${fmtDate(keyOf(g.doneAt), { day: false })}</small></button>`).join('')}</div>` : ''}` : ''}</div>
        <form class="adder" data-form="goal-add"><input id="inGoal" data-quick placeholder="A new goal…" autocomplete="off" aria-label="New goal"><select aria-label="Area">${GCATS.map(c => `<option>${c}</option>`).join('')}</select><button class="plus" aria-label="Add goal">+</button></form></section>
      <section class="card gp-w g-habits"><div class="ch"><h2>Last seven days</h2><span class="meta">week ${wkGoal ? Math.round(wkDone / wkGoal * 100) : 0}%</span></div>
        <div class="list" data-scroll="gp-w"><div class="hw hw-h"><span></span>${d7.map(d => `<span class="${d === k ? 'td' : ''}">${DS[parseKey(d).getDay()]}<small>${parseKey(d).getDate()}</small></span>`).join('')}</div>
          ${hs.map(h => `<div class="hw" style="--c:${habCol(h)}"><button class="hw-n" data-act="habit-open" data-id="${h.id}"><b>${esc(h.n)}</b><small>${(h.target || 7) === 7 ? 'daily' : h.target + '× week'}</small></button>${d7.map(d => `<button class="hcell ${h.days && h.days[d] ? 'on' : ''} ${d === k ? 'td' : ''}" data-act="habit-day" data-id="${h.id}" data-k="${d}" data-tip="${fmtDate(d)}" aria-label="${esc(h.n)} on ${fmtDate(d)}"></button>`).join('')}</div>`).join('') || empty('Add a habit to start tracking.')}</div>
        <form class="adder" data-form="habit-add"><input id="inHabit" placeholder="A new habit…" autocomplete="off" aria-label="New habit"><select aria-label="Target">${[7, 6, 5, 4, 3, 2, 1].map(x => `<option value="${x}">${x === 7 ? 'Daily' : x + '× week'}</option>`).join('')}</select><button class="plus" aria-label="Add habit">+</button></form></section></div>`;
  }
};
