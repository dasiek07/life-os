'use strict';
/* ==========================================================================
   JOURNAL — one line a day + mood (0-4) + energy + tags, stored on the day record
   Mood is shown as a moon phase: new moon (awful) … full moon (great)
   ========================================================================== */
const MOODS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const MOON_F = [0, 0.22, 0.5, 0.78, 1];
const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
const PROMPTS = PL ? ['Co sprawiło, że warto zapamiętać ten dzień?', 'Czego nowego dziś się uczysz?', 'Za co dziś czujesz wdzięczność?', 'Co odebrało Ci siły, a co ich dodało?', 'Gdyby ten dzień miał tytuł, to jaki?', 'Za co podziękujesz sobie w przyszłości?', 'Co Cię dziś zaskoczyło?', 'Kto sprawił, że ten dzień był lepszy?', 'Co można było zrobić inaczej?', 'Na co czekasz?', 'Co przyszło dziś z łatwością?', 'Co wreszcie się udało?', 'Co teraz chodzi Ci po głowie?'] : ['What made today worth remembering?', 'One thing you learned today?', 'What are you grateful for today?', 'What drained you, what charged you?', 'If today had a title, what would it be?', 'What did you do that future you will thank you for?', 'What surprised you today?', 'Who made today better?', 'What would you do differently?', 'What are you looking forward to?', 'What felt easy today?', 'What did you finally do?', 'What is on your mind right now?'];
const promptFor = k => PROMPTS[Math.abs(Math.floor(parseKey(k) / 864e5) + (L.jShift || 0)) % PROMPTS.length];
ACT['j-shift'] = () => { L.jShift = (L.jShift || 0) + 1; saveL(); };
ACT['j-pick'] = el => { L.jDay = el.dataset.k; saveL(); };
/* ---------- filling in a day: the last week on top, then mood, energy, what it was about, one sentence ---------- */
function jWeek(k, byDate) {
  const t = today(), end = diffDays(t, k) > 5 ? addDays(k, 3) : t;
  return `<div class="jwk">${[...Array(7)].map((_, i) => { const d = addDays(end, i - 6), x = byDate[d] || {}, any = x.mood != null || (x.line || '').trim(); return `<button class="${d === k ? 'on' : ''} ${any ? '' : 'no'}" data-act="j-pick" data-k="${d}" ${d > t ? 'disabled' : ''} aria-label="${fmtDate(d)}"><small>${d === t ? 'Today' : DAY3[dayNo(d)]}</small>${x.mood != null ? moon(MOON_F[x.mood], 24) : `<i>${any ? '' : '+'}</i>`}</button>`; }).join('')}</div>`;
}
// behind the moons: the moods of the last month as hills
function jHills(k, byDate) {
  const v = [...Array(30)].map((_, i) => { const x = byDate[addDays(k, i - 29)]; return x && x.mood != null ? x.mood : 1.4; }), at = (i, w) => { let s = 0, n = 0; for (let j = i - w; j <= i + w; j++) if (v[j] != null) { s += v[j]; n++; } return s / n; };
  const lay = (w, b, h) => curve(v.map((_, i) => [i / 29 * 100, b - at(i, w) / 4 * h]));
  return `<svg class="jsk-h" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${lay(4, 31, 20)}V40H0Z"/><path class="b" d="${lay(1, 39, 20)}V40H0Z"/></svg>`;
}
const jParts = d => [d.mood != null, !!d.energy, !!(d.tags || []).length, !!(d.line || '').trim()];
// the words you use most come first; the day itself does not count, so nothing jumps under your finger
function jTags(k, d, days) { const n = {}; days.forEach(x => { if (x.date !== k && diffDays(x.date) >= -60) (x.tags || []).forEach(t => { n[t] = (n[t] || 0) + 1; }); }); return [...new Set([...SET().jtags, ...(d.tags || [])])].map((t, i) => [t, n[t] || 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]); }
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
  // with a mouse the next thing is the sentence, so the cursor is already there (a phone would open its keyboard)
  if (route === 'journal' && d.mood == null && !(d.line || '').trim() && matchMedia('(hover:hover)').matches) setTimeout(() => { const l = $('#view #jLine'); if (l) l.focus({ preventScroll: true }); }, 0);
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
let yCache = { sig: '', grid: '' };
ACT['open-cell'] = (el, e) => { const c = e.target.closest('[data-k]'); return c && c.dataset.k <= today() ? ACT['open-day'](c) : false; };
const dayTip = k => { const x = R('day:' + k); return `${fmtDate(k)}${x && x.mood != null ? ' · ' + tr(MOODS[x.mood]) : ''}${x && x.line ? ' — ' + x.line.slice(0, 80) : ''}`; };
ACT['open-day'] = el => { L.vDay = el.dataset.k; L.vMon = monthKey(el.dataset.k); L.vq = ''; L.vFilt = 'all'; saveL(); if (!isVis('vault')) { L.jDay = el.dataset.k; return; } go('vault'); return false; };

