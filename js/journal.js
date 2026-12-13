'use strict';
/* ==========================================================================
   JOURNAL — one line a day + mood (0-4) + energy + tags, stored on the day record
   ========================================================================== */
const MOODS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const JTAGS = ['study', 'work', 'sport', 'friends', 'family', 'rest', 'creative', 'outside', 'sick', 'travel', 'love', 'stress'];
const PROMPTS = ['What made today worth remembering?', 'One thing you learned today?', 'What are you grateful for today?', 'What drained you, what charged you?', 'If today had a title, what would it be?', 'What did you do that future you will thank you for?', 'What surprised you today?'];
const promptFor = k => PROMPTS[Math.abs(Math.floor(parseKey(k) / 864e5)) % PROMPTS.length];
const moodOrb = (i, on, k, size = '') => `<button class="orb o${i} ${on ? 'on' : ''} ${size}" data-act="mood" data-k="${k}" data-v="${i}" title="${MOODS[i]}" aria-label="Mood: ${MOODS[i]}"><i></i><span>${MOODS[i]}</span></button>`;

ACT.mood = el => {
  const k = el.dataset.k || today(), v = +el.dataset.v, d = DAY(k);
  setDay(k, { mood: d.mood === v ? null : v, moodAt: Date.now() });
};
INPUT['j-line'] = el => {
  const k = el.dataset.k || today();
  const c = el.closest('.card') && el.closest('.card').querySelector('.saved'); if (c) c.textContent = 'saving…';
  later('jl' + k, () => { setDay(k, { line: el.value, lineAt: Date.now() }); const c2 = document.querySelector('.saved'); if (c2) c2.textContent = 'saved'; });
};
ACT['j-tag'] = el => {
  const k = el.dataset.k || today(), t = el.dataset.v, d = DAY(k), tags = new Set(d.tags || []);
  tags.has(t) ? tags.delete(t) : tags.add(t);
  setDay(k, { tags: [...tags] });
};
ACT['j-day'] = el => { const v = +el.dataset.v, c = L.jDay && L.jDay <= today() ? L.jDay : today(); L.jDay = v === 0 ? today() : addDays(c, v) > today() ? today() : addDays(c, v); saveL(); };
ACT['j-year'] = el => { L.jYear = (L.jYear || new Date().getFullYear()) + (+el.dataset.v); saveL(); };
ACT['open-day'] = el => { L.vDay = el.dataset.k; L.vMode = 'day'; saveL(); go('vault'); return false; };

function checkinMini() {
  const k = today(), d = DAY(k);
  return `<section class="card mini m-check">
    <div class="ch"><h2>Today in one line</h2><button class="link" data-act="go" data-v="journal">Journal →</button></div>
    <div class="orbs sm">${[0, 1, 2, 3, 4].map(i => moodOrb(i, d.mood === i, k, 'sm')).join('')}</div>
    <textarea id="jMini" class="jline" data-in="j-line" data-k="${k}" rows="2" maxlength="280" placeholder="${esc(promptFor(k))}">${esc(d.line || '')}</textarea>
    <span class="saved">${d.line ? 'saved' : ''}</span>
  </section>`;
}

