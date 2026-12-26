'use strict';
/* ==========================================================================
   TIMETABLE — reads a calendar file (.ics, e.g. the USOS export) into the plan.
   Every class is a normal plan block with a fixed id made from its UID, so
   importing again updates what changed instead of adding it twice.
   plan (imported): { …, src: which calendar, sg: how the file described it,
                      kind, room, place, who, full }
   ========================================================================== */
const TT_KIND = { WYK: 'Lecture', W: 'Lecture', CW: 'Exercises', 'ĆW': 'Exercises', LAB: 'Lab', L: 'Lab', P: 'Project', PS: 'Workshop', SEM: 'Seminar', S: 'Seminar', LEK: 'Language', LEKT: 'Language', KON: 'Tutorial', WF: 'PE' };
const ttHash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0) * 4096 + ((a >>> 0) & 4095)).toString(36); };

// one date-time of the file as { k: day, m: minutes, day: all-day }
function icsTime(v) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec((v || '').trim()); if (!m) return null;
  if (!m[4]) return { k: `${m[1]}-${m[2]}-${m[3]}`, m: 0, day: true };
  if (m[7]) { const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); return { k: keyOf(d.getTime()), m: d.getHours() * 60 + d.getMinutes() }; }
  return { k: `${m[1]}-${m[2]}-${m[3]}`, m: +m[4] * 60 + +m[5] };
}
function icsRepeat(e, moved) {
  const r = {}; e.RRULE.split(';').forEach(x => { const [a, b] = x.split('='); r[a] = b; });
  const wk = r.FREQ === 'WEEKLY'; if (!wk && r.FREQ !== 'DAILY') return null;
  const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], step = Math.max(1, +r.INTERVAL || 1), max = Math.min(+r.COUNT || 400, 400), until = r.UNTIL ? icsTime(r.UNTIL) : null, k0 = e.a.k;
  const days = r.BYDAY ? r.BYDAY.split(',').map(d => WD.indexOf(d.slice(-2))) : wk ? [parseKey(k0).getDay()] : null, off = (parseKey(k0).getDay() + 6) % 7, out = [];
  for (let i = 0, n = 0; i < 400 && n < max; i++) {
    const k = addDays(k0, i); if (until && k > until.k) break;
    if (wk ? Math.floor((i + off) / 7) % step : i % step) continue;
    if (days && !days.includes(parseKey(k).getDay())) continue;
    n++; if (!e.ex.includes(k) && !moved.includes(k)) out.push(k);
  }
  return out;
}
function parseICS(txt) {
  if (!/BEGIN:VCALENDAR/i.test(txt)) return null;
  const evs = [], cal = {}; let e = null, sub = 0;
  const un = v => v.replace(/\\([nN,;\\])/g, (x, c) => c === 'n' || c === 'N' ? '\n' : c).trim();
  txt.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).forEach(l => {
    const m = /^([A-Za-z-]+)((?:;[^=:;]+=(?:"[^"]*"|[^:;]*))*):(.*)$/.exec(l); if (!m) return;
    const p = m[1].toUpperCase(), v = m[3];
    if (p === 'BEGIN') { if (v === 'VEVENT') e = { ex: [] }; else if (e) sub++; return; }
    if (p === 'END') { if (v === 'VEVENT') { if (e) evs.push(e); e = null; sub = 0; } else if (e) sub--; return; }
    if (!e) { cal[p] = un(v); return; }
    if (sub) return;
    if (p === 'EXDATE') v.split(',').forEach(x => { const t = icsTime(x); if (t) e.ex.push(t.k); }); else e[p] = un(v);
  });
  let skipped = 0; const out = [], seen = new Set();
  evs.forEach(x => { x.a = icsTime(x.DTSTART); x.rid = x['RECURRENCE-ID'] ? (icsTime(x['RECURRENCE-ID']) || {}).k : ''; });
  evs.forEach(x => {
    if (/^CANCELLED$/i.test(x.STATUS || '')) return;
    if (!x.a || x.a.day || !x.SUMMARY) { skipped++; return; }
    let z = icsTime(x.DTEND), len = 60; const du = /^P(?:T(?:(\d+)H)?(?:(\d+)M)?)/.exec(x.DURATION || '');
    if (z && !z.day) len = z.k > x.a.k ? 1439 - x.a.m : z.m - x.a.m; else if (du) len = (+du[1] || 0) * 60 + (+du[2] || 0);
    const uid0 = x.UID || x.SUMMARY + x.a.k + x.a.m, t = ttTitle(x.SUMMARY), d = x.DESCRIPTION || '', g = re => ((re.exec(d) || [])[1] || '').trim();
    const f = { n: t.n, kind: t.kind, full: x.SUMMARY, room: g(/^(?:Sala|Room)\s*:\s*(.+)$/im).slice(0, 60), who: g(/^(?:Prowadz\S*|Lecturers?|Teachers?)\s*:\s*(.+)$/im).slice(0, 120), place: (x.LOCATION || '').replace(/\s*\n\s*/g, ', ').slice(0, 120), s: fromMin(x.a.m), e: fromMin(Math.min(1439, x.a.m + Math.max(5, len))) };
    let days = [x.a.k];
    if (x.RRULE) { const r = icsRepeat(x, evs.filter(y => y.UID === x.UID && y.rid).map(y => y.rid)); if (r) days = r; else skipped++; }
    days.forEach(k => { const id = 'ics-' + ttHash(uid0 + (x.RRULE ? '|' + k : x.rid ? '|' + x.rid : '')); if (seen.has(id)) return; seen.add(id); out.push({ ...f, id, date: k }); });
  });
  out.sort((a, b) => a.date.localeCompare(b.date) || a.s.localeCompare(b.s));
  return { src: ttHash(cal['X-WR-CALNAME'] || (evs[0] && (evs[0].UID || '').split('@')[1]) || 'ics'), evs: out, skipped };
}
// "WYK-E - Matematyka I (E)" → Matematyka I, Lecture
function ttTitle(s) {
  const m = /^([A-ZĆ]{1,4})(?:-[A-Z])?\s+-\s+(.+)$/.exec(s.trim()), kind = m && TT_KIND[m[1]];
  return kind ? { n: m[2].replace(/\s*\(E\)$/, '').slice(0, 120), kind } : { n: s.trim().slice(0, 120), kind: '' };
}
const ttSig = f => [f.full, f.date, f.s, f.e, f.room, f.who, f.place].join('|');
const ttAll = () => all('plan').filter(p => p.src);
const ttMore = p => [p.kind, p.room].filter(Boolean).join(' · ');

/* ---------- compare the file with what is already here, show it, then do it ---------- */
let ttP = null;
function ttCompare(c) {
  const p = { src: c.src, skipped: c.skipped, add: [], chg: [], gone: [], same: 0, hid: 0, n: c.evs.length, from: c.evs[0].date, to: c.evs[c.evs.length - 1].date }, ids = new Set(), subs = {};
  c.evs.forEach(f => {
    ids.add(f.id); (subs[f.n] = subs[f.n] || new Set()).add(f.kind || 'Event'); const o = S.recs[f.id];
    if (!o || (o.del && o.by === 'ics')) p.add.push(f);
    else if (o.del) p.hid++; // you deleted this one yourself, it stays deleted
    else if (o.sg !== ttSig(f)) p.chg.push(f); else p.same++;
  });
  // only inside the days the file covers, and never the past
  ttAll().forEach(o => { if (o.src === c.src && !ids.has(o.id) && o.date >= today() && o.date >= p.from && o.date <= p.to) p.gone.push(o); });
  p.subs = Object.entries(subs).map(([n, k]) => [n, [...k].join(', ')]);
  return p;
}
const ttDrop = id => { const r = S.recs[id]; if (r && !r.del) put({ id, type: 'plan', del: 1, by: 'ics' }); };
CHANGE['tt-file'] = el => {
  const file = el.files && el.files[0]; if (!file) return false;
  file.text().then(t => {
    const c = parseICS(t);
    if (!c) toast('That is not a calendar file. It should end with .ics');
    else if (!c.evs.length) toast('No classes with a time in that file');
    else { ttP = ttCompare(c); openDrawer('tt', ''); }
  }).catch(() => toast('Could not read that file'));
  el.value = ''; return false;
};
ACT['tt-open'] = () => { ttP = null; return openDrawer('tt', ''); };
ACT['tt-cancel'] = () => { ttP = null; renderDrawer(true); return false; };
ACT['tt-apply'] = () => {
  const p = ttP; if (!p) return false; ttP = null;
  const was = [...p.add, ...p.chg, ...p.gone].map(f => [f.id, S.recs[f.id]]);
  p.add.forEach(f => put({ ...f, type: 'plan', rep: 'once', skip: [], src: p.src, sg: ttSig(f), created: Date.now() }));
  p.chg.forEach(f => put({ ...S.recs[f.id], ...f, src: p.src, sg: ttSig(f) }));
  p.gone.forEach(o => ttDrop(o.id));
  setSet({ ttAt: Date.now() }); render(false); renderDrawer(true);
  toast(p.add.length && !p.chg.length && !p.gone.length ? plural(p.add.length, 'class', 'classes') + ' added' : 'Timetable updated', () => { was.forEach(([id, r]) => r ? put({ ...r }) : ttDrop(id)); render(false); });
  return false;
};
ACT['tt-clear'] = () => {
  const l = ttAll(); if (!l.length || !confirm(`Remove all ${l.length} imported classes? Blocks you added yourself stay.`)) return false;
  l.forEach(o => ttDrop(o.id)); render(false); renderDrawer(true);
  toast('Imported classes removed', () => { l.forEach(o => put({ ...o })); render(false); }); return false;
};
const ttPick = (l, c) => `<label class="btn ${c} tt-pick">${l}<input type="file" accept=".ics,text/calendar" data-ch="tt-file" aria-label="${l}"></label>`;
const ttRow = p => `<button class="ttr" data-act="tt-block" data-id="${p.id}"><b>${p.s}<small>${p.e}</small></b><span>${esc(p.n)}<small>${esc(ttMore(p) || p.place || '')}</small></span></button>`;
ACT['tt-block'] = el => openDrawer('plan', el.dataset.id, R(el.dataset.id).date);
DRAWERS.tt = () => {
  const demo = DEMO ? '<p class="hint">Demo mode is on, so an import here is only a try-out and is not saved. Turn Demo off first to keep it.</p>' : '';
  if (ttP) {
    const p = ttP, ch = p.add.length + p.chg.length + p.gone.length, st = (n, t) => n ? `<div><b>${n}</b><small>${t}</small></div>` : '';
    return drHead('Check your timetable', `${fmtDate(p.from)} to ${fmtDate(p.to)}`) + demo + `<div class="tt-sum">${st(p.add.length, 'new')}${st(p.chg.length, 'changed')}${st(p.gone.length, 'cancelled')}${st(p.same, 'unchanged')}</div>
      <div class="tt-subs">${p.subs.map(([n, k]) => `<div><b>${esc(n)}</b><small>${esc(k)}</small></div>`).join('')}</div>
      ${p.gone.length ? `<p class="hint">No longer in the file, so they will be removed: ${esc(p.gone.slice(0, 4).map(o => `${o.n} (${fmtDate(o.date)})`).join(', '))}${p.gone.length > 4 ? '…' : ''}</p>` : ''}
      ${p.hid ? `<p class="hint">${plural(p.hid, 'class', 'classes')} you deleted earlier will stay deleted.</p>` : ''}${p.skipped ? `<p class="hint">${plural(p.skipped, 'entry', 'entries')} could not be fully read (all-day, or an unusual repeat).</p>` : ''}
      <div class="dr-foot">${ch ? `<button class="btn primary" data-act="tt-apply">${p.add.length && !p.chg.length && !p.gone.length ? 'Add ' + plural(p.add.length, 'class', 'classes') : 'Update timetable'}</button><button class="btn" data-act="tt-cancel">Cancel</button>` : '<span class="meta">Everything is already up to date.</span><button class="btn" data-act="tt-cancel">OK</button>'}</div>`;
  }
  const l = ttAll().sort((a, b) => a.date.localeCompare(b.date) || a.s.localeCompare(b.s)), up = l.filter(p => p.date >= today()), days = {};
  up.slice(0, 80).forEach(p => { (days[p.date] = days[p.date] || []).push(p); });
  if (!l.length) return drHead('Timetable', 'Your classes, on the ring by themselves') + demo + `<ol class="tt-how"><li>Open your timetable in USOSweb and export it.</li><li>You get a file that ends with <b>.ics</b>.</li><li>Choose it here. You see what is inside before anything is added.</li></ol>${ttPick('Import timetable', 'primary')}<p class="hint">Import a newer file any time. Changed classes are updated, nothing is added twice, and your own blocks stay as they are.</p>`;
  return drHead('Timetable', up.length ? `${plural(up.length, 'class', 'classes')} ahead · until ${fmtDate(up[up.length - 1].date)}` : 'No classes ahead') + demo + `<div class="tt-top">${ttPick('Import a newer file', 'primary')}${SET().ttAt ? `<span class="meta">updated ${relDay(keyOf(SET().ttAt)).toLowerCase()}</span>` : ''}</div>
    <div class="tt-list">${Object.entries(days).map(([k, d]) => `<div class="tt-day"><h4>${fmtDate(k)}</h4>${d.map(ttRow).join('')}</div>`).join('') || empty('Import a newer file when the next plan is out.')}</div>
    <div class="dr-foot"><button class="btn danger" data-act="tt-clear">Remove imported classes</button></div>`;
};
