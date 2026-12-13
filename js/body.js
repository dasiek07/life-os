'use strict';
/* ==========================================================================
   BODY — per-day record fields: water(ml) bed wake sleepH sleepQ(1-5) steps weight energy(1-5)
   workout: { date, kind, min, note }
   ========================================================================== */
const WKINDS = ['Gym', 'Run', 'Bike', 'Swim', 'Walk', 'Sport', 'Yoga', 'Stretch', 'Other'];
const sleepHours = (bed, wake) => { if (!bed || !wake) return null; let m = toMin(wake) - toMin(bed); if (m <= 0) m += 1440; return Math.round(m / 6) / 10; };
const workoutsOn = k => all('wo').filter(w => w.date === k);

ACT.water = el => {
  const k = el.dataset.k || today(), d = DAY(k), cur = d.water || 0;
  let v;
  if (el.dataset.i != null) { const g = (+el.dataset.i + 1) * 250; v = cur === g ? g - 250 : g; }
  else v = Math.max(0, cur + (+el.dataset.d));
  setDay(k, { water: v });
  const goal = SET().waterGoal;
  if (cur < goal && v >= goal) toast('Water goal reached');
};
INPUT['day-num'] = el => {
  const k = el.dataset.k || today(), f = el.dataset.f, raw = el.value.trim();
  let v = raw === '' ? null : parseFloat(raw.replace(',', '.'));
  if (v != null && isNaN(v)) return;
  if (v != null) v = f === 'steps' ? Math.max(0, Math.round(v)) : Math.max(0, Math.round(v * 10) / 10);
  later('dn' + k + f, () => setDay(k, { [f]: v }));
};
CHANGE['day-time'] = el => {
  const k = el.dataset.k || today(), d = DAY(k), f = { [el.dataset.f]: el.value || '' };
  const bed = el.dataset.f === 'bed' ? el.value : d.bed, wake = el.dataset.f === 'wake' ? el.value : d.wake;
  const h = sleepHours(bed, wake); if (h != null) f.sleepH = h;
  setDay(k, f);
};
ACT['day-scale'] = el => {
  const k = el.dataset.k || today(), f = el.dataset.f, v = +el.dataset.v, d = DAY(k);
  setDay(k, { [f]: d[f] === v ? null : v });
};
FORM['wo-add'] = f => {
  const kind = $('#woKind', f).value, min = +$('#woMin', f).value, note = $('#woNote', f).value.trim(), date = $('#woDate', f).value || today();
  if (!(min >= 1 && min <= 600)) { toast('How many minutes? (1–600)'); return false; }
  add('wo', { date, kind, min, note });
  L.woKind = kind; saveL();
  $('#woMin', f).value = ''; $('#woNote', f).value = '';
  toast(`${kind} · ${dur(min)} logged`);
};
ACT['wo-del'] = el => { const r = remove(el.dataset.id); if (r) toast('Workout deleted', () => { restore(r); render(false); }); };

function glasses(k, water, goal) {
  const n = Math.max(8, Math.ceil(goal / 250));
  return `<div class="glasses">${[...Array(n)].map((_, i) => `<button class="${water >= (i + 1) * 250 ? 'on' : ''}" data-act="water" data-k="${k}" data-i="${i}" aria-label="${(i + 1) * 250} ml"></button>`).join('')}</div>`;
}
const scale = (k, f, v, labels) => `<div class="scale">${[1, 2, 3, 4, 5].map(i => `<button class="${v === i ? 'on' : ''} ${v && i <= v ? 'lit' : ''}" data-act="day-scale" data-k="${k}" data-f="${f}" data-v="${i}" title="${labels[i - 1]}">${i}</button>`).join('')}</div>`;