/* ---------- mood and energy over time ---------- */
const JR = [[30, '30 days'], [90, '90 days'], [365, 'Year']];
ACT['j-range'] = el => { L.jRange = +el.dataset.v; saveL(); };
// a soft curve through the points that never swings past them
function curve(p) {
  if (p.length < 2) return ''; const n = p.length, m = [], s = []; let d = `M${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
  for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; d += `C${(p[i][0] + h).toFixed(2)} ${(p[i][1] + m[i] * h).toFixed(2)} ${(p[i + 1][0] - h).toFixed(2)} ${(p[i + 1][1] - m[i + 1] * h).toFixed(2)} ${p[i + 1][0].toFixed(2)} ${p[i + 1][1].toFixed(2)}`; }
  return d;
}
function feelChart(byDate, days) {
  const n = days, ks = [...Array(n)].map((_, i) => addDays(today(), i - n + 1)), w = n <= 30 ? 0 : n <= 90 ? 3 : 10;
  const get = { mood: k => byDate[k] && byDate[k].mood != null ? byDate[k].mood : null, energy: k => byDate[k] && byDate[k].energy ? byDate[k].energy - 1 : null };
  const X = i => i / (n - 1) * 100, Y = v => 92 - v / 4 * 84, step = n <= 30 ? 1 : n <= 90 ? 2 : 6;
  const pts = f => { const out = []; for (let i = 0; i < n; i += 1) { if (i % step && i !== n - 1) continue; let s = 0, c = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { const v = get[f](ks[j]); if (v != null) { s += v; c++; } } if (c) out.push([X(i), Y(s / c)]); } return out; };
  const M = pts('mood'), E = pts('energy'); if (M.length + E.length < 2) return empty('Pick a moon and your energy for a few days, and two lines will draw themselves here.');
  const dm = curve(M), de = curve(E);
  const ticks = n <= 30 ? [0, 7, 14, 21, n - 1] : n <= 90 ? [0, 22, 45, 67, n - 1] : [0, 91, 182, 273, n - 1];
  const hit = n > 100 ? '' : ks.map((k, i) => { const a = get.mood(k), b = get.energy(k); return `<i style="left:${X(i)}%" data-tip="${esc(`${fmtDate(k)} · ${tr(a != null ? MOODS[a] : 'no mood')} · ${tr(b != null ? 'energy ' + ENERGY[b].toLowerCase() : 'no energy set')}`)}"></i>`; }).join('');
  return `<div class="fc"><div class="fc-y">${[4, 3, 2, 1, 0].map(i => `<span title="${MOODS[i]}">${moon(MOON_F[i], 16)}</span>`).join('')}</div>
    <div class="fc-p" style="--n:${n}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${[0, 1, 2, 3, 4].map(v => `<path class="fc-g" d="M0 ${Y(v)}H100"/>`).join('')}${dm ? `<path class="fc-a" d="${dm}L${M[M.length - 1][0].toFixed(2)} 100L${M[0][0].toFixed(2)} 100Z"/>` : ''}${de ? `<path class="fc-e" d="${de}"/>` : ''}${dm ? `<path class="fc-m" d="${dm}"/>` : ''}</svg>${hit}</div>
    <div class="fc-x">${ticks.map(i => `<span style="left:${X(i)}%">${i === n - 1 ? 'Today' : n > 100 ? MON3[parseKey(ks[i]).getMonth()] : fmtDate(ks[i], { day: false })}</span>`).join('')}</div></div>`;
}

/* ---------- the year as a ring of light: every day is a ray, longer and brighter means better ---------- */
const WR = 104, wAng = (i, n) => (i + .5) / n * Math.PI * 2 - Math.PI / 2;
function yearWheel(yr, byDate) {
  if (yCache.wheel) return yCache.wheel;
  const n = daysInMonth(yr, 1) + 337, t = today(); let h = '', i = 0;
  for (let m = 0; m < 12; m++) {
    const a0 = i / n * Math.PI * 2 - Math.PI / 2, dn = daysInMonth(yr, m), am = (i + dn / 2) / n * Math.PI * 2 - Math.PI / 2, p = (r, a) => `${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`;
    h += `<path class="yw-s" d="M${p(96, a0)}L${p(184, a0)}"/><text class="yw-m" x="${(200 + Math.cos(am) * 191).toFixed(1)}" y="${(200 + Math.sin(am) * 191).toFixed(1)}">${MON3[m]}</text>`;
    for (let d = 1; d <= dn; d++, i++) {
      const k = `${yr}-${pad(m + 1)}-${pad(d)}`, x = byDate[k], a = wAng(i, n), mood = x && x.mood != null ? x.mood : -1, len = mood < 0 ? 0 : 15 + mood * 14.5;
      h += mood < 0 ? `<path class="yr ${k > t ? 'fut' : x && x.line ? 'ln' : 'no'} ${k === t ? 'td' : ''}" data-k="${k}" d="M${p(WR, a)}L${p(WR + 1.2, a)}"/>` : `<path class="yr y${mood} ${k === t ? 'td' : ''}" data-k="${k}" d="M${p(WR, a)}L${p(WR + len, a)}"/>`;
      if (x && x.energy) h += `<path class="ye" style="opacity:${(.1 + x.energy * .16).toFixed(2)}" d="M${p(96.5, a)}L${p(98.5, a)}"/>`;
    }
  }
  return yCache.wheel = `<svg class="yw" id="yWheel" viewBox="0 0 400 400" data-act="yw-pick" data-h="W${esc(yCache.sig)}" role="img" aria-label="Moods of ${yr}">${h}</svg>`;
}
let ywK = '';
function ywMid(yr, byDate, k) {
  if (k) { const x = byDate[k] || {}; return `${x.mood != null ? moon(MOON_F[x.mood], 54) : ''}<b>${fmtDate(k)}</b><small>${x.mood != null ? MOODS[x.mood] : 'no mood'}${x.energy ? ' · energy ' + ENERGY[x.energy - 1].toLowerCase() : ''}</small>${x.line ? `<em>${esc(x.line.slice(0, 90))}${x.line.length > 90 ? '…' : ''}</em>` : ''}`; }
  const v = Object.values(byDate).filter(x => x.date.startsWith(yr + '-') && x.mood != null), a = v.length ? v.reduce((s, x) => s + x.mood, 0) / v.length : null, good = v.filter(x => x.mood >= 3).length;
  return a == null ? `<b>${yr}</b><small>No moods yet</small>` : `${moon(a / 4, 62)}<b class="big">${yr}</b><small>${plural(v.length, 'day')} · mostly ${MOODS[Math.round(a)].toLowerCase()}</small><small>${Math.round(good / v.length * 100)}% good or great</small>`;
}
ACT['yw-pick'] = () => { const k = ywK; if (!k || k > today()) return false; ywK = ''; return ACT['open-day']({ dataset: { k } }); };
function ywHover(e, svg) {
  const r = svg.getBoundingClientRect(), z = Math.min(r.width, r.height) / 400, x = (e.clientX - r.left - r.width / 2) / z, y = (e.clientY - r.top - r.height / 2) / z, q = Math.hypot(x, y), yr = L.jYear || new Date().getFullYear(), n = daysInMonth(yr, 1) + 337;
  const k = q < 90 || q > 200 ? '' : addDays(`${yr}-01-01`, Math.floor(((Math.atan2(y, x) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n));
  const kk = k > today() ? '' : k; if (kk === ywK) return; ywK = kk; svg.style.cursor = kk ? 'pointer' : '';
  const o = $('.yr.hi', svg), p = kk && $(`.yr[data-k="${kk}"]`, svg); if (o) o.classList.remove('hi'); if (p) p.classList.add('hi');
  const by = {}; if (kk) by[kk] = R('day:' + kk) || { date: kk }; else all('day').forEach(d => { by[d.date] = d; });
  $('#ywMid').innerHTML = ywMid(yr, by, kk);
}

/* ---------- the year as hills: a mountain range for every month, the higher the better ---------- */
const HMC = ['#7f9fd6', '#86aee6', '#7fc0cf', '#8bd0ae', '#a6cf8b', '#cfd384', '#e5cd86', '#e6b68a', '#dc9f8d', '#cd8f9c', '#ae90c2', '#8d95d6'];
const HB = m => 20 + m * 7.2, HA = 18.5;
function yearHills(yr, byDate) {
  if (yCache.hills) return yCache.hills; const t = today(), tops = yCache.tops = []; let h = '', lab = '';
  for (let m = 0; m < 12; m++) {
    const dn = daysInMonth(yr, m), b = HB(m), p = [[0, b]], top = [], mk = `${yr}-${pad(m + 1)}`;
    const v = [...Array(dn)].map((_, i) => { const x = byDate[`${mk}-${pad(i + 1)}`]; return x && x.mood != null ? x.mood : null; }), any = v.some(x => x != null);
    const at = i => { let s = 0, w = 0; [[0, 3], [-1, 1], [1, 1]].forEach(([d, q]) => { const x = v[i + d]; if (x != null) { s += x * q; w += q; } }); return w && v[i] != null ? s / w : w ? s / w * .45 : -.55; };
    v.forEach((x, i) => { const X = (i + .5) / dn * 100, Y = b - (any ? (at(i) + .55) / 4.55 * HA : 0); p.push([X, Y]); (tops[m] = tops[m] || []).push(any ? Y : b - 1.5); if (x === 4) top.push(`M${X.toFixed(2)} ${(Y - 1.1).toFixed(2)}h.01`); });
    p.push([100, b]); const d = curve(p);
    h += `<g style="--c:${HMC[m]}" class="yh-g ${any ? '' : 'no'}"><path class="yh-b" d="${d}V${b + 9}H0Z" fill="url(#yb${m})"/><path class="yh-f" d="${d}V${b + 9}H0Z" fill="url(#yh${m})"/><path class="yh-l" d="${d}"/>${top.length ? `<path class="yh-s" d="${top.join('')}"/>` : ''}</g>`;
    lab += `<span style="top:${b}%;--c:${HMC[m]}" class="${t.startsWith(mk) ? 'on' : ''}">${MON3[m]}</span>`;
  }
  const defs = HMC.map((c, m) => `<linearGradient id="yb${m}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${HB(m) - 1}" y2="${HB(m) + 7}"><stop offset="0" stop-color="#101015"/><stop offset="1" stop-color="#101015" stop-opacity="0"/></linearGradient><linearGradient id="yh${m}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${HB(m) - HA}" y2="${HB(m) + 3}"><stop offset="0" stop-color="${c}" stop-opacity=".62"/><stop offset=".6" stop-color="${c}" stop-opacity=".2"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
  return yCache.hills = `<div class="yh-m">${lab}</div><div class="yh-p" id="yHills" data-act="yw-pick" data-h="H${esc(yCache.sig)}"><svg viewBox="0 0 100 106" preserveAspectRatio="none" role="img" aria-label="Moods of ${yr}"><defs>${defs}</defs>${h}</svg><i class="yh-x"></i></div>`;
}
/* the same hills, one small landscape for every month, so nothing hides anything */
function yearMonths(yr, byDate) {
  if (yCache.months) return yCache.months; const t = today(); let h = '';
  for (let m = 0; m < 12; m++) {
    const dn = daysInMonth(yr, m), mk0 = `${yr}-${pad(m + 1)}`, v = [...Array(dn)].map((_, i) => { const x = byDate[`${mk0}-${pad(i + 1)}`]; return x && x.mood != null ? x.mood : null; }), w = v.filter(x => x != null), any = w.length > 0, Y = a => 47 - (a + .7) / 4.7 * 35, cur1 = t.startsWith(mk0), last = v.reduce((a, x, i) => x != null ? i : a, -1), top = [], p = [];
    const at = i => { let s = 0, n = 0; [[0, 3], [-1, 1], [1, 1]].forEach(([d, q]) => { const x = v[i + d]; if (x != null) { s += x * q; n += q; } }); return n ? v[i] != null ? s / n : s / n * .5 : -.55; };
    v.forEach((x, i) => { if (cur1 && i > last) return; const X = (i + .5) / dn * 100, y = Y(at(i)); if (!i) p.push([0, y]); p.push([X, y]); if (i === dn - 1) p.push([100, y]); if (x === 4) top.push(`M${X.toFixed(2)} ${(y - 3).toFixed(2)}h.01`); });
    const d = any && p.length > 1 ? curve(p) : '', x1 = p.length ? p[p.length - 1][0].toFixed(2) : 0, a = any ? w.reduce((s, x) => s + x, 0) / w.length : null;
    h += `<div class="ym ${any ? '' : 'no'} ${cur1 ? 'td' : ''}" data-m="${m}" style="--c:${HMC[m]}"><header><b>${MON[m]}</b>${any ? `<small>${MOODS[Math.round(a)].toLowerCase()}</small>${moon(a / 4, 18)}` : ''}</header><div class="ym-p"><svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ym${m}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${HMC[m]}" stop-opacity=".78"/><stop offset=".55" stop-color="${HMC[m]}" stop-opacity=".3"/><stop offset="1" stop-color="${HMC[m]}" stop-opacity=".05"/></linearGradient></defs>${[7, 14, 21, 28].map(q => `<path class="ym-w" d="M${(q / dn * 100).toFixed(2)} 5V49"/>`).join('')}<path class="ym-0" d="M0 49H100"/>${d ? `<path class="ym-o" d="M0 ${Y(2).toFixed(1)}H100"/><path fill="url(#ym${m})" d="${d}V49H0Z"/><path class="ym-l" d="${d}"/>${top.length ? `<path class="yh-s" d="${top.join('')}"/>` : ''}` : ''}</svg><i class="ym-x"></i></div></div>`;
  }
  return yCache.months = `<div class="yms" id="yMonths" data-act="yw-pick" data-h="M${esc(yCache.sig)}">${h}</div>`;
}
function ymHover(e, el) {
  const c = e.type === 'pointerleave' ? null : e.target.closest('.ym'), yr = L.jYear || new Date().getFullYear(); let k = '', f = 0;
  if (c) { const r = $('.ym-p', c).getBoundingClientRect(), dn = daysInMonth(yr, +c.dataset.m), d = Math.floor(clamp((e.clientX - r.left) / r.width, 0, .9999) * dn) + 1; k = `${yr}-${pad(+c.dataset.m + 1)}-${pad(d)}`; f = (d - .5) / dn * 100; if (k > today()) k = ''; }
  if (k === ywK) return; ywK = k; el.style.cursor = k ? 'pointer' : ''; $$('.ym', el).forEach(x => { const on = !!k && x === c; x.classList.toggle('hi', on); $('.ym-x', x).style.cssText = on ? `opacity:1;left:${f}%` : ''; });
  const by = {}; if (k) by[k] = R('day:' + k); else all('day').forEach(q => { by[q.date] = q; }); $('#yhCap').innerHTML = yhCap(yr, by, k);
}
const yhCap = (yr, byDate, k) => { const x = k && byDate[k]; if (k) return `${x && x.mood != null ? moon(MOON_F[x.mood], 30) : '<i></i>'}<div><b>${fmtDate(k)}${x && x.mood != null ? ' · ' + MOODS[x.mood].toLowerCase() : ''}</b><small>${x && x.line ? esc(x.line) : 'No sentence that day'}</small></div>`;
  const v = Object.values(byDate).filter(d => d.date.startsWith(yr + '-') && d.mood != null), a = v.length ? v.reduce((s, d) => s + d.mood, 0) / v.length : null, good = v.filter(d => d.mood >= 3).length;
  return a == null ? `<i></i><div><b>${yr}</b><small>No moods yet. Pick a moon and the first hill starts to grow.</small></div>` : `${moon(a / 4, 30)}<div><b>${plural(v.length, 'day')} · mostly ${MOODS[Math.round(a)].toLowerCase()}</b><small>${Math.round(good / v.length * 100)}% good or great</small></div>`; };
function yhHover(e, el) {
  const r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, .9999), y = (e.clientY - r.top) / r.height * 106, yr = L.jYear || new Date().getFullYear(), out = e.type === 'pointerleave' || y < 0;
  // the hill under the pointer is the one in front, the last whose slope is above it
  let m = 11; while (m > 0 && !((yCache.tops[m] || [])[Math.floor(x * daysInMonth(yr, m))] <= y + 1)) m--; const dn = daysInMonth(yr, m), d = Math.floor(x * dn) + 1, k0 = `${yr}-${pad(m + 1)}-${pad(d)}`, k = out || k0 > today() ? '' : k0; if (k === ywK) return; ywK = k; el.style.cursor = k ? 'pointer' : '';
  const c = $('.yh-x', el); c.style.cssText = k ? `opacity:1;left:${(d - .5) / dn * 100}%;top:${(HB(m) - HA) / 106 * 100}%;height:${HA / 106 * 100}%;--c:${HMC[m]}` : ''; $$('.yh-g', el).forEach((g, i) => g.classList.toggle('hi', !!k && i === m)); $$('.yh-m span', el.parentElement).forEach((g, i) => g.classList.toggle('hi', !!k && i === m));
  const by = {}; if (k) by[k] = R('day:' + k); else all('day').forEach(q => { by[q.date] = q; }); $('#yhCap').innerHTML = yhCap(yr, by, k);
}

