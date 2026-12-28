'use strict';
/* ==========================================================================
   PLAY — how the app feels under your hands: a sound for what you do, the mouse
   wheel, hold and move, and the keyboard (arrows or WASD).
   ========================================================================== */
let sndN = 0;
const snd = (n, a) => { sndN++; AU.play(n, a); };

/* ---------- sounds ---------- */
{
  const g0 = go; go = id => { const l = tabList().map(t => t[0]), d = l.indexOf(id) < l.indexOf(shown) && id !== 'settings' ? -1 : 1; if (id !== shown) snd('tab', d); return g0(id); };
  const o0 = openDrawer; openDrawer = (...a) => { snd('open'); return o0(...a); };
  const c0 = closeDrawer; closeDrawer = () => { if (drawer) snd('close'); return c0(); };
  const y0 = dyGo; dyGo = k => { snd('step', k < dDay() ? -1 : 1); return y0(k); };
  const v0 = vaultArrow; vaultArrow = k => { snd('step', /Left|Up/.test(k) ? -1 : 1); return v0(k); };
  const q0 = qbOpen; qbOpen = () => { if (!qb) snd('open'); return q0(); };
  const e0 = dragEnd; dragEnd = (e, ok) => { const was = dg && dg.g, t = dg && dg.t; e0(e, ok); if (was) snd(ok && t ? 'drop' : 'off'); };
  const s0 = tmStart; tmStart = (...a) => { snd('start'); return s0(...a); };
  chime = () => AU.play('end', null, true);
  const GO = new Set(['go', 'noop', 'settings-open', 'mus', 'lang', 'au-t', 'au-style', 'au-skip', 'au-kit', 'intro-play']);
  const TICK = /^(task-toggle|tk-done|dl-done|goal-done|ms-toggle|sub-toggle|habit-day)$/;
  const plain = (n, el, on, r) => {
    const v = +((el.dataset || {}).v);
    if (TICK.test(n)) { snd(on ? 'undo' : 'done'); if (!on && r) burst(r); }
    else if (n === 'mood') snd('mood', clamp(v || 0, 0, 4));
    else if (/-del$|^(v-clear|tm-reset|tt-clear|plan-skip)$/.test(n)) snd('del');
    else if (/^(pref-t|pref-l|tab-vis|demo-toggle|j-tag|v-tag|ttag|tx-rep)$/.test(n)) snd(on ? 'off' : 'on');
    else if (/-day$|month$|^(v-step|v-mon|j-year|j-shift|j-range|v-random)$/.test(n)) snd('step', v < 0 ? -1 : 1);
    else if (/^(water|dl-prep|tt-apply|plan-copy)$/.test(n)) snd('add');
    else if (n === 'toast-undo') snd('undo'); else if (n === 'tm-stop') snd('done');
    else if (n === 'tm-go' || n === 'tm-tap') snd(T.run ? 'start' : 'pause'); else snd('tap');
  };
  for (const n in ACT) {
    if (GO.has(n)) continue; const f = ACT[n];
    ACT[n] = (el, e) => { const c = sndN, on = !!(el && el.classList && el.classList.contains('on')), r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null, x = f(el, e); if (c === sndN) plain(n, el || {}, on, r); return x; };
  }
  for (const n in FORM) { if (n === 'sign-in') continue; const f = FORM[n]; FORM[n] = el => { const c = sndN, r = f(el); if (c === sndN) snd(r === false ? 'no' : 'add'); return r; }; }
}
// a small ring of light where something was completed
function burst(r) {
  if (SET().motion !== 'full' || !r.width || r.width > 60) return;
  const e = document.createElement('i'); e.className = 'burst'; e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + r.height / 2 + 'px'; document.body.append(e);
  e.animate([{ transform: 'scale(.35)', opacity: .9 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).onfinish = () => e.remove();
}

/* ---------- music in the header ---------- */
const auRow = (k, v, l, s) => `<div class="aur"><button class="sw" role="switch" data-act="au-t" data-f="${k}" aria-label="${l}"><i></i></button><span>${l}</span><input class="rng" type="range" min="0" max="100" data-in="au" data-f="${v}" aria-label="${s}"></div>`;
ACT.mus = () => { AU.set('music', AU.P.music ? 0 : 1); snd(AU.P.music ? 'on' : 'off'); return false; };
ACT['au-t'] = el => { const k = el.dataset.f; if (AU.P[k]) snd('off'); AU.set(k, AU.P[k] ? 0 : 1); if (AU.P[k]) snd('on'); if (k === 'auto') setRefresh(); return false; };
// choosing a style also means you want to hear it
ACT['au-style'] = el => { const v = el.dataset.v; AU.P.auto = 0; AU.set('style', v); if (!AU.P.music) AU.set('music', 1); snd('tap'); setRefresh(); return false; };
ACT['au-skip'] = el => { const l = Object.keys(STYLES), i = l.indexOf(AU.now), v = l[(i + (+el.dataset.v) + l.length) % l.length]; return ACT['au-style']({ dataset: { v } }); };
CHANGE['au-sel'] = el => { AU.set(el.dataset.f, el.value); setRefresh(); return false; };
ACT['au-kit'] = el => { const f = el.dataset.f; AU.set(f, el.dataset.v); (f === 'kit' ? [['tap'], ['tab', 1], ['open']] : [['add'], ['done']]).forEach(([n, a], i) => setTimeout(() => AU.play(n, a, true), 30 + i * 380)); setRefresh(); return false; };
ACT.lang = el => { if (el.dataset.v !== LANG) setLang(el.dataset.v || (PL ? 'en' : 'pl')); return false; };
let auT = 0;
INPUT.au = el => { AU.set(el.dataset.f, +el.value); if (el.dataset.f === 'svol') { clearTimeout(auT); auT = setTimeout(() => AU.play('tap', 0, true), 90); } };
function auPaint() {
  $$('[data-act="au-t"]').forEach(b => { const on = !!AU.P[b.dataset.f]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  $$('.rng[data-in=au]').forEach(i => { const v = AU.P[i.dataset.f]; if (+i.value !== v) i.value = v; i.style.setProperty('--v', v + '%'); });
  const ms = $('#musNow'); if (ms) { ms.textContent = STYLES[AU.now].n; $('#musWhy').textContent = AU.P.auto ? 'by the time of day' : ''; } $$('.mst').forEach(b => { b.classList.toggle('now', b.dataset.v === AU.now); b.classList.toggle('live', AU.on); });
  const m = $('#musBtn'); m.classList.toggle('on', !!AU.P.music); m.classList.toggle('live', AU.on); m.setAttribute('aria-checked', !!AU.P.music);
}
$('#musPop').innerHTML = '<div class="mnow"><button class="ic" data-act="au-skip" data-v="-1" aria-label="Previous style">‹</button><div><b id="musNow"></b><small id="musWhy"></small></div><button class="ic" data-act="au-skip" data-v="1" aria-label="Next style">›</button></div>' + auRow('music', 'vol', 'Music', 'Music volume') + auRow('sfx', 'svol', 'Sound effects', 'Effects volume') + '<button class="link" data-act="settings-open" data-sec="sound">More in Settings</button>';
AU.onChange(auPaint); setTimeout(auPaint, 0);

/* ---------- mouse wheel ----------
   Lists scroll as always. Anywhere else the wheel moves what is under it. */
let whA = 0, whT = 0;
function notch(e) {
  const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 33 : 1), t = performance.now();
  if (t - whT > 250 || d * whA < 0) whA = 0; whA += d; if (Math.abs(whA) < 60 || t - whT < 90) return 0;
  const s = Math.sign(whA); whA = 0; whT = t; return s;
}
const scrolls = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n; } return null; };
const stepBtn = (box, d) => box && [...box.querySelectorAll(`[data-act$="-day"][data-v="${d}"],[data-act="m-month"][data-v="${d}"],[data-act="v-step"][data-v="${d}"],[data-act="j-year"][data-v="${d}"]`)].find(b => !b.closest('.list'));
document.addEventListener('wheel', e => {
  if (e.defaultPrevented || e.ctrlKey || !e.target.closest) return; const el = e.target, q = s => el.closest(s); let d;
  if (q('.musw')) { e.preventDefault(); const r = el.closest('.rng'), f = r ? r.dataset.f : 'vol'; AU.set(f, clamp(AU.P[f] - Math.sign(e.deltaY) * 4, 0, 100)); return; }
  if (q('.rng') && el.dataset.in !== 'au') { e.preventDefault(); e.deltaY < 0 ? el.stepUp() : el.stepDown(); el.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (q('.rng')) { e.preventDefault(); const f = el.dataset.f; AU.set(f, clamp(AU.P[f] - Math.sign(e.deltaY) * 4, 0, 100)); return; }
  if (el === document.activeElement && el.matches('input[type=number]')) { e.preventDefault(); if ((d = notch(e))) { d < 0 ? el.stepUp() : el.stepDown(); el.dispatchEvent(new Event('input', { bubbles: true })); snd('step', -d); } return; }
  if (innerWidth <= 1100 || drawer || tour || qb) return;
  if (q('.tabs')) { e.preventDefault(); if ((d = notch(e))) tabStep(d); return; }
  const card = q('#view .card,#view .ktop'); if (!card) return;
  if (q('.gx')) { e.preventDefault(); galZoom(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016))); return; }
  if (scrolls(el)) return;
  const segs = q('.segs'); if (segs) { e.preventDefault(); if ((d = notch(e))) { const l = [...segs.children], n = l[l.findIndex(b => b.classList.contains('on')) + d]; if (n) n.click(); } return; }
  if (q('.ktop')) { e.preventDefault(); if ((d = notch(e))) tkStep(d); return; }
  if (route === 'today' && q('.h-orbit')) { e.preventDefault(); if ((d = notch(e))) ringWalk(d); return; }
  if (!stepBtn(card, 1) && !stepBtn(card, -1)) return; e.preventDefault();
  if ((d = notch(e))) { const b = stepBtn(card, d); if (b && !b.disabled) b.click(); }
}, { passive: false });
function tabStep(d) { const l = visTabs().map(t => t[0]), i = l.indexOf(route), n = l[i < 0 ? 0 : i + d]; if (n && n !== route) go(n); }
// on Today the wheel goes from event to event
function ringWalk(d) { const l = blocksFor(today()).map(b => b.id); if (!l.length) return; let i = l.indexOf(hoverEv); if (i < 0) { const nm = nowMin(), b = blocksFor(today()); i = b.findIndex(x => x.b > nm); i = (i < 0 ? l.length : i) - (d > 0 ? 1 : 0); } setHover(l[clamp(i + d, 0, l.length - 1)]); snd('step', d); }

