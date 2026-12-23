'use strict';
/* ==========================================================================
   JOURNAL — one line a day + mood (0-4) + energy + tags, stored on the day record
   Mood is shown as a moon phase: new moon (awful) … full moon (great)
   ========================================================================== */
const MOODS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const MOON_F = [0, 0.22, 0.5, 0.78, 1];
const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
const PROMPTS = ['What made today worth remembering?', 'One thing you learned today?', 'What are you grateful for today?', 'What drained you, what charged you?', 'If today had a title, what would it be?', 'What did you do that future you will thank you for?', 'What surprised you today?', 'Who made today better?', 'What would you do differently?', 'What are you looking forward to?', 'What felt easy today?', 'What did you finally do?', 'What is on your mind right now?'];
const promptFor = k => PROMPTS[Math.abs(Math.floor(parseKey(k) / 864e5) + (L.jShift || 0)) % PROMPTS.length];
ACT['j-shift'] = () => { L.jShift = (L.jShift || 0) + 1; saveL(); };
INPUT['j-search'] = el => { L.jq = el.value; saveL(); render(false); };
ACT['j-edit'] = el => { L.jDay = el.dataset.k; saveL(); go('journal'); return false; };

// a moon lit by fraction f (0 = new, 1 = full), waxing from the right
function moon(f, s = 44) {
  const c = s / 2, r = s / 2 - 1.5;
  let lit = '';
  if (f >= 0.999) lit = `<circle class="lit" cx="${c}" cy="${c}" r="${r}"/>`;
  else if (f > 0.001) {
    const rx = (Math.abs(1 - 2 * f) * r).toFixed(2);
    lit = `<path class="lit" d="M${c} ${c - r}A${r} ${r} 0 0 1 ${c} ${c + r}A${rx} ${r} 0 0 ${f < 0.5 ? 0 : 1} ${c} ${c - r}Z"/>`;
  }
  return `<svg class="moon" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle class="dark" cx="${c}" cy="${c}" r="${r}"/>${lit}<circle class="rim" cx="${c}" cy="${c}" r="${r}"/></svg>`;
}
const moodBtn = (i, cur, k) => `<button class="mo ${cur === i ? 'on' : ''}" data-act="mood" data-k="${k}" data-v="${i}" aria-label="Mood: ${MOODS[i]}" aria-pressed="${cur === i}">${moon(MOON_F[i])}<span>${MOODS[i]}</span></button>`;

function checkStreak() {
  const has = k => { const d = DAY(k); return d.mood != null || (d.line && d.line.trim()); };
  let k = today(), n = 0; if (!has(k)) k = addDays(k, -1);
  while (has(k) && n < 3650) { n++; k = addDays(k, -1); }
  return n;
}

ACT.mood = el => {
  const k = el.dataset.k || today(), v = +el.dataset.v, d = DAY(k);
  setDay(k, { mood: d.mood === v ? null : v, moodAt: Date.now() });
};
INPUT['j-line'] = el => {
  const k = el.dataset.k || today();
  const s = document.querySelector('.j-today .saved'), n = document.querySelector('.j-today .jcount');
  if (s) s.textContent = 'saving…'; if (n) n.textContent = `${el.value.length}/280`;
  later('jl' + k, () => { setDay(k, { line: el.value, lineAt: Date.now() }); const c2 = document.querySelector('.j-today .saved'); if (c2) c2.textContent = 'saved'; });
};
ACT['j-tag'] = el => {
  const k = el.dataset.k || today(), t = el.dataset.v, d = DAY(k), tags = new Set(d.tags || []);
  tags.has(t) ? tags.delete(t) : tags.add(t);
  setDay(k, { tags: [...tags] });
};
ACT['j-day'] = el => { const v = +el.dataset.v, c = L.jDay && L.jDay <= today() ? L.jDay : today(); L.jDay = v === 0 ? today() : addDays(c, v) > today() ? today() : addDays(c, v); saveL(); };
ACT['j-year'] = el => { L.jYear = (L.jYear || new Date().getFullYear()) + (+el.dataset.v); saveL(); };
let jMore = 40;
ACT['j-more'] = () => { jMore += 80; };
let yCache = { sig: '', grid: '' };
ACT['open-cell'] = (el, e) => { const c = e.target.closest('[data-k]'); return c && c.dataset.k <= today() ? ACT['open-day'](c) : false; };
const dayTip = k => { const x = R('day:' + k); return `${fmtDate(k)}${x && x.mood != null ? ' · ' + MOODS[x.mood] : ''}${x && x.line ? ' — ' + x.line.slice(0, 80) : ''}`; };
ACT['open-day'] = el => { L.vDay = el.dataset.k; L.vMode = 'day'; saveL(); go('vault'); return false; };