VIEWS.body = {
  html() {
    const k = L.bodyDay && L.bodyDay <= today() ? L.bodyDay : today(), d = DAY(k), st = SET();
    const water = d.water || 0, steps = d.steps, sleepH = d.sleepH;
    const prevW = (() => { for (let i = 1; i <= 30; i++) { const x = DAY(addDays(k, -i)); if (x.weight) return x.weight; } return null; })();
    const wdelta = d.weight && prevW ? Math.round((d.weight - prevW) * 10) / 10 : null;
    const d30 = [...Array(30)].map((_, i) => addDays(today(), i - 29)), D = d30.map(x => DAY(x));
    const tips = (f, u) => D.map((x, i) => `${fmtDate(d30[i])}: ${x[f] != null ? x[f] + u : '—'}`);
    const avg = f => { const v = D.map(x => x[f]).filter(x => x != null && x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const ws = weekStart(today());
    const wos = all('wo').sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
    const wkMin = wos.filter(w => w.date >= ws).reduce((a, w) => a + w.min, 0), wkN = wos.filter(w => w.date >= ws).length;
    const moN = wos.filter(w => monthKey(w.date) === monthKey(today())).length;
    const lbl = i => i % 7 === 6 ? String(parseKey(d30[i]).getDate()) : '';
    return `<div class="body-page">
      <section class="card b-today">
        <div class="ch"><h2>${k === today() ? 'Today' : fmtDate(k)}</h2><div class="daynav"><button class="ic" data-act="body-day" data-v="-1" aria-label="Previous day">‹</button>${k !== today() ? '<button class="ic" data-act="body-day" data-v="0">Today</button>' : ''}<button class="ic" data-act="body-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button><button class="link" data-act="settings-open">Targets</button></div></div>
        <div class="metrics">
          <div class="mt mt-water"><span>Water</span><b>${num(water)}<small> / ${num(st.waterGoal)} ml</small></b>${glasses(k, water, st.waterGoal)}<div class="mt-btns"><button class="pill" data-act="water" data-k="${k}" data-d="-250">−250</button><button class="pill" data-act="water" data-k="${k}" data-d="250">+250</button><button class="pill" data-act="water" data-k="${k}" data-d="500">+500</button></div></div>
          <div class="mt mt-sleep"><span>Sleep · last night</span><b>${sleepH != null ? dec(sleepH, 1) : '—'}<small> / ${st.sleepGoal} h</small></b>
            <div class="frow"><label class="fl sm">Bed<input type="time" data-ch="day-time" data-f="bed" data-k="${k}" value="${d.bed || ''}"></label><label class="fl sm">Woke<input type="time" data-ch="day-time" data-f="wake" data-k="${k}" value="${d.wake || ''}"></label></div>
            <span class="lab">Quality</span>${scale(k, 'sleepQ', d.sleepQ, ['Awful', 'Poor', 'Okay', 'Good', 'Great'])}</div>
          <div class="mt"><span>Steps</span><input class="big-in" id="bSteps" type="text" inputmode="numeric" data-in="day-num" data-f="steps" data-k="${k}" value="${steps != null ? steps : ''}" placeholder="0">
            <i class="mbar2"><i style="width:${clamp((steps || 0) / st.stepsGoal * 100, 0, 100)}%"></i></i><small>${steps ? Math.round(steps / st.stepsGoal * 100) + '% of ' + num(st.stepsGoal) : 'goal ' + num(st.stepsGoal)}</small></div>
          <div class="mt"><span>Weight</span><div class="inl-in"><input class="big-in" id="bWeight" type="text" inputmode="decimal" data-in="day-num" data-f="weight" data-k="${k}" value="${d.weight != null ? d.weight : ''}" placeholder="—"><em>kg</em></div>
            <small>${wdelta != null ? (wdelta > 0 ? '+' : '') + wdelta + ' kg vs last entry' : prevW ? 'last: ' + prevW + ' kg' : 'log it now and then'}</small></div>
          <div class="mt"><span>Energy</span><b>${d.energy ? ['Drained', 'Low', 'Okay', 'Good', 'Charged'][d.energy - 1] : '—'}</b>${scale(k, 'energy', d.energy, ['Drained', 'Low', 'Okay', 'Good', 'Charged'])}</div>
        </div>
      </section>
      <section class="card b-charts">
        <div class="ch"><h2>Last 30 days</h2><span class="meta">averages on days you logged</span></div>
        <div class="charts">
          <div class="chart"><div class="sub-h">Water <small>avg ${avg('water') ? num(avg('water')) + ' ml' : '—'}</small></div>${bars(D.map(x => x.water || 0), { h: 80, goal: st.waterGoal, tips: tips('water', ' ml'), hi: 29, labels: d30.map((x, i) => lbl(i)) })}</div>
          <div class="chart"><div class="sub-h">Sleep <small>avg ${avg('sleepH') ? dec(avg('sleepH'), 1) + ' h' : '—'}</small></div>${bars(D.map(x => x.sleepH || 0), { h: 80, goal: st.sleepGoal, tips: tips('sleepH', ' h'), hi: 29, labels: d30.map((x, i) => lbl(i)) })}</div>
          <div class="chart"><div class="sub-h">Steps <small>avg ${avg('steps') ? num(avg('steps')) : '—'}</small></div>${bars(D.map(x => x.steps || 0), { h: 80, goal: st.stepsGoal, tips: tips('steps', ''), hi: 29, labels: d30.map((x, i) => lbl(i)) })}</div>
          <div class="chart"><div class="sub-h">Weight <small>${avg('weight') ? dec(avg('weight'), 1) + ' kg avg' : ''}</small></div>${line(D.map(x => x.weight || null), { h: 80, tips: tips('weight', ' kg') })}<div class="bar-labels">${d30.map((x, i) => `<span>${lbl(i)}</span>`).join('')}</div></div>
        </div>
      </section>
      <section class="card b-work">
        <div class="ch"><h2>Workouts</h2><span class="meta">${wkN} this week · ${dur(wkMin)} · ${moN} this month</span></div>
        <form class="adder wrap2" data-form="wo-add"><select id="woKind" aria-label="Type">${WKINDS.map(w => `<option ${L.woKind === w ? 'selected' : ''}>${w}</option>`).join('')}</select><input id="woMin" type="number" min="1" max="600" placeholder="min" aria-label="Minutes"><input id="woNote" placeholder="Note (optional)" autocomplete="off"><input id="woDate" type="date" value="${today()}" aria-label="Date"><button class="plus" aria-label="Log workout">+</button></form>
        <div class="list" data-scroll="wo">${wos.slice(0, 60).map(w => `<div class="row"><span class="wk-k">${esc(w.kind)}</span><span class="t">${w.note ? esc(w.note) : ''}<small>${relDay(w.date)}</small></span><b>${dur(w.min)}</b><button class="x" data-act="wo-del" data-id="${w.id}" aria-label="Delete workout">×</button></div>`).join('') || empty('Log your first workout above.')}</div>
      </section>
    </div>`;
  }
};
ACT['body-day'] = el => { const v = +el.dataset.v, cur = L.bodyDay && L.bodyDay <= today() ? L.bodyDay : today(); L.bodyDay = v === 0 ? today() : addDays(cur, v) > today() ? today() : addDays(cur, v); saveL(); };

/* ---------- home mini ---------- */
function bodyMini() {
  const k = today(), d = DAY(k), st = SET(), water = d.water || 0;
  return `<section class="card mini m-body">
    <div class="ch"><h2>Body</h2><button class="link" data-act="go" data-v="body">Open →</button></div>
    <div class="mb-row"><span>Water</span><b>${num(water)}<small> / ${num(st.waterGoal)} ml</small></b></div>
    ${glasses(k, water, st.waterGoal)}
    <div class="mb-stats"><div><span>Sleep</span><b>${d.sleepH != null ? dec(d.sleepH, 1) + ' h' : '—'}</b></div><div><span>Steps</span><b>${d.steps ? num(d.steps) : '—'}</b></div><div><span>Workout</span><b>${workoutsOn(k).length ? dur(workoutsOn(k).reduce((a, w) => a + w.min, 0)) : '—'}</b></div></div>
  </section>`;
}