VIEWS.journal = {
  html() {
    const k = L.jDay && L.jDay <= today() ? L.jDay : today(), d = DAY(k), yr = L.jYear || new Date().getFullYear();
    const days = all('day');
    // year in pixels
    const byDate = {}; days.forEach(x => { byDate[x.date] = x; });
    let grid = '<div class="yp-h"><span></span>' + MON3.map(m => `<span>${m[0]}</span>`).join('') + '</div>';
    for (let dd = 1; dd <= 31; dd++) {
      grid += `<div class="yp-r"><span>${dd % 5 === 0 || dd === 1 ? dd : ''}</span>`;
      for (let mo = 0; mo < 12; mo++) {
        if (dd > daysInMonth(yr, mo)) { grid += '<i class="no"></i>'; continue; }
        const key = `${yr}-${pad(mo + 1)}-${pad(dd)}`, x = byDate[key];
        const cls = key > today() ? 'fut' : x && x.mood != null ? 'm' + x.mood : x && x.line ? 'ln' : '';
        grid += `<i class="${cls} ${key === today() ? 'td' : ''}" data-act="open-day" data-k="${key}" title="${fmtDate(key)}${x && x.mood != null ? ' · ' + MOODS[x.mood] : ''}${x && x.line ? ' — ' + esc(x.line.slice(0, 80)) : ''}"></i>`;
      }
      grid += '</div>';
    }
    // 30-day mood + energy
    const d30 = [...Array(30)].map((_, i) => addDays(today(), i - 29));
    const moods = d30.map(x => byDate[x] && byDate[x].mood != null ? byDate[x].mood : null);
    const mv = moods.filter(x => x != null), avg = mv.length ? mv.reduce((a, b) => a + b, 0) / mv.length : null;
    const tagCount = {}, tagMood = {};
    days.filter(x => diffDays(x.date) >= -90).forEach(x => (x.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; if (x.mood != null) (tagMood[t] = tagMood[t] || []).push(x.mood); }));
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const wdMood = [0, 1, 2, 3, 4, 5, 6].map(w => { const v = days.filter(x => x.mood != null && parseKey(x.date).getDay() === w).map(x => x.mood); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
    // entries + on this day
    const lines = days.filter(x => x.line && x.line.trim()).sort((a, b) => b.date.localeCompare(a.date));
    const md = k.slice(5), otd = lines.filter(x => x.date !== k && (x.date.slice(5) === md || (x.date.slice(8) === k.slice(8) && diffDays(x.date, k) <= -28)));
    const entry = x => `<button class="jentry" data-act="open-day" data-k="${x.date}"><span class="jd">${fmtDate(x.date)}${x.mood != null ? ` <i class="dot m${x.mood}"></i>${MOODS[x.mood]}` : ''}</span><span class="jt">${esc(x.line)}</span></button>`;
    return `<div class="journal-page">
      <section class="card j-today">
        <div class="ch"><h2>${k === today() ? 'Today' : fmtDate(k)}</h2><div class="daynav"><button class="ic" data-act="j-day" data-v="-1" aria-label="Previous day">‹</button>${k !== today() ? '<button class="ic" data-act="j-day" data-v="0">Today</button>' : ''}<button class="ic" data-act="j-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div></div>
        <div class="sub-h">How was it?</div>
        <div class="orbs">${[0, 1, 2, 3, 4].map(i => moodOrb(i, d.mood === i, k)).join('')}</div>
        <div class="sub-h">${esc(promptFor(k))}</div>
        <textarea id="jLine" class="jline big" data-in="j-line" data-k="${k}" rows="3" maxlength="280" placeholder="One honest sentence is enough.">${esc(d.line || '')}</textarea>
        <div class="jmeta"><span class="saved">${d.line ? 'saved' : ''}</span><span>${(d.line || '').length}/280</span></div>
        <div class="sub-h">Energy</div>${scale(k, 'energy', d.energy, ['Drained', 'Low', 'Okay', 'Good', 'Charged'])}
        <div class="sub-h">What was it about?</div>
        <div class="tags">${JTAGS.map(t => `<button class="tg ${(d.tags || []).includes(t) ? 'on' : ''}" data-act="j-tag" data-k="${k}" data-v="${t}">${t}</button>`).join('')}</div>
      </section>
      <section class="card j-year">
        <div class="ch"><h2>Year in moods</h2><div class="daynav"><button class="ic" data-act="j-year" data-v="-1" aria-label="Previous year">‹</button><b>${yr}</b><button class="ic" data-act="j-year" data-v="1" ${yr >= new Date().getFullYear() ? 'disabled' : ''} aria-label="Next year">›</button></div></div>
        <div class="ypix">${grid}</div>
        <div class="ylegend">${MOODS.map((m, i) => `<span><i class="m${i}"></i>${m}</span>`).join('')}<span><i class="ln"></i>line only</span></div>
      </section>
      <section class="card j-trend">
        <div class="ch"><h2>Last 30 days</h2><span class="meta">${avg != null ? 'average: ' + MOODS[Math.round(avg)].toLowerCase() : 'no moods yet'}</span></div>
        ${line(moods, { h: 90, lo: 0, hi: 4, tips: d30.map((x, i) => `${fmtDate(x)}: ${moods[i] != null ? MOODS[moods[i]] : '—'}`) })}
        <div class="two">
          <div><div class="sub-h">By weekday</div>${bars(wdMood.slice(1).concat(wdMood[0]), { h: 56, min: 4, labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], tips: [1, 2, 3, 4, 5, 6, 0].map(w => `${DAYS[w]}: ${wdMood[w] ? MOODS[Math.round(wdMood[w])] : '—'}`) })}</div>
          <div><div class="sub-h">Your days were about <small>90 days</small></div>${topTags.map(([t, n]) => { const mm = tagMood[t]; const a = mm && mm.length ? mm.reduce((x, y) => x + y, 0) / mm.length : null; return `<div class="hbar"><span>${t}</span><i><i style="width:${n / topTags[0][1] * 100}%"></i></i><b>${n}×${a != null ? ' · ' + MOODS[Math.round(a)].toLowerCase() : ''}</b></div>`; }).join('') || empty('Tag your days to see patterns.')}</div>
        </div>
      </section>
      <section class="card j-lines">
        <div class="ch"><h2>Your lines</h2><span class="meta">${plural(lines.length, 'entry', 'entries')}</span></div>
        <div class="list" data-scroll="jlines">
          ${otd.length ? `<div class="gl">On this day</div>${otd.slice(0, 3).map(entry).join('')}<div class="gl">All entries</div>` : ''}
          ${lines.map(entry).join('') || empty('Your one-liners collect here, day after day.')}
        </div>
      </section>
    </div>`;
  }
};
