'use strict';
/* ==========================================================================
   BODY — per-day record fields: water(ml) bed wake sleepH sleepQ(1-5) steps weight energy(1-5)
   workout: { date, kind, min, note }
   ========================================================================== */
const WKINDS = ['Gym', 'Run', 'Bike', 'Swim', 'Walk', 'Sport', 'Yoga', 'Stretch', 'Other'];
const QUALITY = ['Awful', 'Poor', 'Okay', 'Good', 'Great'];
const sleepHours = (bed, wake) => { if (!bed || !wake) return null; let m = toMin(wake) - toMin(bed); if (m <= 0) m += 1440; return Math.round(m / 6) / 10; };
const workoutsOn = k => all('wo').filter(w => w.date === k);

ACT.water = el => {
  const k = el.dataset.k || today(), d = DAY(k), cur = d.water || 0;
  const v = Math.max(0, cur + (+el.dataset.d));
  setDay(k, { water: v });
  const goal = SET().waterGoal;
  if (cur < goal && v >= goal) toast('Water goal reached');
};
INPUT['day-num'] = el => {
  const k = el.dataset.k || today(), f = el.dataset.f, raw = el.value.trim();
  let v = raw === '' ? null : parseFloat(raw.replace(',', '.').replace(/\s/g, ''));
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
  const kEl = f.querySelector('input[name=wok]:checked'), kind = kEl ? kEl.value : 'Gym';
  const min = +$('#woMin', f).value, note = $('#woNote', f).value.trim(), date = $('#woDate', f).value || today();
  if (!(min >= 1 && min <= 600)) { toast('How many minutes? (1–600)'); $('#woMin', f).focus(); return false; }
  add('wo', { date, kind, min, note });
  L.woKind = kind; saveL();
  toast(`${kind} · ${dur(min)} logged`);
};
ACT['wo-min'] = el => { const i = $('#woMin'); if (i) { i.value = el.dataset.v; i.focus(); } return false; };
ACT['wo-del'] = el => { const r = remove(el.dataset.id); if (r) toast('Workout deleted', () => { restore(r); render(false); }); };
ACT['body-day'] = el => { const v = +el.dataset.v, cur = L.bodyDay && L.bodyDay <= today() ? L.bodyDay : today(); L.bodyDay = v === 0 ? today() : addDays(cur, v) > today() ? today() : addDays(cur, v); saveL(); };
ACT['b-chart'] = el => { L.bChart = el.dataset.v; saveL(); };

// signal-style 1–5 picker (energy, sleep quality): taller bar = more
const charge = (k, f, v, labels, big = '') => `<div class="charge ${big}" role="group" aria-label="${f}">${[1, 2, 3, 4, 5].map(i =>
  `<button class="${v && i <= v ? 'lit' : ''} ${v === i ? 'on' : ''}" style="--h:${30 + i * 14}%" data-act="day-scale" data-k="${k}" data-f="${f}" data-v="${i}" title="${labels[i - 1]}" aria-label="${labels[i - 1]}"></button>`).join('')}<span class="cw">${v ? labels[v - 1] : 'tap to set'}</span></div>`;
const rv = (b, s) => `<em class="rv"><b>${b}</b><small>${s}</small></em>`;

