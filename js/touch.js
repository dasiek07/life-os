'use strict';
/* ==========================================================================
   TOUCH — phone and tablet. The tabs move to the bottom where the thumb is,
   panels come up as sheets, rows can be swiped, cards turn like pages.
   ========================================================================== */
const TICO = {
  today: '<circle cx="12" cy="12" r="8.300"/><path d="M12 7.300V12l3.200 2"/>', days: '<circle cx="12" cy="12" r="8.300" stroke-dasharray="7 3.200"/><circle cx="12" cy="12" r="3"/>', calendar: '<circle cx="9.300" cy="12" r="5.800"/><circle cx="14.700" cy="12" r="5.800"/>', tasks: '<path d="M4.500 7l1.700 1.700L9.300 5.500M12.500 7.200h7M4.500 16l1.700 1.700 3.100-3.200M12.500 16.200h7"/>',
  focus: '<circle cx="12" cy="13.200" r="7"/><path d="M12 13.200V9.600M9.800 3.500h4.400M12 3.500v2.700"/>', goals: '<path d="M3.500 19L9.500 9l3.700 5.500L16 11l4.500 8zM9.500 9V4.200l4 1.700-4 1.700"/>', habits: '<circle cx="12" cy="12" r="8.300"/><path d="M8.300 12.300l2.600 2.600 4.900-5.300"/>', journal: '<path d="M19.600 14.400A8 8 0 1 1 9.600 4.400a6.400 6.400 0 0 0 10 10z"/>', vault: '<path d="M5 5.500h5.500A1.500 1.500 0 0 1 12 7v12.500a2 2 0 0 0-2-1.500H5zM19 5.500h-5.500A1.500 1.500 0 0 0 12 7v12.500a2 2 0 0 1 2-1.500h5z"/>', money: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500v9M14.500 9.500c-.5-.8-1.400-1.200-2.500-1.200-1.500 0-2.500.7-2.500 1.800 0 2.600 5.200 1.200 5.200 3.900 0 1.200-1.100 1.900-2.700 1.900-1.200 0-2.200-.4-2.800-1.300"/>', body: '<path d="M3.500 12.500h4l2-5.500 4.200 10.500 2.300-5h4.500"/>', more: '<circle cx="6" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18" cy="12" r="1.300"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900L18 18M18 6l-2.100 2.100M8.100 15.900L6 18"/>',
};
const small = () => innerWidth <= 1100;
{ const n = document.createElement('nav'); n.id = 'bnav'; n.className = 'bnav'; n.setAttribute('aria-label', PL ? 'Zakładki' : 'Tabs'); document.body.append(n); }
function navPaint() {
  const e = $('#bnav'); if (!small()) { if (e.childElementCount) e.innerHTML = ''; return; } const l = visTabs(), max = innerWidth < 700 ? 6 : 9, cut = l.length > max ? l.slice(0, max - 1) : l, inMore = !cut.some(t => t[0] === route);
  patch(e, cut.map(([id, n]) => `<button class="${id === route ? 'on' : ''}" data-act="go" data-v="${id}">${svgI(TICO[id])}<span>${n}</span>${id === 'focus' && L.timer && L.timer.run ? '<i class="rec"></i>' : ''}</button>`).join('') + (cut.length < l.length || innerWidth < 700 ? `<button class="${inMore ? 'on' : ''}" data-act="nav-more">${svgI(TICO.more)}<span>More</span></button>` : ''));
}
{ const p0 = paintHeader; paintHeader = (...a) => { p0(...a); navPaint(); }; addEventListener('resize', navPaint); }
ACT['nav-more'] = () => openDrawer('more', '');
ACT['more-go'] = el => { closeDrawer(); go(el.dataset.v); return false; };
ACT['more-set'] = el => { closeDrawer(); ACT['settings-open'](el); return false; };
DRAWERS.more = () => drHead('Everything') + `<div class="mog">${visTabs().map(([id, n]) => `<button class="${id === route ? 'on' : ''}" data-act="more-go" data-v="${id}">${svgI(TICO[id])}<span>${n}</span></button>`).join('')}<button data-act="more-set">${svgI(TICO.settings)}<span>Settings</span></button></div>
  <div class="opt"><div><b>Music</b><small>${STYLES[AU.now].n}</small></div><div class="octl"><button class="ic" data-act="au-skip" data-v="1">Next style</button>${sw(AU.P.music, 'data-act="mus2"', 'Music')}</div></div>
  <div class="opt"><div><b>Sound effects</b></div><div class="octl">${sw(AU.P.sfx, 'data-act="sfx2"', 'Sound effects')}</div></div>
  <div class="opt"><div><b>Notifications</b><small>${Ntf.me.on ? 'On for this device' : 'Off on this device'}</small></div><div class="octl"><button class="ic" data-act="more-set" data-sec="notify">Change</button></div></div>
  <div class="opt"><div><b>Account</b><small>${Sync.user ? esc(Sync.user.email) : 'Not signed in'}</small></div><div class="octl"><button class="ic" data-act="more-set" data-sec="account">Open</button></div></div>`;