/* ---------- the galaxy: wheel comes closer, hold moves it ---------- */
let gz = { s: 1, x: 0, y: 0 }, gzT = 0;
function galPaint() {
  const cv = $('#galaxy'); if (!cv || !gal) return; const mx = gal.W * (gz.s - 1) / 2, my = gal.H * (gz.s - 1) / 2; gz.x = clamp(gz.x, -mx, mx); gz.y = clamp(gz.y, -my, my);
  cv.style.transform = gz.s === 1 ? '' : `translate(${gz.x}px,${gz.y}px) scale(${gz.s})`; const t = $('#gtip'); if (t) t.classList.remove('on');
  clearTimeout(gzT); gzT = setTimeout(() => { const c = $('#galaxy'); if (c) drawGalaxy(c, false); }, 160);
}
function galZoom(cx, cy, f) {
  const cv = $('#galaxy'); if (!cv || !gal) return; const r = cv.parentElement.getBoundingClientRect(), px = (cx - r.left - r.width / 2) / Z, py = (cy - r.top - r.height / 2) / Z, s = clamp(gz.s * f, 1, 5), k = s / gz.s;
  gz.x = px - (px - gz.x) * k; gz.y = py - (py - gz.y) * k; gz.s = s < 1.02 ? 1 : s; galPaint();
}
document.addEventListener('dblclick', e => { if (e.target.id === 'galaxy') { gz = { s: 1, x: 0, y: 0 }; galPaint(); } });

