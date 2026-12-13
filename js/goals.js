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
ACT['habit-sel'] = el => { L.habitSel = el.dataset.id; saveL(); };
ACT['habit-open'] = el => openDrawer('habit', el.dataset.id);
FORM['habit-add'] = f => {
  const n = f.querySelector('input').value.trim(), target = +f.querySelector('select').value || 7;
  if (!n) return false;
  add('habit', { n, target, days: {}, order: Date.now() });
  f.querySelector('input').value = '';
};
INPUT['habit-name'] = el => later('hn' + el.dataset.id, () => { const v = el.value.trim(); if (v) upd(el.dataset.id, { n: v }); });
CHANGE['habit-target'] = el => { upd(el.dataset.id, { target: +el.value }); };
ACT['habit-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast(`Habit “${r.n}” deleted`, () => { restore(r); render(false); }); return false; };
DRAWERS.habit = id => {
  const h = R(id); if (!h) return null;
  const total = Object.keys(h.days || {}).length;
  return drHead('Habit', `${total} times so far · ${habitRate(h)}% of target in 30 days`) + `
  <label class="fl">Name<input id="dHab" data-in="habit-name" data-id="${h.id}" value="${esc(h.n)}" autocomplete="off"></label>
  <label class="fl">Target<select data-ch="habit-target" data-id="${h.id}">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}" ${(h.target || 7) === n ? 'selected' : ''}>${n === 7 ? 'Every day' : n + '× a week'}</option>`).join('')}</select></label>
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
  if (!g.done) { closeDrawer(); toast(`Goal achieved: ${g.n}`); return false; }
};
ACT['goal-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Goal deleted', () => { restore(r); render(false); }); return false; };
ACT['goals-achieved'] = () => { L.gAch = !L.gAch; saveL(); };
DRAWERS.goal = id => {
  const g = R(id); if (!g) return null;
  const ms = g.ms || [], p = goalP(g);
  return drHead(g.done ? 'Achieved goal' : 'Goal', g.done ? `Achieved ${fmtDate(keyOf(g.doneAt))}` : `Started ${fmtDate(keyOf(g.created || Date.now()))}`) + `
  <div class="g-hero">${ring(p, 84, 7, p + '%')}<div><label class="fl">Goal<input id="dGoal" data-in="goal-name" data-id="${g.id}" value="${esc(g.n)}" autocomplete="off"></label></div></div>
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

/* ---------- Goals tab ---------- */
function goalCard(g) {
  const p = goalP(g), ms = g.ms || [], next = ms.find(m => !m.d);
  const x = g.due ? diffDays(g.due) : null;
  const dueTxt = x == null ? '' : x < 0 ? `<span class="late">${plural(-x, 'day')} over</span>` : x === 0 ? '<span class="late">due today</span>' : `${plural(x, 'day')} left`;
  return `<button class="gcard" data-act="goal-open" data-id="${g.id}">
    ${ring(p, 58, 5, p + '%')}
    <div class="gi"><small>${esc(g.cat || '')}${dueTxt ? ' · ' + dueTxt : ''}</small><b>${esc(g.n)}</b>
    <span>${next ? 'Next: ' + esc(next.t) : ms.length ? 'All milestones done' : 'No milestones yet'}</span></div>
  </button>`;
}
VIEWS.goals = {
  html() {
    const gs = activeGoals(), ach = all('goal').filter(g => g.done).sort((a, b) => b.doneAt - a.doneAt);
    const hs = habits(), k = today(), d7 = [...Array(7)].map((_, i) => addDays(k, i - 6));
    if (!L.habitSel || !hs.some(h => h.id === L.habitSel)) L.habitSel = hs[0] ? hs[0].id : '';
    const sel = hs.find(h => h.id === L.habitSel);
    const wkDone = hs.reduce((a, h) => a + Math.min(h.target || 7, habitWeek(h)), 0), wkGoal = hs.reduce((a, h) => a + (h.target || 7), 0);
    const rows = hs.map(h => {
      const wk = habitWeek(h), tg = h.target || 7;
      return `<div class="hrow ${h.id === L.habitSel ? 'sel' : ''}">
        <button class="hname" data-act="habit-sel" data-id="${h.id}"><b>${esc(h.n)}</b><small>${tg === 7 ? 'daily' : tg + '× week'} · streak ${streakTxt(h)}</small></button>
        <div class="hwk"><i><i style="width:${Math.min(100, wk / tg * 100)}%"></i></i><span>${wk}/${tg}</span></div>
        ${d7.map(d => `<button class="hcell ${h.days && h.days[d] ? 'on' : ''} ${d === k ? 'td' : ''}" data-act="habit-day" data-id="${h.id}" data-k="${d}" title="${fmtDate(d)}" aria-label="${esc(h.n)} on ${fmtDate(d)}"></button>`).join('')}
        <button class="x" data-act="habit-open" data-id="${h.id}" title="Edit habit" aria-label="Edit habit">⋯</button>
      </div>`;
    }).join('');
    let heat = '';
    if (sel) {
      const ws = addDays(weekStart(k), -77);
      const cols = [...Array(12)].map((_, w) => `<div class="hcol">${[...Array(7)].map((_, d) => { const day = addDays(ws, w * 7 + d); return `<i class="${day > k ? 'fut' : sel.days && sel.days[day] ? 'on' : ''}" title="${fmtDate(day)}"></i>`; }).join('')}</div>`).join('');
      const total = Object.keys(sel.days || {}).length;
      let best = 0; { let run = 0; const ks = Object.keys(sel.days || {}).sort(); let prev = null; ks.forEach(d => { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }); }
      heat = `<div class="hdetail"><div class="hd-h"><b>${esc(sel.n)}</b><span>last 12 weeks</span></div>
        <div class="heat"><div class="hrowlab">${['M', '', 'W', '', 'F', '', 'S'].map(x => `<span>${x}</span>`).join('')}</div>${cols}</div>
        <div class="hstats"><div><b>${habitRate(sel)}%</b><span>of target, 30 days</span></div><div><b>${streakTxt(sel)}</b><span>current streak</span></div><div><b>${best}</b><span>best run (days)</span></div><div><b>${total}</b><span>times in total</span></div></div></div>`;
    }
    return `<div class="goals-page">
      <section class="card g-goals">
        <div class="ch"><h2>Goals</h2><span class="meta">${gs.length} active · ${ach.length} achieved</span></div>
        <div class="ggrid" data-scroll="ggrid">${gs.map(goalCard).join('')}
          <form class="gcard gadd" data-form="goal-add"><input placeholder="New goal…" autocomplete="off" aria-label="New goal"><select aria-label="Area">${GCATS.map(c => `<option>${c}</option>`).join('')}</select><button class="plus" aria-label="Add goal">+</button></form>
        </div>
        ${ach.length ? `<button class="more" data-act="goals-achieved">${L.gAch ? 'Hide' : 'Show'} achieved (${ach.length})</button>${L.gAch ? `<div class="ach">${ach.map(g => `<button class="achip" data-act="goal-open" data-id="${g.id}">✓ ${esc(g.n)} <small>${fmtDate(keyOf(g.doneAt), { day: false })}</small></button>`).join('')}</div>` : ''}` : ''}
      </section>
      <section class="card g-habits">
        <div class="ch"><h2>Habits</h2><span class="meta">this week ${wkGoal ? Math.round(wkDone / wkGoal * 100) : 0}%</span></div>
        <div class="htable">
          <div class="hrow hhead"><span></span><span>week</span>${d7.map(d => `<span class="${d === k ? 'td' : ''}">${DS[parseKey(d).getDay()]}<small>${parseKey(d).getDate()}</small></span>`).join('')}<span></span></div>
          ${rows || empty('Add a habit to start tracking.')}
        </div>
        <form class="adder" data-form="habit-add"><input id="inHabit" placeholder="Add a habit…" autocomplete="off"><select aria-label="Target">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}">${n === 7 ? 'Daily' : n + '× week'}</option>`).join('')}</select><button class="plus" aria-label="Add habit">+</button></form>
        ${heat}
      </section>
    </div>`;
  }
};

/* ---------- home minis ---------- */
function habitsMini() {
  const hs = habits(), k = today(), done = hs.filter(h => h.days && h.days[k]).length;
  return `<section class="card mini m-habits">
    <div class="ch"><h2>Habits</h2><button class="link" data-act="go" data-v="goals">${done}/${hs.length} today →</button></div>
    <div class="hchips">${hs.map(h => `<button class="hchip ${h.days && h.days[k] ? 'on' : ''}" data-act="habit-day" data-id="${h.id}" data-k="${k}"><i></i><span>${esc(h.n)}</span><small>${streakTxt(h)}</small></button>`).join('') || empty('No habits yet.')}</div>
  </section>`;
}
function goalsMini() {
  const gs = activeGoals().slice(0, 4);
  return `<section class="card mini m-goals">
    <div class="ch"><h2>Goals</h2><button class="link" data-act="go" data-v="goals">All goals →</button></div>
    ${gs.map(g => { const p = goalP(g); return `<button class="gmini" data-act="goal-open" data-id="${g.id}"><span>${esc(g.n)}</span><b>${p}%</b><i><i style="width:${p}%"></i></i></button>`; }).join('') || empty('No goals yet.')}
  </section>`;
}
