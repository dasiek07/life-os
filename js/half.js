'use strict';
/* ==========================================================================
   HALF CIRCLE — the week for tablets. The ring of the week is half hidden at the
   left edge and turns while the days scroll beside it. Turn the ring with a finger
   and the days follow. Settings, Look: on tablets, always or never.
   ========================================================================== */
const coarse = matchMedia('(pointer:coarse)');
const calHalf = () => { const v = SET().cwh; return innerWidth > 760 && (v === 'on' || v !== 'off' && (innerWidth <= 1100 || coarse.matches)); };
// place: 0 to 7, where 2.5 is the middle of the third day
let cvC = .5, cvI = 0, cvM = null, cvA = 0, cvD = null, cvOwn = 0;
const cvDayOf = () => addDays(weekStart(cDay()), cvI);

function cvCard(d, i, l) {
  const t = today(), fo = calFoc(d), dl = cWho() === 'you' ? [] : all('dl').filter(x => x.d === d && !x.done), row = (at, x, tm, n) => `<button class="cwl ${hoverEv === x.key ? 'hi' : ''}" ${at} style="--c:${x.c}"><i class="${wCls(x)}"></i><time>${tm}</time><span>${n}</span></button>`;
  return `<section class="cvd ${d === t ? 'td' : ''} ${d < t ? 'old' : ''}"><div class="cvd-h"><button data-act="c-pick" data-k="${d}"><b>${relDay(d) === 'Today' || d === t ? 'Today' : DAYS[parseKey(d).getDay()]}</b><small>${fmtDate(d, { day: false })}</small></button><button class="ic" data-act="plan-new" data-k="${d}" aria-label="New block" title="New block">+</button></div>
    ${dl.map(x => `<button class="cwl cvdl" data-act="dl-open" data-id="${x.id}"><i></i><span>${esc(x.n)}</span></button>`).join('')}
    <div class="cvd-l"><div><h5>Plan<small>${l.length ? dur(dyMin(l)) : ''}</small></h5>${l.map(b => row(cAttr(b, d, 1), { ...b, key: b.id + '@' + d }, `${b.s}–${b.e}`, esc(b.n))).join('') || '<p class="hint">Nothing planned</p>'}</div>
    ${fo.length ? `<div><h5>Focus<small>${dur(fo.reduce((a, x) => a + x.b - x.a, 0))}</small></h5>${fo.map(x => row(`${x.id ? `data-act="sess-open" data-id="${x.id}" data-s="${x.i}"` : 'data-act="noop"'} data-ev="${x.ev}@${d}"`, { ...x, key: x.ev + '@' + d }, `${fromMin(x.a)}–${fromMin(x.b)}`, esc(x.n))).join('')}</div>` : ''}</div></section>`;
}
function calHalfHtml(ks, bl, svg) {
  const [t1, t2] = calCenter(), t = today(), d = parseKey(cvDayOf());
  return `<div class="cl-b cwv"><div class="cvw"><div class="cvr"><svg class="dial" viewBox="0 0 400 400">${svg}</svg></div>${ks.map((x, i) => `<button class="cvn ${x === t ? 'td' : ''}" data-act="c-roll" data-v="${i}"><small>${DAY3[parseKey(x).getDay()]}</small><b>${+x.slice(8)}</b></button>`).join('')}
    <div class="cvc"><small id="cvDn">${DAY3[d.getDay()]}</small><b id="cvDd">${d.getDate()}</b><span id="clLab">${esc(tr(t1))}</span><span id="clSub">${esc(tr(t2))}</span></div><i class="cvp"></i></div>
    <div class="cvl">${ks.map((x, i) => cvCard(x, i, bl[i])).join('')}<button class="btn cvnx" data-act="c-next">Next week</button></div></div>`;
}
ACT['c-next'] = () => cGo(addDays(weekStart(cDay()), 7));
ACT['c-roll'] = el => { cvGo(+el.dataset.v + .5); return false; };

/* ---------- list and ring move as one ----------
   The reading line slides from the top of the list to its bottom while you scroll,
   so the first and the last day are reached as well, without empty space. */