/* ---------- hold and move ---------- */
let hold = null;
const angOf = (r, e) => Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
const eatClick = () => { const f = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', f, { capture: true, once: true }); setTimeout(() => removeEventListener('click', f, true), 40); };
document.addEventListener('pointerdown', e => {
  if (drw || calDrag || e.button || e.pointerType === 'touch' || !e.target.closest || innerWidth <= 1100) return; const t = e.target, q = s => t.closest(s), base = { x: e.clientX, y: e.clientY, on: false };
  if (t.id === 'galaxy') { if (gz.s > 1) hold = { ...base, k: 'gal', gx: gz.x, gy: gz.y }; return; }
  const dial = q('.h-orbit .dial-wrap'), ev = dial && t.closest('.ev[data-ev]');
  if (ev) {
    const p = R(ev.dataset.id); if (!p || p.src) return; const a = toMin(p.s), r = dial.getBoundingClientRect();
    hold = { ...base, k: 'ev', el: ev, p, r, a, b: blockEnd(p.s, p.e), last: angOf(r, e), acc: 0, dm: 0 }; return;
  }
  if (route === 'calendar' && cView() === 'circle' && dial && !q('button')) { const r = dial.getBoundingClientRect(); stStop(); hold = { ...base, k: 'turn', el: dial, r, last: angOf(r, e), acc: 0, s0: stEl().scrollLeft }; return; }
  const strip = q('.dy-s'); if (strip) { stStop(); hold = { ...base, k: 'strip', s0: strip.scrollLeft, v: 0, py: e.clientX, pt: performance.now() }; return; }
  if (q('[data-drag],input,textarea,select,[contenteditable],[data-track],[data-fdial],.winbar,.rng')) return;
  const s = scrolls(t); if (s && s !== document.documentElement) { const r = s.getBoundingClientRect(); if (e.clientX < r.right - 12) hold = { ...base, k: 'list', el: s, top: s.scrollTop, v: 0, py: e.clientY, pt: performance.now() }; }
});
document.addEventListener('pointermove', e => {
  if (dg && dg.g && !dg.snd) { dg.snd = 1; snd('grab'); }
  const h = hold; if (!h) return; if (!e.buttons) { holdEnd(e, false); return; }
  if (!h.on) { if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 7) return; h.on = true; document.body.classList.add('dragging'); hideTip(); const s = getSelection(); if (s) s.removeAllRanges(); if (h.k !== 'list') snd('grab'); }
  if (h.k === 'gal') { gz.x = h.gx + (e.clientX - h.x) / Z; gz.y = h.gy + (e.clientY - h.y) / Z; galPaint(); return; }
  if (h.k === 'list') { const t = performance.now(), dt = Math.max(1, t - h.pt); h.v = h.v * .6 + (h.py - e.clientY) / dt * .4; h.py = e.clientY; h.pt = t; h.el.scrollTop = h.top + (h.y - e.clientY) / Z; return; }
  if (h.k === 'strip') { const s = stEl(), t = performance.now(), dt = Math.max(1, t - h.pt); if (!s) return; h.v = h.v * .6 + (h.py - e.clientX) / dt * .4; h.py = e.clientX; h.pt = t; stMove = stHand = 1; s.scrollLeft = h.s0 + (h.x - e.clientX) / Z; return; }
  const a = angOf(h.r, e); let d = a - h.last; if (d > 180) d -= 360; if (d < -180) d += 360; h.last = a; h.acc += d;
  if (h.k === 'turn') { const s = stEl(); if (!s) return; stMove = stHand = 1; s.scrollLeft = h.s0 + h.acc / 26 * stW(s); return; }
  // an event travels around the ring in steps of five minutes
  h.dm = clamp(Math.round((h.a + h.acc * 4) / 5) * 5, 0, 1440 - (h.b - h.a)) - h.a; const el = $(`#view .ev[data-id="${h.p.id}"]`); if (!el) return;
  el.setAttribute('transform', `rotate(${h.dm / 4} 200 200)`); el.classList.add('hi');
  const m = h.a + h.dm, note = `${fromMin(m)} – ${fromMin(m + h.b - h.a)}`; if (h.note !== note) { h.note = note; const c = $('#view .dc-time'); if (c) { if (!h.was) h.was = c.textContent; c.textContent = fromMin(m); } const s = $('#view .dc-sub'); if (s) s.textContent = note; if (m % 15 === 0) snd('tick'); }
});
function holdEnd(e, ok) {
  const h = hold; hold = null; if (!h || !h.on) return; document.body.classList.remove('dragging'); eatClick();
  if (h.k === 'list') { let v = clamp(h.v, -4, 4), last = performance.now(); if (Math.abs(v) < .15 || last - h.pt > 60) return; const f = t => { const dt = Math.min(40, t - last); last = t; h.el.scrollTop += v * dt / Z; v *= Math.pow(.995, dt); if (Math.abs(v) > .02 && !hold) requestAnimationFrame(f); }; requestAnimationFrame(f); return; }
  if (h.k === 'turn' || h.k === 'strip') { stHand = 0; const s = stEl(); if (s) stTo(Math.round(stPos(s) + (h.k === 'strip' && performance.now() - h.pt < 60 ? clamp(h.v, -5, 5) * 260 / Z / stW(s) : 0))); return; }
  if (h.k === 'ev') {
    const el = $(`#view .ev[data-id="${h.p.id}"]`); if (el) el.removeAttribute('transform');
    if (ok && h.dm) { const was = { s: h.p.s, e: h.p.e }, m = h.a + h.dm; upd(h.p.id, { s: fromMin(m), e: h.p.e ? fromMin(m + h.b - h.a) : h.p.e }); snd('drop'); toast(`Moved to ${fromMin(m)}`, () => { upd(h.p.id, was); render(false); }); }
    setTimeout(() => { const c = $('#view .dc-time'); if (c && h.was) c.textContent = h.was; render(false); }, 0);
  }
}
document.addEventListener('pointerup', e => holdEnd(e, true)); document.addEventListener('pointercancel', e => holdEnd(e, false));
document.addEventListener('dragstart', e => { if (hold) e.preventDefault(); });