VIEWS.journal = {
  html() {
    const k = L.jDay && L.jDay <= today() ? L.jDay : today(), d = DAY(k), yr = L.jYear || new Date().getFullYear();
    const days = all('day');
    const byDate = {}; days.forEach(x => { byDate[x.date] = x; });
    // year in pixels
    const sig = yr + today() + days.length + days.reduce((a, x) => Math.max(a, x.u || 0), 0);
    if (yCache.sig !== sig) {
    let grid = '<div class="yp-h"><span></span>' + MON3.map(m => `<span>${m[0]}</span>`).join('') + '</div>';
    for (let dd = 1; dd <= 31; dd++) {
      grid += `<div class="yp-r"><span>${dd % 5 === 0 || dd === 1 ? dd : ''}</span>`;
      for (let mo = 0; mo < 12; mo++) {
        if (dd > daysInMonth(yr, mo)) { grid += '<i class="no"></i>'; continue; }
        const key = `${yr}-${pad(mo + 1)}-${pad(dd)}`, x = byDate[key];
        const cls = key > today() ? 'fut' : x && x.mood != null ? 'm' + x.mood : x && x.line ? 'ln' : '';
        grid += `<i class="${cls}${key === today() ? ' td' : ''}" data-k="${key}" data-tip="day"></i>`;
      }
      grid += '</div>';
    }
    yCache = { sig, grid }; }
    // 30-day mood
    const d30 = [...Array(30)].map((_, i) => addDays(today(), i - 29));
    const moods = d30.map(x => byDate[x] && byDate[x].mood != null ? byDate[x].mood : null);
    const mv = moods.filter(x => x != null), avg = mv.length ? mv.reduce((a, b) => a + b, 0) / mv.length : null;
    const tagCount = {}, tagMood = {};
    days.filter(x => diffDays(x.date) >= -90).forEach(x => (x.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; if (x.mood != null) (tagMood[t] = tagMood[t] || []).push(x.mood); }));
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const wdMood = [0, 1, 2, 3, 4, 5, 6].map(w => { const v = days.filter(x => x.mood != null && parseKey(x.date).getDay() === w).map(x => x.mood); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
    // entries + on this day
    const lines = days.filter(x => x.line && x.line.trim()).sort((a, b) => b.date.localeCompare(a.date));
    const md = k.slice(5), otd = lines.filter(x => x.date !== k && (x.date.slice(5) === md || (x.date.slice(8) === k.slice(8) && diffDays(x.date, k) <= -28)));
    const entry = x => `<button class="jentry" data-act="open-day" data-k="${x.date}"><span class="jd">${x.mood != null ? moon(MOON_F[x.mood], 16) : ''}${fmtDate(x.date)}</span><span class="jt">${esc(x.line)}</span></button>`;
    const jq = (L.jq || '').trim().toLowerCase();
    const prev = byDate[addDays(k, -1)], streak = checkStreak();
    const lineLen = (d.line || '').length;
    return `<div class="journal-page">
    <div class="jcol">
      <section class="card j-today ${d.mood != null ? 'has-mood' : ''}">
        <div class="ch"><h2>${k === today() ? 'Today' : fmtDate(k)}</h2>
          <div class="daynav">${streak > 1 && k === today() ? `<span class="meta">${streak}-day streak</span>` : ''}<button class="ic" data-act="j-day" data-v="-1" aria-label="Previous day">‹</button>${k !== today() ? '<button class="ic" data-act="j-day" data-v="0">Today</button>' : ''}<button class="ic" data-act="j-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div></div>
        <div class="moons">${[0, 1, 2, 3, 4].map(i => moodBtn(i, d.mood, k)).join('')}</div>
        ${SET().prompts ? `<div class="jpr"><label class="jprompt" for="jLine">${esc(promptFor(k))}</label><button class="ic" data-act="j-shift" title="Another question" aria-label="Another question">↻</button></div>` : ''}
        <textarea id="jLine" class="jwrite" data-in="j-line" data-k="${k}" rows="2" maxlength="280" placeholder="One honest sentence is enough.">${esc(d.line || '')}</textarea>
        <div class="jmeta"><span class="saved">${d.line ? 'saved' : ''}</span><span class="jcount">${lineLen}/280</span></div>
        <div class="jrow"><span class="jlab">Energy</span>${charge(k, 'energy', d.energy, ENERGY)}</div>
        <div class="jrow top"><span class="jlab">About</span><div class="tags">${[...new Set([...SET().jtags, ...(d.tags || [])])].map(t => `<button class="tg ${(d.tags || []).includes(t) ? 'on' : ''}" data-act="j-tag" data-k="${k}" data-v="${t}">${t}</button>`).join('')}</div></div>
        ${prev && prev.line ? `<button class="jprev" data-act="open-day" data-k="${prev.date}"><span>${k === today() ? 'Yesterday' : 'Day before'}</span><i>${esc(prev.line)}</i></button>` : ''}
      </section>
      <section class="card j-trend">
        <div class="ch"><h2>Last 30 days</h2><span class="meta">${avg != null ? 'mostly ' + MOODS[Math.round(avg)].toLowerCase() : 'no moods yet'}</span></div>
        <div class="jt-line">${line(moods, { h: '100%', lo: 0, hi: 4, none: 'Pick a moon each day and your month draws itself here.', tips: d30.map((x, i) => `${fmtDate(x)}: ${moods[i] != null ? MOODS[moods[i]] : '—'}`) })}</div>
        <div class="two">
          <div><div class="sub-h">By weekday</div>${bars(wdMood.slice(1).concat(wdMood[0]), { h: 48, min: 4, labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], tips: [1, 2, 3, 4, 5, 6, 0].map(w => `${DAYS[w]}: ${wdMood[w] ? MOODS[Math.round(wdMood[w])] : '—'}`) })}</div>
          <div><div class="sub-h">Your days were about <small>90 days</small></div>${topTags.map(([t, n]) => { const mm = tagMood[t]; const a = mm && mm.length ? mm.reduce((x, y) => x + y, 0) / mm.length : null; return `<div class="hbar"><span>${t}</span><i><i style="width:${n / topTags[0][1] * 100}%"></i></i><b>${n}×${a != null ? ' · ' + MOODS[Math.round(a)].toLowerCase() : ''}</b></div>`; }).join('') || empty('Tag your days to see patterns.')}</div>
        </div>
      </section>
    </div>
    <div class="jcol">
      <section class="card j-year">
        <div class="ch"><h2>Year in moods</h2><div class="daynav"><button class="ic" data-act="j-year" data-v="-1" aria-label="Previous year">‹</button><b>${yr}</b><button class="ic" data-act="j-year" data-v="1" ${yr >= new Date().getFullYear() ? 'disabled' : ''} aria-label="Next year">›</button></div></div>
        <div class="ypix" data-act="open-cell" data-h="${esc(yCache.sig)}">${yCache.grid}</div>
        <div class="ylegend">${MOODS.map((m, i) => `<span><i class="m${i}"></i>${m}</span>`).join('')}<span><i class="ln"></i>line only</span></div>
      </section>
      <section class="card j-lines">
        <div class="ch"><h2>Your lines</h2><input class="search" id="jSearch" data-in="j-search" value="${esc(L.jq || '')}" placeholder="Search ${plural(lines.length, 'entry', 'entries')}…" autocomplete="off"></div>
        <div class="list" data-scroll="jlines">
          ${otd.length && !jq ? `<div class="gl">On this day</div>${otd.slice(0, 3).map(entry).join('')}<div class="gl">All entries</div>` : ''}
          ${lines.filter(x => !jq || x.line.toLowerCase().includes(jq) || (x.tags || []).some(t => t.includes(jq))).slice(0, L.jq ? 150 : jMore).map(entry).join('') || empty(jq ? 'Nothing found.' : 'Your one-liners collect here, day after day.')}
          ${!jq && lines.length > jMore ? `<button class="more" data-act="j-more">Show more (${lines.length - jMore})</button>` : ''}
        </div>
      </section>
    </div>
    </div>`;
  }
};