function cvMap(v) {
  const l = $('.cvl', v), w = $('.cvw', v); if (!l || !l.clientHeight) return cvM = null;
  const c = $$('.cvd', l).map(x => x.offsetTop + x.offsetHeight / 2), max = Math.max(1, l.scrollHeight - l.clientHeight);
  return cvM = { l, w, r: $('.cvr', w), n: $$('.cvn', w), d: $$('.cvd', l), c, max, k: 1 + l.clientHeight / max, R: w.offsetHeight / 2 };
}
const cvAt = s => { const y = s * cvM.k, c = cvM.c; if (y <= c[0]) return .5; for (let i = 0; i < 6; i++) if (y < c[i + 1]) return i + .5 + (y - c[i]) / (c[i + 1] - c[i]); return 6.5; };
const cvScroll = p => { const c = cvM.c, i = Math.min(5, Math.floor(p - .5)), y = c[i] + (p - .5 - i) * (c[i + 1] - c[i]); return clamp(p <= .5 ? 0 : p >= 6.5 ? cvM.max : y / cvM.k, 0, cvM.max); };
function cvPut(p, force) {
  if (!cvM) return; cvC = clamp(p, .5, 6.5); const a = 90 - cvC / 7 * 360, i = Math.min(6, Math.floor(cvC));
  cvM.r.style.transform = `rotate(${a.toFixed(3)}deg)`;
  cvM.n.forEach((e, j) => { const q = ((j + .5) / 7 * 360 + a) * Math.PI / 180, r = cvM.R * .52, far = Math.abs((j + .5 - cvC + 10.5) % 7 - 3.5), o = clamp((far - .38) * 3.2, 0, 1); e.style.transform = `translate(${(Math.sin(q) * r).toFixed(1)}px,${(-Math.cos(q) * r).toFixed(1)}px) translate(-50%,-50%)`; e.style.opacity = o.toFixed(2); e.style.pointerEvents = o < .4 ? 'none' : ''; });
  if (i === cvI && !force) return; if (i !== cvI) snd('tick'); cvI = i; cvM.d.forEach((e, j) => e.classList.toggle('on', j === i));
  const d = parseKey(cvDayOf()); $('#cvDn').textContent = tr(DAY3[d.getDay()]); $('#cvDd').textContent = d.getDate(); paintCenter();
}
const cvStop = () => { cancelAnimationFrame(cvA); cvA = 0; };
// both together: the ring exactly, the list as close as whole pixels allow
function cvBoth(p) { cvOwn = performance.now(); cvM.l.scrollTop = cvScroll(clamp(p, .5, 6.5)); cvPut(p); }
function cvGo(p) {
  cvStop(); if (!cvM) return; p = clamp(p, .5, 6.5); if (SET().motion !== 'full') return cvBoth(p); const a = cvC, t0 = performance.now(), T0 = clamp(220 + Math.abs(p - a) * 110, 240, 620);
  const f = t => { const q = clamp((t - t0) / T0, 0, 1); if (!cvM) return; cvBoth(a + (p - a) * (1 - Math.pow(1 - q, 3))); cvA = q < 1 ? requestAnimationFrame(f) : 0; }; cvA = requestAnimationFrame(f);
}
function cvMount(v) {
  const b = $('.cwv', v); if (!b) { cvM = null; return; } if (!cvMap(v)) return; const { l, w } = cvM;
  if (!l._on) {
    l._on = 1; l.addEventListener('scroll', () => { if (cvM && cvM.l === l && !cvD && !cvA && performance.now() - cvOwn > 90) cvPut(cvAt(l.scrollTop)); }, { passive: true });
    ['wheel', 'touchstart', 'pointerdown'].forEach(n => l.addEventListener(n, cvStop, { passive: true }));
    w.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); cvStop(); l.scrollTop += e.deltaY * (e.deltaMode ? 33 : 1); }, { passive: false });
    const ang0 = e => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left) * 180 / Math.PI; };
    w.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; cvStop(); cvD = { id: e.pointerId, a: ang0(e), p: cvC, x: e.clientX, y: e.clientY, v: 0, t: performance.now(), on: 0 }; });
    w.addEventListener('pointermove', e => {
      const d = cvD; if (!d || d.id !== e.pointerId) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.on = 1; d.a = ang0(e); w.setPointerCapture(e.pointerId); w.classList.add('grab'); }
      const a = ang0(e); let q = a - d.a; if (q > 180) q -= 360; if (q < -180) q += 360; const n = performance.now(), s = -q / 360 * 7; d.v = d.v * .6 + s / Math.max(4, n - d.t) * .4; d.a = a; d.t = n; d.p = clamp(d.p + s, .2, 6.8); cvBoth(d.p);
    });
    const up = e => { const d = cvD; if (!d || d.id !== e.pointerId) return; cvD = null; w.classList.remove('grab'); if (!d.on) return; if (e.type === 'pointerup') eatClick(); const v = performance.now() - d.t > 90 ? 0 : d.v; cvGo(Math.floor(clamp(d.p + v * 170, .5, 6.5)) + .5); };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  }
  if (cvD || cvA) return cvPut(cvC, 1);
  const k = cDay(); if (l._k !== k) { l._k = k; const p = diffDays(k, weekStart(k)) + .5; cvOwn = performance.now(); l.scrollTop = cvScroll(p); cvPut(p, 1); } else cvPut(cvAt(l.scrollTop), 1);
}

/* ---------- Android: no system strip on top ----------
   A page may only ask for the whole screen right after a touch, so the first tap does it, and
   the next tap does it again when Android brought the strip back. Many tablets introduce
   themselves as a computer ("desktop site"), so a Linux with a touch screen counts as Android. */
{
  const ua = navigator.userAgent, and = /Android/i.test(ua) || /Linux|CrOS/i.test(ua) && navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches, tab = Math.min(screen.width, screen.height) >= 540, want = () => { const v = SET().fs; return and && (v === 'on' || v !== 'off' && tab); };
  // new installations start without the strip from the first moment
  if (and && tab && want()) { const m = $('link[rel=manifest]'); if (m) m.href = 'manifest-tablet.webmanifest'; }
  // the end of any touch counts, also of a swipe or a scroll that never becomes a click
  let busy = 0; const ask = e => { if (busy || !want() || isTyping() || document.fullscreenElement || matchMedia('(display-mode:fullscreen)').matches || !e.target.closest || e.target.closest('input,textarea,select,[contenteditable],a')) return; const r = document.documentElement; if (!r.requestFullscreen) return; busy = 1; r.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}).then(() => { busy = 0; }); };
  addEventListener('touchend', ask, { capture: true, passive: true }); addEventListener('click', ask, true);
}