/* ---------- keyboard ----------
   WASD are the arrows. Arrows walk to the nearest thing on the page. */
const WASD = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' };
addEventListener('keydown', e => {
  if (!e.isTrusted && !e._t || e.ctrlKey || e.metaKey || e.altKey || isTyping() || qb || introOn) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, to = WASD[k];
  if (to) { e.preventDefault(); e.stopImmediatePropagation(); e.target.dispatchEvent(new KeyboardEvent('keydown', { key: to, bubbles: true, cancelable: true })); return; }
  if (tour || e.repeat) return;
  if (k === 'm') { e.preventDefault(); ACT.mus(); toast(AU.P.music ? 'Music on' : 'Music off'); }
  else if ((k === 'q' || k === 'e') && !drawer) { e.preventDefault(); tabStep(k === 'q' ? -1 : 1); }
  else if (k === 'f' || k === 'F11') { if (k === 'F11' && !window.__TAURI_INTERNALS__) return; e.preventDefault(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
  else if (k === 'Enter' || k === ' ') { const a = document.activeElement; if (!a || !a.matches('[data-act],.tk') || /^(BUTTON|A|INPUT|SELECT)$/.test(a.tagName)) return; const c = k === ' ' && a.querySelector('.chk'); if (k === ' ' && !c) return; e.preventDefault(); e.stopImmediatePropagation(); (c || a).click(); }
}, true);
const NAVQ = 'button:not([disabled]),[data-act],.tk,select';
function walk(key) {
  const root = drawer ? $('#drawer') : $('#view'), cur = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null, W = innerWidth, H = innerHeight;
  const l = [...root.querySelectorAll(NAVQ)].filter(e => e !== cur && !e.closest('svg') && !e.parentElement.closest(NAVQ)).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width > 3 && r.height > 3 && r.left < W && r.right > 0);
  if (!l.length) return false; let best = null, bd = 1e9;
  if (!cur) { const f = l.find(([e, r]) => r.top >= 0 && r.top < H && e.matches('.task,.tk,.lrow,.row,.gcard,.dl')) || l[0]; best = f[0]; }
  else {
    const c = cur.getBoundingClientRect(), v = /Up|Down/.test(key), s = /Down|Right/.test(key) ? 1 : -1;
    for (const [e, r] of l) {
      const along = v ? (s > 0 ? r.top - c.top : c.bottom - r.bottom) : (s > 0 ? r.left - c.left : c.right - r.right); if (along < 4) continue;
      const gap = v ? Math.max(0, r.left - c.right, c.left - r.right) : Math.max(0, r.top - c.bottom, c.top - r.bottom), off = v ? Math.abs(r.left - c.left) : Math.abs(r.top + r.height / 2 - c.top - c.height / 2);
      const d = along + gap * 4 + off * .35; if (d < bd) { bd = d; best = e; }
    }
  }
  if (!best) return true; if (best.tabIndex < 0) best.tabIndex = 0;
  best.focus({ preventScroll: true, focusVisible: true }); best.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); snd('tick'); return true;
}
