'use strict';
/* ==========================================================================
   FULL FOCUS — the whole screen for one block of work. A dark disc with the
   timer and the clock, and a wave going out into the dark on every beat.
   It opens only while a focus session is on, and closes when the session ends.
   ========================================================================== */
let zenOn = false, zenFs = false, zenHush = false, zenIdle = 0, zenInt = 0, zenEnd = 0, zenLock = null;
const zenCan = () => active() && !T.brk;
const ZI = { play: 'M8 5.5v13l10.5-6.5z', pause: 'M8.5 5.5v13M15.5 5.5v13', done: 'M5 12.5l4.6 4.6L19 7.5', mus: 'M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', out: 'M6 6l12 12M18 6L6 18' };
const zBtn = (act, icon, label) => `<button data-act="${act}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="${ZI[icon]}"/></svg></button>`;

function zenPaint() {
  const e = $('#zen'), t = typeOf(T.cat), n = new Date(), k = [T.run, zenEnd, T.cat, T.label, AU.want, n.getMinutes()].join(); if (e.dataset.k === k) return; e.dataset.k = k;
  e.style.setProperty('--c', t.c); if (!zenEnd) BG.zen(true, t.c);
  e.innerHTML = `<div class="z-c">${zenEnd ? `<div class="z-n">Well done</div><div class="z-t">${zenEnd}</div><div class="z-l">saved</div>`
    : `<div class="z-n"><i></i>${T.run ? esc(t.n) : 'Paused'}</div><div class="z-t" data-tm="time">${pad2t(shownSec())}</div><div class="z-h">${pad(n.getHours())}:${pad(n.getMinutes())}</div>${T.label ? `<div class="z-l">${esc(T.label)}</div>` : ''}`}</div>
    ${zenEnd ? '' : `<div class="z-b">${zBtn('zen-go', T.run ? 'pause' : 'play', T.run ? 'Pause' : 'Resume')}${zBtn('zen-stop', 'done', 'Finish and save')}${zBtn('zen-mus', 'mus', AU.want ? 'Music off' : 'Music on')}${zBtn('zen-out', 'out', 'Back to the app')}</div>`}`;
  $$('.z-b button', e).forEach(b => b.classList.toggle('off', b.dataset.act === 'zen-mus' && !AU.want));
}
function zenEnter() {
  if (zenOn) return false; if (!zenCan()) { toast('Start a focus session first'); return false; }
  zenOn = true; zenEnd = 0; hideTip(); if (drawer) closeDrawer(); if (document.activeElement) document.activeElement.blur();
  zenFs = !document.fullscreenElement; if (zenFs) document.documentElement.requestFullscreen().catch(() => { zenFs = false; });
  zenHush = !AU.want; if (zenHush) AU.start(); AU.zen(true);
  $('#zen').dataset.k = ''; document.body.classList.add('zenon'); $('#zen').classList.add('on'); zenPaint(); zenWake();
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { zenLock = l; if (!zenOn) l.release(); }, () => {});
  clearInterval(zenInt); zenInt = setInterval(() => { if (!zenEnd && !zenCan()) { const s = [...sessOn(addDays(today(), -1)), ...sessOn(today())].sort((a, b) => endOf(a) - endOf(b)).pop(); zenDone(s ? dur(s.min) : ''); } else zenPaint(); }, 500);
  return false;
}
// the session is over: say so for a moment, then the app comes back
function zenDone(txt) { if (!zenOn || zenEnd) return; if (!txt) { zenExit(); return; } zenEnd = txt; zenPaint(); BG.zen(false); setTimeout(zenExit, 2600); }
function zenExit() {
  if (!zenOn) return false; zenOn = false; clearInterval(zenInt); clearTimeout(zenIdle); BG.zen(false); AU.zen(false); if (zenHush && !AU.P.music) AU.stop();
  document.body.classList.remove('zenon', 'z-still'); $('#zen').classList.remove('on'); if (zenLock) { zenLock.release().catch(() => {}); zenLock = null; }
  if (zenFs && document.fullscreenElement) document.exitFullscreen().catch(() => {}); zenFs = false; render(false); return false;
}
// the buttons and the pointer go away when the mouse rests
function zenWake() { document.body.classList.remove('z-still'); clearTimeout(zenIdle); zenIdle = setTimeout(() => { if (zenOn) document.body.classList.add('z-still'); }, 2600); }
ACT.zen = () => zenEnter();
ACT['zen-out'] = () => zenExit();
ACT['zen-go'] = () => { tmToggle(); zenPaint(); return false; };
ACT['zen-stop'] = () => { const r = tmFinish(Date.now(), !isDown()); if (r) zenDone(dur(r.min)); else { zenExit(); toast('Less than a minute, so nothing was saved'); } return false; };
ACT['zen-mus'] = () => { if (AU.want) { AU.P.music ? AU.set('music', 0) : AU.stop(); } else { zenHush = false; AU.set('music', 1); } zenPaint(); return false; };
document.addEventListener('fullscreenchange', () => { if (zenOn && zenFs && !document.fullscreenElement) zenExit(); });
// the browser also reports a move when only the page changed under a resting mouse, so compare the place
let zenAt = '';
document.addEventListener('pointermove', e => { if (!zenOn) return; const p = e.screenX + ',' + e.screenY; if (p !== zenAt) { const first = !zenAt; zenAt = p; if (!first) zenWake(); } }, { passive: true });
addEventListener('keydown', e => {
  if (!zenOn) { if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !isTyping() && !qb && !tour && !introOn && zenCan()) { e.preventDefault(); zenEnter(); } return; }
  e.stopImmediatePropagation(); if (e.key === 'F5' || e.ctrlKey) return; e.preventDefault(); if (e.repeat || zenEnd) return;
  if (e.key === 'Escape' || e.key.toLowerCase() === 'z') zenExit(); else if (e.key === ' ') { snd(T.run ? 'pause' : 'start'); ACT['zen-go'](); } else if (e.key.toLowerCase() === 'm') ACT['zen-mus']();
}, true);
