'use strict';
/* ==========================================================================
   DAYS — the ring of any day. Scroll into the past and the future.
   Left: the plan (outer band). Right: the focus log (inner band).
   ========================================================================== */
let dyK = '', dyPx = 0, dyA = '';
const dDay = () => dyK || today();
const dyRel = k => { const n = diffDays(k); return Math.abs(n) < 2 ? relDay(k) : n > 0 ? `In ${n} days` : `${-n} days ago`; };
function dyGo(k) {
  const d = k > dDay() ? 1 : -1, same = k === dDay(); dyK = k === today() ? '' : k; hoverEv = null; render(false);
  if (same || SET().motion !== 'full' || stMove) return false;
  const v = panes.days.e, w = $('.dial-wrap', v);
  w.animate([{ opacity: .3, transform: `rotate(${d * 9}deg) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  $$('.rl,.dy-p .lrow,.dy-l .lrow', v).forEach(e => e.animate([{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], { duration: 200 }));
  return false;
}
ACT['d-day'] = el => dyGo(+el.dataset.v ? addDays(dDay(), +el.dataset.v) : today());
ACT['d-pick'] = el => dyGo(el.dataset.k);
CHANGE['d-date'] = el => { if (/^\d{4}-\d\d-\d\d$/.test(el.value)) dyGo(el.value); return false; };

const dyMin = l => l.reduce((a, e) => a + e.b - e.a, 0);
// [big, small line, name]
function dayCenter(k) {
  const isT = k === today(), n = new Date(), b = blocksFor(k), hov = !!hoverEv, f = minOn(k), d = parseKey(k);
  const big = isT ? `${pad(n.getHours())}:${pad(n.getMinutes())}` : `${DAY3[d.getDay()]} ${d.getDate()}`;
  if (isT || hov) { const [x, y] = centerText(k); if (isT || y !== 'Nothing else planned' && x !== 'Day complete') return [big, x, y]; }
  return [big, b.length ? dur(dyMin(b)) + ' planned' : 'Nothing planned', f ? dur(f) + ' focused' : k > today() ? '' : 'No focus logged'];
}
function dayPlan(k) {
  const l = ringBlocks(k), nm = nowMin(), out = []; let end = null;
  l.forEach(e => {
    const st = evState(e, k, nm), gap = end == null ? 0 : e.a - end, ov = l.filter(x => x !== e && x.a < e.b && e.a < x.b);
    if (gap >= 30) out.push(`<div class="gap"><i></i><em>${dur(gap)} free</em><i></i></div>`);
    const sub = [st === 'now' && 'now', e.more, e.kind === 'task' ? (e.done ? 'task, done' : 'timed task') : e.rep && e.rep !== 'once' ? REP[e.rep].toLowerCase() : '', ov.length && 'overlaps ' + mk(ov[0].n)].filter(Boolean).join(' · ');
    out.push(`<div class="row lrow ${st}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}" data-k="${k}" style="--c:${e.c}"><span class="lt"><b>${e.s}</b><small>${fromMin(e.b)}</small></span><i class="lb ${e.kind === 'task' ? 'o' : ''}"></i><span class="t">${esc(e.n)}<small>${esc(tr(sub))}</small></span>${e.kind === 'task' ? `<button class="chk ${e.done ? 'on' : ''}" data-act="task-toggle" data-id="${e.id}" aria-label="${e.done ? 'Mark as not done' : 'Complete'}"></button>` : `<b>${dur(e.b - e.a)}</b>`}</div>`);
    end = Math.max(end || 0, e.b);
  });
  const more = [...all('dl').filter(d => d.d === k).map(d => ['dl-open', d.id, d.n, d.done ? 'deadline, done' : 'deadline']), ...all('task').filter(t => t.due === k && !t.s).map(t => ['dy-task', t.id, t.title, t.done ? 'task, done' : 'task without a time'])];
  return `<section class="card dy-p"><div class="ch"><h2>Plan</h2><span class="meta">${l.length ? `${plural(l.length, 'block')} · ${dur(dyMin(l))}` : dyRel(k)}</span></div>
    <div class="list" data-scroll="dplan">${out.join('') || empty(k < today() ? 'Nothing was planned.' : 'Nothing planned yet. Add the first block below.')}${more.length ? `<div class="dy-m"><h4>Also this day</h4>${more.map(([a, id, n, s]) => `<button data-act="${a}" data-id="${id}"><b>${esc(n)}</b><small>${s}</small></button>`).join('')}</div>` : ''}</div>
    <form class="adder" data-form="plan-add" data-k="${k}"><input id="dyPlan" data-quick placeholder="14:00–15:30 Gym" aria-label="Add a block to this day" autocomplete="off"><button class="plus" aria-label="Add block">+</button><button type="button" class="ic tch" data-act="plan-new" data-k="${k}">Pick a time</button></form></section>`;
}
ACT['dy-task'] = el => openDrawer('task', el.dataset.id);
function dayStrip(k) {
  // one long strip of days that really scrolls; it is only built again when the data changes
  if (!dyA || Math.abs(diffDays(k, dyA)) > DYN - 14) dyA = k; const st = `${ver}|${dyA}|${today()}`; if (dyS.at === st) { const e = panes.days && $('.dy-s', panes.days.e); return e && e.dataset.h === st ? `<div class="dy-sw"><div class="dy-s" data-h="${st}"></div></div>` : dyS.h; }
  const ks = [...Array(DYN * 2 + 1)].map((_, i) => addDays(dyA, i - DYN)), v = ks.map(d => [dyMin(blocksFor(d)), minOn(d)]), mx = Math.max(240, ...v.flat());
  dyS = { at: st, h: `<div class="dy-sw"><div class="dy-s" data-h="${st}">${ks.map((d, i) => `<button class="${d === today() ? 'td' : ''} ${d.slice(8) === '01' ? 'fm' : ''}" data-act="d-pick" data-k="${d}" data-tip="${esc(`${fmtDate(d)}: ${dur(v[i][0])} planned, ${dur(v[i][1])} focused`)}"><span><i style="height:${(v[i][0] / mx * 100).toFixed(0)}%"></i><i class="f" style="height:${(v[i][1] / mx * 100).toFixed(0)}%"></i></span><small>${DAY3[parseKey(d).getDay()]}</small><b>${parseKey(d).getDate()}</b>${d.slice(8) === '01' ? `<em>${MON3[parseKey(d).getMonth()]}</em>` : ''}</button>`).join('')}</div></div>` };
  return dyS.h;
}
/* the strip leads: whatever day is in its middle is the day on the ring */
const DYN = 60; let dyS = { at: '', h: '' }, stMove = 0, stAim = null, stRaf = 0, stIdle = 0, stHand = 0;
const stEl = () => $('#view .dy-s'), stW = s => { if (s._ww !== innerWidth || !s._w) { s._ww = innerWidth; s._w = s.firstElementChild ? s.firstElementChild.offsetWidth + 4 : 58; } return s._w; }, stPos = s => s.scrollLeft / stW(s);
function stMark(s, i) { if (s._i === i && s.children[i] && s.children[i].classList.contains('on')) return; $$('.on', s).forEach(b => b.classList.remove('on')); s._i = i; if (s.children[i]) s.children[i].classList.add('on'); }
// the ring leans with the finger or the wheel, so moving through days feels like one movement
function stLean(s) { const w = $('#view .dy-c .dial-wrap'); if (!w) return; const p = stPos(s), f = p - Math.round(p), calm = SET().motion !== 'full'; w.style.rotate = calm || Math.abs(f) < .01 ? '' : (f * 13).toFixed(2) + 'deg'; w.style.opacity = calm || Math.abs(f) < .01 ? '' : (1 - Math.abs(f) * .55).toFixed(2); }
// only this tab changes while days fly by; the rest of the page is left alone
const stDraw = () => { const p = panes.days; if (route !== 'days' || !p) return render(false); hideTip(); patch(p.e, VIEWS.days.html()); VIEWS.days.mount(p.e, false); };
function stScroll(s) {
  const i = clamp(Math.round(stPos(s)), 0, DYN * 2), k = addDays(dyA, i - DYN); stMark(s, i);
  if (stMove && k !== dDay()) { snd('step', k < dDay() ? -1 : 1); dyK = k === today() ? '' : k; hoverEv = null; stDraw(); } else if (stMove) stLean(s);
  clearTimeout(stIdle); stIdle = setTimeout(() => { if (stHand) return; if (stAim == null) stTo(Math.round(stPos(s))); }, 130);
}
// glide to a day; aim can change while it is still moving
function stTo(i) {
  const s = stEl(); if (!s) return; stAim = clamp(i, 0, DYN * 2); stMove = 1; if (stRaf) return; let last = performance.now(), x = s.scrollLeft;
  const f = t => { const e = stEl(); if (stAim == null || !e) { stRaf = 0; return; } const dt = Math.min(48, t - last); last = t; const to = Math.round(stAim) * stW(e); x += (to - x) * (1 - Math.exp(-dt / 85));
    if (Math.abs(to - x) < .6) { e.scrollLeft = to; stAim = null; stRaf = 0; setTimeout(() => { if (stAim == null && !stHand) { stMove = 0; const w = $('#view .dy-c .dial-wrap'); if (w) { w.style.rotate = ''; w.style.opacity = ''; } if (dyA && Math.abs(diffDays(dDay(), dyA)) > DYN - 14) render(false); } }, 40); return; }
    e.scrollLeft = x; stRaf = requestAnimationFrame(f); };
  stRaf = requestAnimationFrame(f);
}
const stStop = () => { stAim = null; if (stRaf) cancelAnimationFrame(stRaf); stRaf = 0; };
function dayWheel(k) {
  ro = noonTop(); const names = ringNames(k, dyPx), [big, lab, sub] = dayCenter(k), d = parseKey(k);
  const h = `<section class="card h-orbit dy-c">
    <div class="ch"><div class="daynav"><button class="ic" data-act="d-day" data-v="-1" aria-label="Day before" title="Day before (←)">‹</button><button class="ic" data-act="d-day" data-v="1" aria-label="Day after" title="Day after (→)">›</button></div>
      <div class="dy-t"><h2>${longDate(d, d.getFullYear() !== new Date().getFullYear())}</h2><span class="meta">${dyRel(k)}</span></div>
      <div class="daynav">${k !== today() ? '<button class="ic" data-act="d-day" data-v="0">Today</button>' : ''}<input type="date" class="dy-d" data-ch="d-date" value="${k}" aria-label="Go to a day"></div></div>
    <div class="orbit-body"><div class="rw"><div class="dial-wrap" data-ring="${k}">${dialOrbits(k)}<svg class="dial" viewBox="0 0 400 400">${dialSVG(k)}${names.lines}</svg>
      <div class="dial-center"><div class="dc-time ${k === today() ? '' : 'w'}">${big}</div><div class="dc-label" id="dyLab">${esc(lab)}</div><div class="dc-sub" id="dySub">${esc(tr(sub))}</div></div></div>${names.html}</div></div>
    ${ringLegend(k)}${dayStrip(k)}</section>`;
  ro = 0; return h;
}
VIEWS.days = {
  html() { const k = dDay(); return `<div class="dy">${dayPlan(k)}${dayWheel(k)}${focusLog(k, 1)}</div>`; },
  mount(v) {
    const g = $('.dy', v), c = $('.dy-c', v);
    if (!g._on) {
      g._on = 1;
      g.addEventListener('pointerover', e => { const t = e.target.closest('[data-ev]'); setHover(t ? t.dataset.ev : null); });
      g.addEventListener('pointerleave', () => setHover(null));
    }
    const s = $('.dy-s', c), i = diffDays(dDay(), dyA) + DYN;
    if (!s._on) {
      s._on = 1; s.addEventListener('scroll', () => stScroll(s), { passive: true });
      s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { stStop(); stHand = 1; stMove = 1; } }, { passive: true });
      const up = () => { stHand = 0; stScroll(s); }; s.addEventListener('touchend', up, { passive: true }); s.addEventListener('touchcancel', up, { passive: true });
    }
    if (s._a !== dyA || !stMove && Math.round(stPos(s)) !== i) { const far = s._a !== dyA; s._a = dyA; if (far) { stStop(); s.scrollLeft = i * stW(s); stMove = 0; } else { stMark(s, i); s.scrollLeft = i * stW(s); } }
    stMark(s, i); if (stMove) stLean(s);
    if (!c._on) {
      c._on = 1;
      // the wheel pushes the strip: one notch is one day, a touchpad glides
      c.addEventListener('wheel', e => {
        if (e.ctrlKey || innerWidth <= 1100 && !e.target.closest('.dy-s')) return; e.preventDefault(); const st = stEl(); if (!st) return;
        const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 33 : 1), from = stAim == null ? stPos(st) : stAim;
        const n = Math.abs(d) >= 50 ? Math.round(from) + Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / 120)) : from + d / 58; stTo(n); clearTimeout(stIdle); stIdle = setTimeout(() => { if (stAim != null) stTo(Math.round(stAim)); }, 90);
      }, { passive: false });
    }
    const px = Math.round($('.dial-wrap', c).offsetWidth);
    if (px && Math.abs(px - dyPx) > 6) { dyPx = px; patch(v, VIEWS.days.html()); }
  }
};
