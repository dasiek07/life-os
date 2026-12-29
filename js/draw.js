'use strict';
/* ==========================================================================
   DRAW — make time by hand. Drag along the outer band of a ring to plan a
   block, along the inner band to write down focus. Grab the end of a block to
   make it longer. On a phone hold the finger still for a moment first, so the
   page can still be scrolled.
   ========================================================================== */
let drw = null, drwT = 0;
const dAng = (el, e) => { const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { m: ((Math.atan2(y, x) / Math.PI * 720 + 360 - noonTop()) + 2880) % 1440, d: Math.hypot(x, y) / Math.min(r.width, r.height) * 400 }; };
const NEWN = () => PL ? 'Nowy blok' : 'New block';
const buzz = n => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) {} };
function drwNote(a, b) {
  const w = drw.el, c = $('.dc-time', w), l = $('.dc-label', w), s = $('.dc-sub', w); if (c) { c.classList.add('w'); c.textContent = `${fromMin(a)} – ${b >= 1440 ? '24:00' : fromMin(b)}`; } if (l) l.textContent = dur(b - a); if (s) s.textContent = drw.band === 'f' ? 'Focus that day' : drw.mode === 'new' ? 'New block' : drw.p.n;
}
function drwPaint() {
  const [a, b] = drw.r, svg = $('.dial', drw.el), [wp, wf] = RINGW[SET().ringw] || RINGW.normal; let g = $('.dgh', svg); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('class', 'dgh'); svg.appendChild(g); }
  ro = noonTop(); g.setAttribute('d', drw.band === 'f' ? sector(RF - wf / 2 + 1, RF + wf / 2 - 1, a, b) : sector(RP - wp / 2, RP + wp / 2, a, b)); ro = 0; g.style.setProperty('--c', drw.c);
  const n = a + '|' + b; if (drw.n !== n) { drw.n = n; if (a % 30 === 0 || b % 30 === 0) snd('tick'); drwNote(a, b); }
}
function drwOn() { if (!drw || drw.on) return; drw.on = true; document.body.classList.add('dragging', 'drawing'); hideTip(); if (drw.touch) buzz(12); else snd('grab'); drwPaint(); }
function drwOff() { clearTimeout(drwT); document.body.classList.remove('dragging', 'drawing'); const d = drw; drw = null; if (d) $$('.dgh', d.el).forEach(x => x.remove()); return d; }
document.addEventListener('pointerdown', e => {
  if (e.button || !e.target.closest || drw) return; const el = e.target.closest('#view .dial-wrap[data-ring]'); if (!el || e.target.closest('.rl')) return;
  const k = el.dataset.ring, p = dAng(el, e), touch = e.pointerType !== 'mouse', wp = (RINGW[SET().ringw] || RINGW.normal)[0], grid = v => { const near = blocksFor(k).flatMap(b => [b.a, b.b]).find(x => Math.abs(x - v) <= 10); return near != null && p.d > RP - wp / 2 - 3 ? near : Math.round(v / 15) * 15; }, base = { el, k, x: e.clientX, y: e.clientY, touch, prev: p.m, acc: 0, on: false };
  const ev = e.target.closest('.ev[data-ev]');
  if (ev) {
    const r = R(ev.dataset.id); if (!r || r.src || r.type === 'task' && r.done) return; const a = toMin(r.s), b = blockEnd(r.s, r.e), end = Math.abs(p.m - b) <= Math.min(12, (b - a) / 4), beg = Math.abs(p.m - a) <= Math.min(12, (b - a) / 4);
    if (!touch && !end && !beg) return; // the mouse moves whole blocks in play.js
    drw = { ...base, band: 'p', mode: end ? 'end' : beg ? 'start' : 'move', p: { id: r.id, n: r.n || r.title, s: r.s, e: r.e || '' }, a, b, r: [a, b], c: colOf(r.n || r.title) };
  } else if (e.target.closest('.fs')) return;
  else if (p.d > RP - wp / 2 - 3 && p.d < 199) drw = { ...base, band: 'p', mode: 'new', a: grid(p.m), r: [grid(p.m), grid(p.m) + 15], c: '#ffffff' };
  else if (p.d > 122 && p.d <= RP - wp / 2 - 3 && k <= today()) drw = { ...base, band: 'f', mode: 'new', a: grid(p.m), r: [grid(p.m), grid(p.m) + 15], c: typeOf(T.cat || (ftypes()[0] || {}).id).c };
  if (drw && touch) drwT = setTimeout(drwOn, 380);
});
document.addEventListener('pointermove', e => {
  const d = drw; if (!d) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y);
  if (!d.on) { if (d.touch) { if (far > 9) drwOff(); return; } if (far < 6) return; drwOn(); }
  const m = dAng(d.el, e).m; let s = m - d.prev; if (s > 720) s -= 1440; if (s < -720) s += 1440; d.acc += s; d.prev = m;
  const v = Math.round(d.acc / 5) * 5, L0 = d.b - d.a;
  if (d.mode === 'new') { const z = d.band === 'f' ? d.a + v : Math.round((d.a + d.acc) / 15) * 15; d.r = [clamp(Math.min(d.a, z), 0, 1430), clamp(Math.max(d.a, z, Math.min(d.a, z) + 10), 10, 1440)]; }
  else if (d.mode === 'end') d.r = [d.a, clamp(d.b + v, d.a + 5, 1439)]; else if (d.mode === 'start') d.r = [clamp(d.a + v, 0, d.b - 5), d.b];
  else { const a = clamp(d.a + v, 0, 1440 - L0); d.r = [a, a + L0]; }
  drwPaint();
});
// a finger that is drawing must not scroll the page
document.addEventListener('touchmove', e => { if (drw && drw.on || calDrag && calDrag.on || fdr && !fdr.wait || sp && sp.on) if (e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (drw || calDrag || fdr) e.preventDefault(); });
document.addEventListener('pointercancel', () => { if (drwOff()) render(false); });
document.addEventListener('pointerup', () => {
  const d = drwOff(); if (!d) return; if (!d.on) return; eatClick(); const [a, b] = d.r, z = Math.min(b, 1439);
  if (d.mode === 'new' && Math.abs(d.acc) < 4) { setTimeout(() => render(false), 0); return; }
  if (d.mode !== 'new') { const f = { s: fromMin(a), e: fromMin(z) }; upd(d.p.id, f); snd('drop'); toast(`${mk(d.p.n)}: ${f.s}–${f.e}`, () => { upd(d.p.id, { s: d.p.s, e: d.p.e }); render(false); }); setTimeout(() => render(false), 0); return; }
  if (d.band === 'f') { const r = addManual(d.k, a, b, '', T.cat || (ftypes()[0] || {}).id || ''); setTimeout(() => { render(false); if (r && r.id) openDrawer('sess', r.id); }, 0); return; }
  setTimeout(() => planNew(d.k, a, z), 0);
});
// a drawn block exists at once; the panel only asks for its name
function planNew(k, a, b, more = {}) { const r = add('plan', { n: NEWN(), s: fromMin(a), e: fromMin(Math.min(1439, b)), rep: 'once', date: k, skip: [], ...more }); snd('add'); render(false); openDrawer('plan', r.id, k); const i = $('#dPlan'); if (i) { i.focus({ preventScroll: true }); i.select(); } return r; }
ACT['plan-new'] = el => { const k = el.dataset.k || today(), busy = blocksFor(k); let a = k === today() ? Math.min(1380, Math.ceil((nowMin() + 5) / 30) * 30) : 540; for (let i = 0; i < 40; i++) { const h = busy.find(b => a < b.b && a + 60 > b.a); if (!h || h.b > 1379) break; a = Math.ceil(h.b / 15) * 15; } planNew(k, a, a + 60); return false; };