VIEWS.body = {
  html() {
    const k = L.bodyDay && L.bodyDay <= today() ? L.bodyDay : today(), d = DAY(k), st = SET();
    const water = d.water || 0, steps = d.steps, sleepH = d.sleepH;
    const prevW = (() => { for (let i = 1; i <= 60; i++) { const x = DAY(addDays(k, -i)); if (x.weight) return x.weight; } return null; })();
    const wdelta = d.weight && prevW ? Math.round((d.weight - prevW) * 10) / 10 : null;
    const d60 = [...Array(60)].map((_, i) => addDays(k, i - 59)).map(x => DAY(x).weight || null);

    /* ---- chart ---- */
    const m = L.bChart || 'water';
    const d30 = [...Array(30)].map((_, i) => addDays(today(), i - 29)), D = d30.map(x => DAY(x));
    const lbl = d30.map((x, i) => i % 7 === 1 ? String(parseKey(x).getDate()) : '');
    const CH = { water: ['Water', 'water', st.waterGoal, v => num(v) + ' ml'], sleep: ['Sleep', 'sleepH', st.sleepGoal, v => dec(v, 1) + ' h'], steps: ['Steps', 'steps', st.stepsGoal, v => num(v)], weight: ['Weight', 'weight', 0, v => dec(v, 1) + ' kg'] };
    const [cName, cf, goal, fmt] = CH[m];
    const vals = D.map(x => x[cf] != null && x[cf] > 0 ? x[cf] : null), got = vals.filter(v => v != null);
    const tips = vals.map((v, i) => `${fmtDate(d30[i])}: ${v != null ? fmt(v) : '—'}`);
    let stats, chart;
    if (!got.length) {
      stats = '';
      chart = `<div class="chart-empty">${moonless(cName)}</div>`;
    } else if (m === 'weight') {
      const first = got[0], last = got[got.length - 1], ch = Math.round((last - first) * 10) / 10;
      stats = st4(['Latest', fmt(last)], ['Change', (ch > 0 ? '+' : '') + dec(ch, 1) + ' kg'], ['Lowest', fmt(Math.min(...got))], ['Highest', fmt(Math.max(...got))]);
      chart = line(vals, { h: '100%', tips }) + `<div class="bar-labels">${lbl.map(l => `<span>${l}</span>`).join('')}</div>`;
    } else {
      const avg = got.reduce((a, b) => a + b, 0) / got.length, hit = got.filter(v => v >= goal).length;
      stats = st4(['Average', fmt(avg)], ['Best', fmt(Math.max(...got))], ['On goal', `${hit} of ${got.length} days`], ['Goal', fmt(goal)]);
      chart = bars(vals.map(v => v || 0), { h: '100%', goal, goalLabel: 'goal', tips, hi: 29, labels: lbl });
    }

    /* ---- workouts ---- */
    const ws = weekStart(today());
    const wos = all('wo').sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
    const wk = [...Array(7)].map((_, i) => addDays(ws, i)), wkMins = wk.map(x => workoutsOn(x).reduce((a, w) => a + w.min, 0));
    const wkMin = wkMins.reduce((a, b) => a + b, 0), wkN = wos.filter(w => w.date >= ws).length, mx = Math.max(60, ...wkMins);
    const kindSel = L.woKind || 'Gym';

    return `<div class="body-page">
      <div class="b-head"><div class="daynav"><button class="ic" data-act="body-day" data-v="-1" aria-label="Previous day">‹</button><b>${k === today() ? 'Today' : fmtDate(k)}</b><button class="ic" data-act="body-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button>${k !== today() ? '<button class="pill" data-act="body-day" data-v="0">Back to today</button>' : ''}</div><button class="link" data-act="settings-open" data-sec="log">Cards and goals →</button></div>
      <div class="insts" style="--n:${Math.max(1, st.insts.length)}">
        ${st.insts.includes('water') ? `<section class="card inst">
          <div class="ch"><h2>Water</h2><span class="meta">goal ${num(st.waterGoal)} ml</span></div>
          <div class="inst-mid">${ring(water / st.waterGoal * 100, 112, 6, rv(num(water), 'ml'))}</div>
          <div class="inst-ctl"><button class="pill" data-act="water" data-k="${k}" data-d="-250" ${water ? '' : 'disabled'}>−250</button><button class="pill" data-act="water" data-k="${k}" data-d="250">+250</button><button class="pill" data-act="water" data-k="${k}" data-d="500">+500</button></div>
        </section>` : ''}
        ${st.insts.includes('sleep') ? `<section class="card inst">
          <div class="ch"><h2>Sleep</h2><span class="meta">goal ${st.sleepGoal} h</span></div>
          <div class="inst-mid">${ring((sleepH || 0) / st.sleepGoal * 100, 112, 6, rv(sleepH != null ? dec(sleepH, 1) : '—', 'hours'))}</div>
          <div class="inst-ctl col">
            <div class="tpair"><label>Bed<input type="time" data-ch="day-time" data-f="bed" data-k="${k}" value="${d.bed || ''}"></label><i>→</i><label>Woke<input type="time" data-ch="day-time" data-f="wake" data-k="${k}" value="${d.wake || ''}"></label></div>
            ${charge(k, 'sleepQ', d.sleepQ, QUALITY)}
          </div>
        </section>` : ''}
        ${st.insts.includes('steps') ? `<section class="card inst">
          <div class="ch"><h2>Steps</h2><span class="meta">goal ${num(st.stepsGoal)}</span></div>
          <div class="inst-mid">${ring((steps || 0) / st.stepsGoal * 100, 112, 6, rv(steps ? Math.round(steps / st.stepsGoal * 100) + '%' : '—', 'of goal'))}</div>
          <div class="inst-ctl"><input class="inst-in" id="bSteps" type="text" inputmode="numeric" data-in="day-num" data-f="steps" data-k="${k}" value="${steps != null ? steps : ''}" placeholder="Type today's steps" aria-label="Steps"></div>
        </section>` : ''}
        ${st.insts.includes('weight') ? `<section class="card inst">
          <div class="ch"><h2>Weight</h2><span class="meta">${wdelta != null ? `<span class="${wdelta > 0 ? 'up' : 'down'}">${wdelta > 0 ? '▲' : wdelta < 0 ? '▼' : ''} ${Math.abs(wdelta)} kg</span>` : prevW ? 'last ' + prevW + ' kg' : 'now and then'}</span></div>
          <div class="inst-mid wmid"><div class="wbig"><input id="bWeight" type="text" inputmode="decimal" data-in="day-num" data-f="weight" data-k="${k}" value="${d.weight != null ? d.weight : ''}" placeholder="—" aria-label="Weight in kg"><em>kg</em></div></div>
          <div class="inst-ctl spark">${d60.some(Boolean) ? line(d60, { h: 40 }) : '<small>Your trend line appears after a few entries.</small>'}</div>
        </section>` : ''}
        ${st.insts.includes('energy') ? `<section class="card inst">
          <div class="ch"><h2>Energy</h2><span class="meta">how you feel</span></div>
          <div class="inst-mid">${charge(k, 'energy', d.energy, ENERGY, 'big')}</div>
          <div class="inst-ctl"><small>Shared with your journal check-in.</small></div>
        </section>` : ''}
      </div>
      <section class="card b-chart">
        <div class="ch"><h2>Last 30 days</h2><div class="segs">${Object.entries(CH).map(([id, c]) => `<button class="seg ${m === id ? 'on' : ''}" data-act="b-chart" data-v="${id}">${c[0]}</button>`).join('')}</div></div>
        ${stats}
        <div class="chart-box">${chart}</div>
      </section>
      <section class="card b-work">
        <div class="ch"><h2>Workouts</h2><span class="meta">${plural(wkN, 'workout', 'workouts')} · ${dur(wkMin)} this week</span></div>
        <div class="wkstrip">${wk.map((x, i) => `<div class="wd ${x === today() ? 'td' : ''} ${x > today() ? 'fut' : ''}" data-tip="${fmtDate(x)}: ${wkMins[i] ? dur(wkMins[i]) : 'rest'}"><div><i style="height:${wkMins[i] / mx * 100}%"></i></div><span>${DAY3[parseKey(x).getDay()][0]}</span></div>`).join('')}</div>
        <form class="woform" data-form="wo-add">
          <div class="wokinds">${WKINDS.map(w => `<label class="wok"><input type="radio" name="wok" value="${w}" ${w === kindSel ? 'checked' : ''}><span>${w}</span></label>`).join('')}</div>
          <div class="worow"><input id="woMin" type="number" min="1" max="600" placeholder="Minutes" aria-label="Minutes">${[20, 30, 45, 60, 90].map(v => `<button type="button" class="pill" data-act="wo-min" data-v="${v}">${v}</button>`).join('')}</div>
          <div class="worow"><input id="woNote" placeholder="Note (optional)" autocomplete="off"><input id="woDate" type="date" value="${today()}" aria-label="Date"><button class="plus" aria-label="Log workout">+</button></div>
        </form>
        <div class="list" data-scroll="wo">${wos.slice(0, 60).map(w => `<div class="row"><span class="wk-k">${esc(w.kind)}</span><span class="t">${w.note ? esc(w.note) : ''}<small>${relDay(w.date)}</small></span><b>${dur(w.min)}</b><button class="x" data-act="wo-del" data-id="${w.id}" aria-label="Delete workout">×</button></div>`).join('') || empty('Nothing logged yet. Pick a type, minutes, then +.')}</div>
      </section>
    </div>`;
  }
};
const st4 = (...a) => `<div class="bstats">${a.map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`;
const moonless = n => `<b>No ${n.toLowerCase()} logged in the last 30 days</b><span>Log it in the card above and your month fills in here.</span>`;