VIEWS.journal = {
  mount(v) { const hl = $('#yHills', v); if (hl && !hl._on) { hl._on = 1; hl.addEventListener('pointermove', e => yhHover(e, hl)); hl.addEventListener('pointerleave', e => yhHover(e, hl)); }
     const ym = $('#yMonths', v); if (ym && !ym._on) { ym._on = 1; ['pointermove', 'pointerdown', 'pointerleave'].forEach(n => ym.addEventListener(n, e => ymHover(e, ym))); }
     const s = $('#yWheel', v); if (s && !s._on) { s._on = 1; s.addEventListener('pointermove', e => ywHover(e, s)); s.addEventListener('pointerleave', e => ywHover({ clientX: 0, clientY: 0 }, s)); } },
  html() {
    const k = L.jDay && L.jDay <= today() ? L.jDay : today(), d = DAY(k), yr = L.jYear || new Date().getFullYear(), yv = SET().yv, wheel = yv === 'wheel', hills = yv === 'hills' || yv === 'months', rg = L.jRange || 30;
    const days = all('day');
    const byDate = {}; days.forEach(x => { byDate[x.date] = x; });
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
    const mv = [...Array(rg)].map((_, i) => byDate[addDays(today(), -i)]).filter(x => x && x.mood != null).map(x => x.mood), avg = mv.length ? mv.reduce((a, b) => a + b, 0) / mv.length : null;
    const tagCount = {}, tagMood = {};
    days.filter(x => diffDays(x.date) >= -90).forEach(x => (x.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; if (x.mood != null) (tagMood[t] = tagMood[t] || []).push(x.mood); }));
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const wdMood = [0, 1, 2, 3, 4, 5, 6].map(w => { const v = days.filter(x => x.mood != null && parseKey(x.date).getDay() === w).map(x => x.mood); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
    const prev = byDate[addDays(k, -1)], streak = checkStreak();
    const lineLen = (d.line || '').length;
    return `<div class="journal-page">
    <div class="jcol">
      <section class="card j-today ${d.mood != null ? 'has-mood' : ''}" style="--c:${d.mood != null ? GMOOD[d.mood] : '#8f97ad'}">
        <div class="ch"><h2>${k === today() ? 'Today' : fmtDate(k)}</h2><span class="jpip" aria-hidden="true">${jParts(d).map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</span>
          <div class="daynav">${streak > 1 && k === today() ? `<span class="meta">${streak}-day streak</span>` : ''}<button class="ic" data-act="j-day" data-v="-1" aria-label="Previous day">‹</button>${k !== today() ? '<button class="ic" data-act="j-day" data-v="0">Today</button>' : ''}<button class="ic" data-act="j-day" data-v="1" ${k >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div></div>
        ${jWeek(k, byDate)}
        <div class="jsk">${jHills(k, byDate)}<div class="moons" data-slide>${[0, 1, 2, 3, 4].map(i => moodBtn(i, d.mood, k)).join('')}</div></div>
        <div class="jen"><span class="jlab">Energy</span><div data-slide>${[1, 2, 3, 4, 5].map(i => `<button class="${d.energy >= i ? 'lit' : ''} ${d.energy === i ? 'on' : ''}" style="--i:${i}" data-act="day-scale" data-k="${k}" data-f="energy" data-v="${i}" aria-label="Energy: ${ENERGY[i - 1]}" aria-pressed="${d.energy === i}"><i></i><span>${ENERGY[i - 1]}</span></button>`).join('')}</div></div>
        <div class="jab"><span class="jlab">About</span><div class="tags">${jTags(k, d, days).map(t => `<button class="tg ${(d.tags || []).includes(t) ? 'on' : ''}" data-act="j-tag" data-k="${k}" data-v="${t}">${t}</button>`).join('')}</div></div>
        ${SET().prompts ? `<div class="jpr"><label class="jprompt" for="jLine">${esc(promptFor(k))}</label><button class="ic" data-act="j-shift" title="Another question" aria-label="Another question">↻</button></div>` : ''}
        <textarea id="jLine" class="jwrite" data-in="j-line" data-k="${k}" rows="2" maxlength="280" placeholder="One honest sentence is enough.">${esc(d.line || '')}</textarea>
        <div class="jmeta"><span class="saved">${d.line ? 'saved' : ''}</span><span class="jcount">${lineLen}/280</span></div>

        ${prev && prev.line ? `<button class="jprev" data-act="open-day" data-k="${prev.date}"><span>${k === today() ? 'Yesterday' : 'Day before'}</span><i>${esc(prev.line)}</i></button>` : ''}
      </section>
      <section class="card j-trend">
        <div class="ch"><h2>Mood and energy</h2><div class="daynav"><span class="meta">${avg != null ? 'mostly ' + MOODS[Math.round(avg)].toLowerCase() : ''}</span><div class="segs">${JR.map(([v, l]) => `<button class="seg ${rg === v ? 'on' : ''}" data-act="j-range" data-v="${v}">${l}</button>`).join('')}</div></div></div>
        ${feelChart(byDate, rg)}
        <div class="fc-l"><span><i class="lm"></i>Mood</span><span><i class="le"></i>Energy</span>${rg > 30 ? `<small>smoothed over ${rg > 90 ? 'three weeks' : 'a week'}</small>` : ''}</div>
        <div class="two">
          <div><div class="sub-h">By weekday</div>${bars(wdMood.slice(1).concat(wdMood[0]), { h: 48, min: 4, labels: WL, tips: [1, 2, 3, 4, 5, 6, 0].map(w => `${DAYS[w]}: ${wdMood[w] ? tr(MOODS[Math.round(wdMood[w])]) : '—'}`) })}</div>
          <div><div class="sub-h">Your days were about <small>90 days</small></div>${topTags.map(([t, n]) => { const mm = tagMood[t]; const a = mm && mm.length ? mm.reduce((x, y) => x + y, 0) / mm.length : null; return `<div class="hbar"><span>${t}</span><i><i style="width:${n / topTags[0][1] * 100}%"></i></i><b>${n}×${a != null ? ' · ' + MOODS[Math.round(a)].toLowerCase() : ''}</b></div>`; }).join('') || empty('Tag your days to see patterns.')}</div>
        </div>
      </section>
    </div>
    <div class="jcol">
      <section class="card j-year">
        <div class="ch"><h2>Year in moods</h2>${hills ? `<div class="segs yvs">${[['hills', 'One range'], ['months', 'Month by month']].map(([v, l]) => `<button class="seg ${yv === v ? 'on' : ''}" data-act="pref" data-f="yv" data-v="${v}">${l}</button>`).join('')}</div>` : ''}<div class="daynav"><button class="ic" data-act="j-year" data-v="-1" aria-label="Previous year">‹</button><b>${yr}</b><button class="ic" data-act="j-year" data-v="1" ${yr >= new Date().getFullYear() ? 'disabled' : ''} aria-label="Next year">›</button></div></div>
        ${hills ? `<div class="yh-c" id="yhCap">${yhCap(yr, byDate, ywK)}</div>${yv === 'months' ? yearMonths(yr, byDate) : `<div class="yh">${yearHills(yr, byDate)}</div>`}` : wheel ? `<div class="ywb">${yearWheel(yr, byDate)}<div class="yw-c" id="ywMid">${ywMid(yr, byDate, ywK)}</div></div>` : `<div class="ypix" data-act="open-cell" data-h="${esc(yCache.sig)}">${yCache.grid}</div>`}
        ${hills ? `<div class="yh-k"><span>higher means better</span><span><i></i>a great day</span>${yv === 'months' ? '<span><u></u>an okay day</span>' : ''}</div></section></div></div>` : `<div class="ylegend ${wheel ? 'w' : ''}">${MOODS.map((m, i) => `<span><i class="${wheel ? 'yl' + i : 'm' + i}"></i>${m}</span>`).join('')}${wheel ? '' : '<span><i class="ln"></i>line only</span>'}</div>
      </section>
    </div>
    </div>`}`;
  }
};