ACT.mus2 = () => { ACT.mus(); renderDrawer(); return false; };
ACT.sfx2 = () => { AU.set('sfx', AU.P.sfx ? 0 : 1); renderDrawer(); return false; };

/* ---------- swipe ---------- */
let sp = null;
const NOSW = '[data-slide],.jwk,.hrws,.glm,.cps,.hbs,.cw,.cvw,.segs,.dy-s,.gx,.dy-pop,input,textarea,select,.rng,.tlx,[data-fdial],.yh,.j-year,.tabrow';
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || !e.target.closest || !e.isPrimary) return; const t = e.target, row = t.closest('[data-swipe]'), sheet = t.closest('#drawer');
  if (sheet) { const s = $('.dr-in', sheet); if (!s || t.closest('input,textarea,select,[data-grip],.rng,.segs')) return;
    // phone: pull the sheet down; tablet: push the panel out to the right
    if (innerWidth > 760) sp = { k: 'side', el: sheet, x: e.clientX, y: e.clientY, t: performance.now() }; else if (s.scrollTop <= 0 || t.closest('.dr-head')) sp = { k: 'sheet', el: sheet, x: e.clientX, y: e.clientY, t: performance.now() }; return; }
  if (row) { sp = { k: 'row', el: row, id: row.dataset.id, r: row.getBoundingClientRect(), x: e.clientX, y: e.clientY }; return; }
  const card = t.closest('#view .card'); if (!card || t.closest(NOSW)) return; if (stepBtn(card, 1) || stepBtn(card, -1)) sp = { k: 'card', el: card, x: e.clientX, y: e.clientY, t: performance.now() };
});
document.addEventListener('pointermove', e => {
  const s = sp; if (!s || e.pointerType === 'mouse') return; if (drw && drw.on || calDrag && calDrag.on) { sp = null; return; } const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (!s.on) { if (s.k === 'sheet' ? dy < -6 || Math.abs(dx) > 14 : s.k === 'side' && dx < -10 || Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx) * .7) { sp = null; return; } if (s.k === 'sheet' ? dy < 10 : Math.abs(dx) < 18 || Math.abs(dx) < Math.abs(dy) * 1.8) return; s.on = 1; if (s.k === 'row') { s.u = document.createElement('div'); s.u.className = 'swu'; document.body.append(s.u); } }
  s.dx = dx; s.dy = dy;
  if (s.k === 'sheet') { s.el.style.transition = 'none'; s.el.style.transform = `translateY(${Math.max(0, dy)}px)`; }
  else if (s.k === 'side') { s.el.style.transition = 'none'; s.el.style.transform = `translateX(${Math.max(0, dx)}px)`; }
  else if (s.k === 'row') {
    const go1 = Math.abs(dx) > 100, t = R(s.id) || {}; if (go1 !== s.go) { s.go = go1; if (go1) buzz(10); } s.el.style.transform = `translateX(${dx / Z}px)`;
    s.u.className = `swu ${dx > 0 ? 'ok' : 'mv'} ${go1 ? 'go' : ''}`; s.u.textContent = tr(dx > 0 ? 'Done' : t.due === today() ? 'Tomorrow' : 'Today'); s.u.style.cssText = `top:${s.r.top}px;height:${s.r.height}px;width:${Math.max(0, Math.abs(dx) - 6)}px;${dx > 0 ? `left:${s.r.left}px` : `left:${s.r.right + dx + 6}px`}`;
  } else if (s.k === 'card') { const b = $('.cl-b,.vp-m .list,.rw', s.el); if (b && SET().motion === 'full') { b.style.transform = `translateX(${clamp(dx * .35, -70, 70)}px)`; s.b = b; } }
});
function swEnd(ok) {
  const s = sp; sp = null; if (!s || !s.on) return; eatClick(); const dx = s.dx || 0, dy = s.dy || 0;
  if (s.k === 'side') { s.el.style.transition = ''; s.el.style.transform = ''; if (ok && (dx > 130 || dx > 45 && performance.now() - s.t < 280)) closeDrawer(); return; }
  if (s.k === 'sheet') { s.el.style.transition = ''; s.el.style.transform = ''; if (ok && (dy > 120 || dy > 40 && performance.now() - s.t < 260)) closeDrawer(); return; }
  if (s.k === 'row') { s.u.remove(); s.el.animate([{ transform: s.el.style.transform }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' }); s.el.style.transform = ''; if (!ok || !s.go) return; const t = R(s.id); if (!t) return; const f = dx > 0 ? 'task-toggle' : 'task-due'; setTimeout(() => { if (ACT[f]({ dataset: { id: s.id, v: t.due === today() ? 'tomorrow' : 'today' }, closest: () => null, classList: s.el.classList }) !== false) render(false); }, 60); return; }
  if (s.b) { s.b.style.transform = ''; } if (ok && Math.abs(dx) > 60) { const b = stepBtn(s.el, dx < 0 ? 1 : -1); if (b && !b.disabled) setTimeout(() => b.click(), 50); }
}
document.addEventListener('pointerup', () => swEnd(true)); document.addEventListener('pointercancel', () => swEnd(false));
/* ---------- slide and hold ----------
   [data-slide]: put a finger on one of the choices and slide to another, it counts where you let go.
   The bar at the bottom works the same way. [data-hold]: a longer press opens the details. */
let sl = null, hd = null;
const slAt = (s, e) => { const l = s.l, x = e.clientX; let b = null, d = 1e9; l.forEach(([el, r]) => { const q = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; if (q < d) { d = q; b = el; } }); return b; };
document.addEventListener('pointerdown', e => {
  sl = null; clearTimeout(hd && hd.t); hd = null; if (e.pointerType === 'mouse' || !e.isPrimary || !e.target.closest) return;
  const b = e.target.closest('[data-slide],#bnav'); if (b) { const l = [...b.children].filter(x => x.tagName === 'BUTTON' && !x.disabled).map(x => [x, x.getBoundingClientRect()]); if (l.length) sl = { b, l, x: e.clientX, y: e.clientY, id: e.pointerId }; }
  const h = e.target.closest('[data-hold]'); if (h) { hd = { h, x: e.clientX, y: e.clientY }; hd.t = setTimeout(() => { if (!hd) return; hd = null; buzz(14); eatNext(); openDrawer('habit', h.dataset.id); }, 480); }
});
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') return; if (hd && Math.hypot(e.clientX - hd.x, e.clientY - hd.y) > 9) { clearTimeout(hd.t); hd = null; }
  const s = sl; if (!s || s.id !== e.pointerId) return;
  if (!s.on) { if (Math.abs(e.clientX - s.x) < 14) return; s.on = 1; s.b.classList.add('sliding'); }
  const n = slAt(s, e); if (n !== s.n) { if (s.n) s.n.classList.remove('hov'); s.n = n; n.classList.add('hov'); buzz(6); snd('tick'); }
});
const slEnd = ok => { clearTimeout(hd && hd.t); hd = null; const s = sl; sl = null; if (!s || !s.on) return; s.b.classList.remove('sliding'); if (s.n) s.n.classList.remove('hov'); eatClick(); if (ok && s.n && !(s.n.classList.contains('on') && s.n.dataset.act !== 'nav-more')) setTimeout(() => s.n.click(), 50); };
document.addEventListener('pointerup', () => slEnd(true)); document.addEventListener('pointercancel', () => slEnd(false));
// the click that follows a long press must not count as a tap
function eatNext() { const f = c => { c.stopPropagation(); c.preventDefault(); off(); }, off = () => { removeEventListener('click', f, true); }; addEventListener('click', f, true); addEventListener('pointerup', () => setTimeout(off, 60), { once: true, capture: true }); }

/* ---------- fingers do not hover ----------
   After a tap a touch screen keeps the "mouse is over it" look until the next tap somewhere else.
   On such devices those rules are taken out of the styles, only the pressed look stays. */
if (matchMedia('(hover:none)').matches) {
  const clean = l => { for (let i = l.length - 1; i >= 0; i--) { const r = l[i]; if (r.selectorText) { if (!r.selectorText.includes(':hover')) continue; const s = r.selectorText.split(/,(?![^(]*\))/).filter(x => !x.includes(':hover')); if (s.length) r.selectorText = s.join(','); else (r.parentRule || r.parentStyleSheet).deleteRule(i); } else if (r.cssRules) clean(r.cssRules); } };
  try { [...document.styleSheets].forEach(s => { let l; try { l = s.cssRules; } catch (e) { return; } clean(l); }); } catch (e) {}
}

/* ---------- the back gesture ----------
   Back closes what is open, then goes to the tab before, and only then leaves the app. */
const BK = { on: false, l: [] };
if (coarse.matches) {
  const arm = () => { if (BK.on) return; try { history.pushState({ bk: 1 }, '', '#' + route); BK.on = true; } catch (e) {} };
  const g0 = go; go = id => { const was = shown; const r = g0(id); if (!BK.back && was && shown !== was) { BK.l = BK.l.filter(x => x !== shown); BK.l.push(was); if (BK.l.length > 6) BK.l.shift(); } return r; };
  addEventListener('pointerup', () => setTimeout(arm, 0), true);
  addEventListener('popstate', () => {
    if (!BK.on) return; BK.on = false; let done = true; BK.back = 1;
    if (introOn) done = false; else if (zenOn) zenExit(); else if (tour) tourEnd(); else if (qb) qbClose(); else if (drawer) closeDrawer(); else if (typeof dyPop !== 'undefined' && dyPop) { dyPop = 0; render(false); }
    else { const p = BK.l.pop(); if (p && p !== route) go(p); else if (route !== 'today') go('today'); else done = false; }
    BK.back = 0; if (done) arm(); else { history.replaceState(null, '', '#' + route); toast('Go back once more to close the app'); }
  });
}
// a tap on the tip of a chart shows it for a moment, then it goes away by itself
document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(hideTip, 1600); });
// the keyboard covers half of a phone: the bottom bar steps aside while you type
document.addEventListener('focusin', () => { if (isTyping()) document.body.classList.add('typing'); }); document.addEventListener('focusout', () => setTimeout(() => { if (!isTyping()) document.body.classList.remove('typing'); }, 60));
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const h = e.data && e.data.go; if (h && VIEWS[h]) { if (drawer) closeDrawer(); go(h); } });
